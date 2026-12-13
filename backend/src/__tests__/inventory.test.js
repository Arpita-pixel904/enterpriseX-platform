import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../app.js";
import { resetStore, store } from "../store/erpStore.js";

let server;
let baseUrl;

beforeEach(async () => {
  resetStore();
  store.stockMovements = [];
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("inter-warehouse transfer moves stock atomically and logs stock movement", async () => {
  const res = await fetch(`${baseUrl}/api/v1/inventory/transfers`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sku: "SKU-512",
      fromWarehouse: "Pune Chakan Hub",
      toWarehouse: "Mumbai Bhiwandi Depot",
      quantity: 140,
    }),
  });
  assert.equal(res.status, 201);
  const body = (await res.json()).data;
  assert.equal(body.sourceItem.quantityOnHand, 500);
  assert.equal(body.destItem.quantityOnHand, 140);
  assert.equal(body.movement.movementType, "TRANSFER");

  const movRes = await fetch(`${baseUrl}/api/v1/inventory/movements`);
  const movBody = await movRes.json();
  assert.equal(movBody.count, 1);
});

test("rejects transfer to same warehouse with 422 SAME_WAREHOUSE_TRANSFER", async () => {
  const res = await fetch(`${baseUrl}/api/v1/inventory/transfers`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sku: "SKU-512",
      fromWarehouse: "Pune Chakan Hub",
      toWarehouse: "Pune Chakan Hub",
      quantity: 20,
    }),
  });
  assert.equal(res.status, 422);
  assert.equal((await res.json()).error.code, "SAME_WAREHOUSE_TRANSFER");
});

test("valuation and AI replenishment plan identify low-stock SKU-409", async () => {
  const valRes = await fetch(`${baseUrl}/api/v1/inventory/valuation`);
  const val = (await valRes.json()).data;
  assert.equal(val.lowStockCount, 1);
  assert.equal(val.totalValuation, 38 * 4200 + 640 * 350);

  const aiRes = await fetch(`${baseUrl}/api/v1/inventory/ai-replenishment`);
  const aiPlan = (await aiRes.json()).data;
  assert.equal(aiPlan.alertCount, 1);
  assert.equal(aiPlan.suggestions[0].sku, "SKU-409");
  assert.ok(aiPlan.suggestions[0].recommendedOrderQty >= 100);
});