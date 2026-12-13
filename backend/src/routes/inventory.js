import { Router } from "express";
import { store } from "../store/erpStore.js";
import { stockAdjustmentSchema, warehouseTransferSchema } from "../validators/schemas.js";
import { ApiError } from "../middleware/errorHandler.js";
import { recordGovernanceEvent } from "../middleware/authRbac.js";
import {
  recordStockMovement,
  transferWarehouseStock,
  computeInventoryValuation,
  generateAiReplenishmentPlan,
} from "../services/inventoryEngine.js";

const router = Router();

router.get("/items", (req, res) => {
  const items = store.inventory.map((item) => ({
    ...item,
    lowStock: item.quantityOnHand < item.reorderPoint,
  }));
  res.json({ success: true, count: items.length, data: items });
});

router.get("/valuation", (req, res) => {
  const report = computeInventoryValuation(store.inventory);
  res.json({ success: true, data: report });
});

router.get("/movements", (req, res) => {
  const movements = store.stockMovements || [];
  res.json({ success: true, count: movements.length, data: movements });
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
    const movement = recordStockMovement(store, {
      sku: item.sku,
      movementType: "ADJUSTMENT",
      quantityDelta: parsed.delta,
      referenceDoc: parsed.reason,
    });

    recordGovernanceEvent({
      actor: req.user?.email || "warehouse@enterprisex.io",
      role: req.user?.role || "warehouse",
      action: "INVENTORY_ADJUSTED",
      resourceId: movement.id,
    });

    res.json({
      success: true,
      data: {
        ...item,
        lowStock: item.quantityOnHand < item.reorderPoint,
        lastReason: parsed.reason,
        movementId: movement.id,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/transfers", (req, res, next) => {
  try {
    const parsed = warehouseTransferSchema.parse(req.body);
    const result = transferWarehouseStock(store, parsed);

    recordGovernanceEvent({
      actor: req.user?.email || "warehouse@enterprisex.io",
      role: req.user?.role || "warehouse",
      action: "WAREHOUSE_STOCK_TRANSFERRED",
      resourceId: result.movement.id,
    });

    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

router.get("/ai-replenishment", (req, res) => {
  const plan = generateAiReplenishmentPlan(store);
  res.json({ success: true, data: plan });
});

export default router;