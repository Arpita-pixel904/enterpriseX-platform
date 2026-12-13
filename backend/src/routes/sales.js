import { Router } from "express";
import { store } from "../store/erpStore.js";
import { createSalesOrderSchema } from "../validators/schemas.js";
import { ApiError } from "../middleware/errorHandler.js";
import { recordGovernanceEvent } from "../middleware/authRbac.js";
import { recordStockMovement } from "../services/inventoryEngine.js";
import {
  dispatchAndRecognizeRevenue,
  analyzeSalesPipeline,
} from "../services/salesEngine.js";

const router = Router();

router.get("/orders", (req, res) => {
  res.json({
    success: true,
    count: store.salesOrders.length,
    data: store.salesOrders,
  });
});

router.get("/invoices", (req, res) => {
  const list = store.customerInvoices || [];
  res.json({
    success: true,
    count: list.length,
    data: list,
  });
});

router.post("/orders", (req, res, next) => {
  try {
    const parsed = createSalesOrderSchema.parse(req.body);
    const stockItem = store.inventory.find((i) => i.sku === parsed.sku);
    if (!stockItem) {
      throw new ApiError(404, "SKU_NOT_FOUND", `SKU ${parsed.sku} not found in inventory`);
    }
    if (stockItem.quantityOnHand < parsed.quantity) {
      throw new ApiError(
        409,
        "INSUFFICIENT_STOCK",
        `Insufficient stock for ${parsed.sku}: requested ${parsed.quantity}, available ${stockItem.quantityOnHand}`
      );
    }

    stockItem.quantityOnHand -= parsed.quantity;
    const order = {
      id: `SO-${7715 + store.salesOrders.length}`,
      ...parsed,
      status: "Confirmed",
      createdAt: new Date().toISOString(),
    };
    store.salesOrders.unshift(order);

    recordStockMovement(store, {
      sku: parsed.sku,
      movementType: "SALES_OUT",
      quantityDelta: -parsed.quantity,
      referenceDoc: order.id,
    });

    recordGovernanceEvent({
      actor: req.user?.email || "sales@enterprisex.io",
      role: req.user?.role || "sales",
      action: "SALES_ORDER_CONFIRMED",
      resourceId: order.id,
    });

    res.status(201).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
});

router.post("/orders/:id/dispatch", (req, res, next) => {
  try {
    const actorEmail = req.user?.email || "sales@enterprisex.io";
    const result = dispatchAndRecognizeRevenue({
      store,
      orderId: req.params.id,
      actorEmail,
    });

    recordGovernanceEvent({
      actor: actorEmail,
      role: req.user?.role || "sales",
      action: "O2C_DISPATCH_AND_REVENUE_POSTED",
      resourceId: result.order.id,
    });

    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

router.get("/ai-pipeline-insights", (req, res) => {
  const report = analyzeSalesPipeline(store);
  res.json({ success: true, data: report });
});

export default router;