import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../app.js";
import { resetStore, store } from "../store/erpStore.js";

let server;
let baseUrl;

beforeEach(async () => {
  resetStore();
  store.goodsReceipts = [];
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

test("end-to-end P2P flow: PO approval -> GRN stock increment -> 3-Way Match", async () => {
  // 1. Approve pending PO-8843
  const approveRes = await fetch(`${baseUrl}/api/v1/procurement/purchase-orders/PO-8843/approve`, {
    method: "POST",
  });
  assert.equal(approveRes.status, 200);
  const approvedPo = (await approveRes.json()).data;
  assert.equal(approvedPo.status, "Awaiting GRN");

  // 2. Record GRN for PO-8843 (+120 units of SKU-409, which started at 38)
  const grnRes = await fetch(`${baseUrl}/api/v1/procurement/grn`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      poId: "PO-8843",
      sku: "SKU-409",
      receivedQty: 120,
    }),
  });
  assert.equal(grnRes.status, 201);
  const grnBody = (await grnRes.json()).data;
  assert.equal(grnBody.updatedItem.quantityOnHand, 158);

  // 3. Perform 3-Way Match within 2% tolerance -> APPROVED_FOR_PAYMENT
  const matchOkRes = await fetch(`${baseUrl}/api/v1/procurement/three-way-match`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      poId: "PO-8843",
      invoiceAmount: 1550000,
      tolerancePct: 2,
    }),
  });
  assert.equal(matchOkRes.status, 200);
  const matchOk = (await matchOkRes.json()).data;
  assert.equal(matchOk.matched, true);
  assert.equal(matchOk.disposition, "APPROVED_FOR_PAYMENT");

  // 4. Invoice exceeding tolerance -> HOLD_PRICE_VARIANCE
  const matchHoldRes = await fetch(`${baseUrl}/api/v1/procurement/three-way-match`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      poId: "PO-8843",
      invoiceAmount: 1700000,
      tolerancePct: 2,
    }),
  });
  const matchHold = (await matchHoldRes.json()).data;
  assert.equal(matchHold.matched, false);
  assert.equal(matchHold.disposition, "HOLD_PRICE_VARIANCE");
});

test("3-way match fails with 422 MISSING_GRN if goods have not been received yet", async () => {
  const res = await fetch(`${baseUrl}/api/v1/procurement/three-way-match`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      poId: "PO-8841",
      invoiceAmount: 860000,
    }),
  });
  assert.equal(res.status, 422);
  const body = await res.json();
  assert.equal(body.error.code, "MISSING_GRN");
});