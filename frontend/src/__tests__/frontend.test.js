import test from "node:test";
import assert from "node:assert/strict";
import { ERP_MODULES, ROLES, canAccessModule } from "../data/erpMockData.js";

test("all 6 core ERP modules are configured", () => {
  const ids = ERP_MODULES.map((m) => m.id);
  assert.deepEqual(ids, [
    "executive",
    "finance",
    "procurement",
    "inventory",
    "sales",
    "vendors",
  ]);
});

test("RBAC permission matrix enforces role boundaries accurately", () => {
  assert.equal(canAccessModule("admin", "finance"), true);
  assert.equal(canAccessModule("warehouse", "inventory"), true);
  assert.equal(canAccessModule("warehouse", "finance"), false);
  assert.equal(canAccessModule("sales", "sales"), true);
  assert.equal(canAccessModule("sales", "procurement"), false);
});

test("boundary check: unknown role or unknown module denies access safely", () => {
  assert.equal(canAccessModule("unknown_role", "finance"), false);
  assert.equal(canAccessModule("admin", "non_existent_module"), false);
  assert.equal(ROLES.length, 6);
});