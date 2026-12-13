import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../app.js";
import { resetKnowledgeBase } from "../services/hybridRagEngine.js";

let server;
let baseUrl;

beforeEach(async () => {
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

test("hybrid RAG search ranks relevant ERP policy chunks using vector + lexical fusion", async () => {
  const res = await fetch(`${baseUrl}/api/v1/ai/rag/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: "3-way invoice matching tolerance GRN",
      role: "procurement",
      topK: 2,
    }),
  });
  assert.equal(res.status, 200);
  const data = (await res.json()).data;
  assert.ok(data.resultCount >= 1);
  assert.equal(data.results[0].id, "KB-PROC-002");
  assert.ok(data.results[0].scores.hybrid > 0);
});

test("hybrid RAG enforces RBAC and hides restricted module policies from unauthorized roles", async () => {
  const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "warehouse@enterprisex.io" }),
  });
  const token = (await loginRes.json()).data.token;

  // Warehouse querying finance policy without filter gets 0 finance docs
  const searchRes = await fetch(`${baseUrl}/api/v1/ai/rag/search`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      query: "double entry journal segregation of duties",
    }),
  });
  assert.equal(searchRes.status, 200);
  const searchData = (await searchRes.json()).data;
  assert.equal(searchData.results.some((r) => r.module === "finance"), false);

  // Explicit finance filter returns 403 FORBIDDEN_RAG_SCOPE
  const forbiddenRes = await fetch(`${baseUrl}/api/v1/ai/rag/search`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      query: "GST tax reconciliation",
      moduleFilter: "finance",
    }),
  });
  assert.equal(forbiddenRes.status, 403);
  assert.equal((await forbiddenRes.json()).error.code, "FORBIDDEN_RAG_SCOPE");
});

test("admin can ingest new ERP policy document into vector store and retrieve it", async () => {
  const adminLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "admin@enterprisex.io" }),
  });
  const adminToken = (await adminLogin.json()).data.token;

  const ingestRes = await fetch(`${baseUrl}/api/v1/ai/rag/ingest`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      id: "KB-INV-099",
      module: "inventory",
      title: "Cold Chain & Hazardous SKU Storage Policy",
      content: "Hazardous industrial solvents and copper coils require temperature logging at Pune Chakan Hub.",
    }),
  });
  assert.equal(ingestRes.status, 201);

  const queryRes = await fetch(`${baseUrl}/api/v1/ai/rag/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: "hazardous SKU storage warehouse",
      role: "warehouse",
    }),
  });
  const queryData = (await queryRes.json()).data;
  assert.equal(queryData.results[0].id, "KB-INV-099");
});