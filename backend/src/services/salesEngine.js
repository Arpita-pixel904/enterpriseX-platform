import { ApiError } from "../middleware/errorHandler.js";
import { recordStockMovement } from "./inventoryEngine.js";
import { publishDomainEvent } from "./erpEventBus.js";

export function dispatchAndRecognizeRevenue({ store, orderId, actorEmail }) {
  const order = store.salesOrders.find((o) => o.id === orderId);
  if (!order) {
    throw new ApiError(404, "SALES_ORDER_NOT_FOUND", `Sales order ${orderId} not found`);
  }
  if (order.status === "Dispatched" || order.status === "Invoiced") {
    throw new ApiError(
      409,
      "ORDER_ALREADY_DISPATCHED",
      `Sales order ${order.id} is already in status '${order.status}'`
    );
  }
  if (order.status === "Cancelled") {
    throw new ApiError(409, "ORDER_CANCELLED", `Cancelled order ${order.id} cannot be dispatched`);
  }

  const stockItem = store.inventory.find((i) => i.sku === order.sku);
  const unitCost = stockItem ? stockItem.unitCost : 1000;
  const cogsAmount = order.quantity * unitCost;

  order.status = "Invoiced";
  order.dispatchedBy = actorEmail;
  order.dispatchedAt = new Date().toISOString();

  if (!store.customerInvoices) store.customerInvoices = [];
  const invoice = {
    id: `INV-2026-${450 + store.customerInvoices.length}`,
    salesOrderId: order.id,
    customerName: order.customerName,
    amount: order.totalAmount,
    status: "Issued",
    issuedAt: new Date().toISOString(),
  };
  store.customerInvoices.unshift(invoice);

  const movement = recordStockMovement(store, {
    sku: order.sku,
    movementType: "SALES_OUT",
    quantityDelta: -order.quantity,
    referenceDoc: order.id,
  });

  const revenueJournal = {
    id: `JE-2026-${103 + store.journalEntries.length}`,
    reference: `O2C Revenue & COGS Recognition - ${order.id} (${order.customerName})`,
    debitAccount: "1010-HDFC",
    creditAccount: "4010-SALES",
    amount: order.totalAmount + cogsAmount,
    lines: [
      { accountCode: "1010-HDFC", debit: order.totalAmount, credit: 0 },
      { accountCode: "4010-SALES", debit: 0, credit: order.totalAmount },
      { accountCode: "5010-COGS", debit: cogsAmount, credit: 0 },
      { accountCode: "1410-GST-ITC", debit: 0, credit: cogsAmount },
    ],
    status: "Posted",
    createdBy: "o2c-automation@enterprisex.io",
    postedBy: actorEmail,
    createdAt: new Date().toISOString(),
  };
  store.journalEntries.unshift(revenueJournal);

  publishDomainEvent({
    type: "O2C_REVENUE_POSTED",
    sourceModule: "sales",
    idempotencyKey: `o2c-${order.id}`,
    payload: {
      orderId: order.id,
      invoiceId: invoice.id,
      journalId: revenueJournal.id,
      amount: order.totalAmount,
    },
  });

  return {
    order,
    invoice,
    movement,
    revenueJournal,
  };
}

export function analyzeSalesPipeline(store) {
  const openOrders = store.salesOrders.filter((o) =>
    ["Draft Quote", "Confirmed"].includes(o.status)
  );
  const recognizedRevenue = store.salesOrders
    .filter((o) => ["Dispatched", "Invoiced"].includes(o.status))
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const openPipelineValue = openOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  return {
    recognizedRevenue,
    openPipelineValue,
    openOrderCount: openOrders.length,
    recommendations: [
      openOrders.length > 0
        ? `${openOrders.length} confirmed/draft sales order(s) worth ₹${openPipelineValue.toLocaleString("en-IN")} ready for dispatch & revenue recognition.`
        : "All active sales orders have been fulfilled and invoiced.",
      `Recognized O2C revenue stands at ₹${recognizedRevenue.toLocaleString("en-IN")}.`,
    ],
    citations: store.salesOrders.map((o) => o.id),
  };
}