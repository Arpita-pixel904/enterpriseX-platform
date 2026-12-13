import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../app.js";
import { resetStore } from "../store/erpStore.js";
import { resetKnowledgeBase } from "../services/hybridRagEngine.js";

let server;
let baseUrl;

beforeEach(async () => {
  resetStore();
  resetKnowledgeBase();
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

test("AI evaluation harness passes release quality gates across grounding, RBAC, security, and fallback", async () => {
  const res = await fetch(`${baseUrl}/api/v1/ai/evaluate`);
  assert.equal(res.status, 200);
  const report = (await res.json()).data;

  assert.equal(report.metrics.totalCases, 6);
  assert.equal(report.metrics.passRatePct, 100);
  assert.equal(report.metrics.securityPassRatePct, 100);
  assert.equal(report.metrics.ragTop1Precision, 1);
  assert.equal(report.qualityGate.passed, true);
});