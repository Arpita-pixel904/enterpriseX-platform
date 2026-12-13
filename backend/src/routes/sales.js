import { Router } from "express";
import { store } from "../store/erpStore.js";
import { createSalesOrderSchema } from "../validators/schemas.js";
import { ApiError } from "../middleware/errorHandler.js";

const router = Router();

router.get("/orders", (req, res) => {
  res.json({
    success: true,
    count: store.salesOrders.length,
    data: store.salesOrders,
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
    res.status(201).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
});

export default router;