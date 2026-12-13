import { ApiError } from "../middleware/errorHandler.js";

export function approvePurchaseOrder(po, approverEmail) {
  if (!po) {
    throw new ApiError(404, "PO_NOT_FOUND", "Purchase order not found");
  }
  if (po.status !== "Pending Approval") {
    throw new ApiError(
      409,
      "INVALID_PO_TRANSITION",
      `PO ${po.id} cannot be approved from status '${po.status}'`
    );
  }
  po.status = "Awaiting GRN";
  po.approvedBy = approverEmail;
  po.approvedAt = new Date().toISOString();
  return po;
}

export function recordGoodsReceipt({ store, poId, sku, receivedQty, verifiedBy }) {
  const po = store.purchaseOrders.find((p) => p.id === poId);
  if (!po) {
    throw new ApiError(404, "PO_NOT_FOUND", `Purchase order ${poId} does not exist`);
  }
  if (!["Approved", "Awaiting GRN"].includes(po.status)) {
    throw new ApiError(
      409,
      "PO_NOT_READY_FOR_GRN",
      `PO ${po.id} must be Approved or Awaiting GRN before receiving goods (current: ${po.status})`
    );
  }

  const item = store.inventory.find((i) => i.sku === sku);
  if (!item) {
    throw new ApiError(404, "SKU_NOT_FOUND", `SKU ${sku} does not exist in inventory master`);
  }

  // Update inventory atomically and record GRN
  item.quantityOnHand += receivedQty;
  po.status = "Received";
  po.receivedSku = sku;
  po.receivedQty = receivedQty;

  const grn = {
    id: `GRN-${5511 + (store.goodsReceipts?.length || 0)}`,
    poId: po.id,
    sku,
    receivedQty,
    verifiedBy,
    receivedAt: new Date().toISOString(),
  };

  if (!store.goodsReceipts) store.goodsReceipts = [];
  store.goodsReceipts.unshift(grn);

  return { grn, updatedItem: item, updatedPo: po };
}

export function performThreeWayMatch({ po, grn, invoiceAmount, tolerancePct = 2 }) {
  if (!po) {
    throw new ApiError(404, "PO_NOT_FOUND", "Purchase order not found for 3-way match");
  }
  if (!grn) {
    throw new ApiError(
      422,
      "MISSING_GRN",
      `Cannot reconcile invoice for ${po.id} without a verified Goods Receipt Note (GRN)`
    );
  }

  const variance = Math.abs(invoiceAmount - po.totalAmount);
  const variancePct = Number(((variance / po.totalAmount) * 100).toFixed(2));
  const withinTolerance = variancePct <= tolerancePct;

  return {
    poId: po.id,
    grnId: grn.id,
    poAmount: po.totalAmount,
    invoiceAmount,
    variance,
    variancePct,
    tolerancePct,
    matched: withinTolerance,
    disposition: withinTolerance ? "APPROVED_FOR_PAYMENT" : "HOLD_PRICE_VARIANCE",
  };
}

export function analyzeProcurementRisks(store) {
  const auditVendors = store.vendors.filter((v) => v.status !== "Active" || v.slaScore < 90);
  const pendingPos = store.purchaseOrders.filter((p) => p.status === "Pending Approval");

  return {
    flaggedVendors: auditVendors.map((v) => ({
      id: v.id,
      name: v.name,
      slaScore: v.slaScore,
      status: v.status,
    })),
    pendingApprovalPos: pendingPos.map((p) => ({
      id: p.id,
      vendorId: p.vendorId,
      totalAmount: p.totalAmount,
    })),
    recommendations: [
      auditVendors.length > 0
        ? `${auditVendors.length} vendor(s) flagged for SLA/compliance hold; block new PO issuance until audit clears.`
        : "All active vendors meet SLA compliance thresholds.",
      pendingPos.length > 0
        ? `${pendingPos.length} high-value PO(s) awaiting manager sign-off.`
        : "No pending PO approvals.",
    ],
    citations: [...auditVendors.map((v) => v.id), ...pendingPos.map((p) => p.id)],
  };
}