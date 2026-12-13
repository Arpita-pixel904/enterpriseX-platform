import { Router } from "express";
import { store } from "../store/erpStore.js";
import { createPurchaseOrderSchema } from "../validators/schemas.js";
import { ApiError } from "../middleware/errorHandler.js";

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
    res.status(201).json({ success: true, data: po });
  } catch (err) {
    next(err);
  }
});

export default router;