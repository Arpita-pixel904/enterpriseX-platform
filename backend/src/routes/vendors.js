import { Router } from "express";
import { store } from "../store/erpStore.js";
import { createVendorSchema } from "../validators/schemas.js";
import { ApiError } from "../middleware/errorHandler.js";

const router = Router();

router.get("/", (req, res) => {
  res.json({
    success: true,
    count: store.vendors.length,
    data: store.vendors,
  });
});

router.post("/", (req, res, next) => {
  try {
    const parsed = createVendorSchema.parse(req.body);
    const duplicate = store.vendors.find((v) => v.gstin === parsed.gstin);
    if (duplicate) {
      throw new ApiError(409, "DUPLICATE_GSTIN", `Vendor with GSTIN ${parsed.gstin} already exists`);
    }

    const vendor = {
      id: `VND-${130 + store.vendors.length}`,
      ...parsed,
      slaScore: 100.0,
      status: "Active",
    };
    store.vendors.unshift(vendor);
    res.status(201).json({ success: true, data: vendor });
  } catch (err) {
    next(err);
  }
});

export default router;