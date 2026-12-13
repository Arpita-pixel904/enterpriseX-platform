import { Router } from "express";
import { store } from "../store/erpStore.js";
import {
  createPurchaseOrderSchema,
  createGrnSchema,
  threeWayMatchSchema,
} from "../validators/schemas.js";
import { ApiError } from "../middleware/errorHandler.js";
import { recordGovernanceEvent } from "../middleware/authRbac.js";
import {
  approvePurchaseOrder,
  recordGoodsReceipt,
  performThreeWayMatch,
  analyzeProcurementRisks,
} from "../services/procurementEngine.js";

const router = Router();

router.get("/purchase-orders", (req, res) => {
  res.json({
    success: true,
    count: store.purchaseOrders.length,
    data: store.purchaseOrders,
  });
});

router.post("/purchase-orders", (req, res, next) => {
  try {
    const parsed = createPurchaseOrderSchema.parse(req.body);
    const vendor = store.vendors.find((v) => v.id === parsed.vendorId);
    if (!vendor) {
      throw new ApiError(404, "VENDOR_NOT_FOUND", `Vendor ${parsed.vendorId} does not exist`);
    }
    if (vendor.status !== "Active") {
      throw new ApiError(
        409,
        "VENDOR_COMPLIANCE_HOLD",
        `Cannot issue PO to vendor ${vendor.id} with status ${vendor.status}`
      );
    }

    const po = {
      id: `PO-${8844 + store.purchaseOrders.length}`,
      ...parsed,
      status: parsed.totalAmount >= 1000000 ? "Pending Approval" : "Approved",
      createdAt: new Date().toISOString(),
    };
    store.purchaseOrders.unshift(po);

    recordGovernanceEvent({
      actor: req.user?.email || "procurement@enterprisex.io",
      role: req.user?.role || "procurement",
      action: "PURCHASE_ORDER_CREATED",
      resourceId: po.id,
    });

    res.status(201).json({ success: true, data: po });
  } catch (err) {
    next(err);
  }
});

router.post("/purchase-orders/:id/approve", (req, res, next) => {
  try {
    const po = store.purchaseOrders.find((p) => p.id === req.params.id);
    const approver = req.user?.email || "manager@enterprisex.io";
    const updated = approvePurchaseOrder(po, approver);

    recordGovernanceEvent({
      actor: approver,
      role: req.user?.role || "manager",
      action: "PURCHASE_ORDER_APPROVED",
      resourceId: updated.id,
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.get("/grn", (req, res) => {
  const list = store.goodsReceipts || [];
  res.json({ success: true, count: list.length, data: list });
});

router.post("/grn", (req, res, next) => {
  try {
    const parsed = createGrnSchema.parse(req.body);
    const verifiedBy = req.user?.email || "warehouse@enterprisex.io";
    const result = recordGoodsReceipt({
      store,
      poId: parsed.poId,
      sku: parsed.sku,
      receivedQty: parsed.receivedQty,
      verifiedBy,
    });

    recordGovernanceEvent({
      actor: verifiedBy,
      role: req.user?.role || "warehouse",
      action: "GRN_VERIFIED_STOCK_UPDATED",
      resourceId: result.grn.id,
    });

    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

router.post("/three-way-match", (req, res, next) => {
  try {
    const parsed = threeWayMatchSchema.parse(req.body);
    const po = store.purchaseOrders.find((p) => p.id === parsed.poId);
    const grn = (store.goodsReceipts || []).find((g) => g.poId === parsed.poId);

    const matchReport = performThreeWayMatch({
      po,
      grn,
      invoiceAmount: parsed.invoiceAmount,
      tolerancePct: parsed.tolerancePct,
    });

    res.json({ success: true, data: matchReport });
  } catch (err) {
    next(err);
  }
});

router.get("/ai-risk-review", (req, res) => {
  const report = analyzeProcurementRisks(store);
  res.json({ success: true, data: report });
});

export default router;