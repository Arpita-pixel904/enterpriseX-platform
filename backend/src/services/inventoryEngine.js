import { ApiError } from "../middleware/errorHandler.js";

export function recordStockMovement(store, { sku, movementType, quantityDelta, referenceDoc }) {
  if (!store.stockMovements) store.stockMovements = [];
  const movement = {
    id: `MOV-${3319 + store.stockMovements.length}`,
    sku,
    movementType,
    quantityDelta,
    referenceDoc,
    createdAt: new Date().toISOString(),
  };
  store.stockMovements.unshift(movement);
  return movement;
}

export function transferWarehouseStock(store, { sku, fromWarehouse, toWarehouse, quantity }) {
  if (fromWarehouse.toLowerCase() === toWarehouse.toLowerCase()) {
    throw new ApiError(
      422,
      "SAME_WAREHOUSE_TRANSFER",
      "Source and destination warehouses must be different"
    );
  }

  const sourceItem = store.inventory.find(
    (i) => i.sku === sku && i.warehouse.toLowerCase() === fromWarehouse.toLowerCase()
  );

  if (!sourceItem) {
    throw new ApiError(
      404,
      "SOURCE_STOCK_NOT_FOUND",
      `SKU ${sku} not found at source warehouse '${fromWarehouse}'`
    );
  }

  if (sourceItem.quantityOnHand < quantity) {
    throw new ApiError(
      409,
      "INSUFFICIENT_STOCK",
      `Insufficient stock at ${fromWarehouse}: requested ${quantity}, available ${sourceItem.quantityOnHand}`
    );
  }

  sourceItem.quantityOnHand -= quantity;

  let destItem = store.inventory.find(
    (i) => i.sku === sku && i.warehouse.toLowerCase() === toWarehouse.toLowerCase()
  );

  if (destItem) {
    destItem.quantityOnHand += quantity;
  } else {
    destItem = {
      sku: sourceItem.sku,
      name: sourceItem.name,
      warehouse: toWarehouse,
      quantityOnHand: quantity,
      reorderPoint: sourceItem.reorderPoint,
      unitCost: sourceItem.unitCost,
    };
    store.inventory.push(destItem);
  }

  const movement = recordStockMovement(store, {
    sku,
    movementType: "TRANSFER",
    quantityDelta: quantity,
    referenceDoc: `${fromWarehouse} -> ${toWarehouse}`,
  });

  return { movement, sourceItem, destItem };
}

export function computeInventoryValuation(inventory) {
  let totalUnits = 0;
  let totalValuation = 0;
  const lowStockItems = [];

  const breakdown = inventory.map((item) => {
    const valuation = item.quantityOnHand * item.unitCost;
    const isLowStock = item.quantityOnHand < item.reorderPoint;
    totalUnits += item.quantityOnHand;
    totalValuation += valuation;
    if (isLowStock) {
      lowStockItems.push({
        sku: item.sku,
        name: item.name,
        warehouse: item.warehouse,
        quantityOnHand: item.quantityOnHand,
        reorderPoint: item.reorderPoint,
        shortfall: item.reorderPoint - item.quantityOnHand,
      });
    }
    return {
      ...item,
      valuation,
      lowStock: isLowStock,
    };
  });

  return {
    skuCount: inventory.length,
    totalUnits,
    totalValuation,
    lowStockCount: lowStockItems.length,
    lowStockItems,
    breakdown,
  };
}

export function generateAiReplenishmentPlan(store) {
  const valuation = computeInventoryValuation(store.inventory);
  const suggestions = valuation.lowStockItems.map((item) => {
    const recommendedOrderQty = Math.max(item.shortfall * 2, 100);
    return {
      sku: item.sku,
      name: item.name,
      warehouse: item.warehouse,
      currentQty: item.quantityOnHand,
      reorderPoint: item.reorderPoint,
      recommendedOrderQty,
      rationale: `Stock (${item.quantityOnHand}) is below reorder point (${item.reorderPoint}). Recommend ordering ${recommendedOrderQty} units to restore 2x safety buffer.`,
    };
  });

  return {
    alertCount: suggestions.length,
    suggestions,
    citations: suggestions.map((s) => s.sku),
  };
}