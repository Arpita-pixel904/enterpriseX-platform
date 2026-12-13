import { Router } from "express";
import { store } from "../store/erpStore.js";
import { stockAdjustmentSchema } from "../validators/schemas.js";
import { ApiError } from "../middleware/errorHandler.js";

const router = Router();

router.get("/items", (req, res) => {
  const items = store.inventory.map((item) => ({
    ...item,
    lowStock: item.quantityOnHand < item.reorderPoint,
  }));
  res.json({ success: true, count: items.length, data: items });
});

router.post("/adjustments", (req, res, next) => {
  try {
    const parsed = stockAdjustmentSchema.parse(req.body);
    const item = store.inventory.find((i) => i.sku === parsed.sku);
    if (!item) {
      throw new ApiError(404, "SKU_NOT_FOUND", `Inventory item ${parsed.sku} not found`);
    }

    const nextQty = item.quantityOnHand + parsed.delta;
    if (nextQty < 0) {
      throw new ApiError(
        409,
        "INSUFFICIENT_STOCK",
        `Cannot reduce ${item.sku} below 0 (available: ${item.quantityOnHand})`
      );
    }

    item.quantityOnHand = nextQty;
    res.json({
      success: true,
      data: {
        ...item,
        lowStock: item.quantityOnHand < item.reorderPoint,
        lastReason: parsed.reason,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;