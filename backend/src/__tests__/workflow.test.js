import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../app.js";
import { resetStore, store } from "../store/erpStore.js";
import { resetWorkflowRuns } from "../services/agentWorkflowEngine.js";

let server;
let baseUrl;

beforeEach(async () => {
  resetStore();
  resetWorkflowRuns();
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

test("multi-step replenishment workflow pauses at HITL gate and creates PO upon APPROVE", async () => {
  const initialPoCount = store.purchaseOrders.length;

  const startRes = await fetch(`${baseUrl}/api/v1/ai/workflows/replenishment`, {
    method: "POST",
  });
  assert.equal(startRes.status, 201);
  const run = (await startRes.json()).data;
  assert.equal(run.status, "PENDING_HUMAN_APPROVAL");
  assert.equal(run.steps.length, 3);
  // No PO created before human approval
  assert.equal(store.purchaseOrders.length, initialPoCount);

  const approveRes = await fetch(`${baseUrl}/api/v1/ai/workflows/${run.id}/decision`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ decision: "APPROVE" }),
  });
  assert.equal(approveRes.status, 200);
  const decisionBody = (await approveRes.json()).data;
  assert.equal(decisionBody.workflow.status, "APPROVED");
  assert.ok(decisionBody.createdPo);
  assert.equal(store.purchaseOrders.length, initialPoCount + 1);
});

test("rejecting HITL workflow leaves purchase orders untouched", async () => {
  const initialPoCount = store.purchaseOrders.length;

  const startRes = await fetch(`${baseUrl}/api/v1/ai/workflows/replenishment`, {
    method: "POST",
  });
  const run = (await startRes.json()).data;

  const rejectRes = await fetch(`${baseUrl}/api/v1/ai/workflows/${run.id}/decision`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ decision: "REJECT" }),
  });
  assert.equal(rejectRes.status, 200);
  const body = (await rejectRes.json()).data;
  assert.equal(body.workflow.status, "REJECTED");
  assert.equal(body.createdPo, null);
  assert.equal(store.purchaseOrders.length, initialPoCount);
});