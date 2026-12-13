import test from "node:test";
import assert from "node:assert/strict";
import { REQUIRED_TABLES, verifyMigrationSchema } from "../db/schemaValidator.js";

test("PostgreSQL migration defines all 12 ERP and AI vector/audit tables", () => {
  const report = verifyMigrationSchema();
  assert.equal(REQUIRED_TABLES.length, 12);
  assert.deepEqual(report.missingTables, []);
  assert.equal(report.valid, true);
});

test("schema enforces financial double-entry, non-negative stock, and pgvector extension", () => {
  const report = verifyMigrationSchema();
  assert.equal(report.hasPgVector, true);
  assert.equal(report.hasDoubleEntryCheck, true);
  assert.equal(report.hasNonNegativeStock, true);
  assert.equal(report.seedHasData, true);
});