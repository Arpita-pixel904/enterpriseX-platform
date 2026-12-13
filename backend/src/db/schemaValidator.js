import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../../../");

export const REQUIRED_TABLES = [
  "erp_users",
  "chart_of_accounts",
  "journal_entries",
  "journal_lines",
  "vendors",
  "purchase_orders",
  "inventory_items",
  "goods_receipt_notes",
  "stock_movements",
  "sales_orders",
  "erp_knowledge_embeddings",
  "ai_audit_logs",
];

export function verifyMigrationSchema() {
  const migrationPath = path.join(REPO_ROOT, "database", "migrations", "001_init_erp_schema.sql");
  const seedPath = path.join(REPO_ROOT, "database", "seeds", "001_seed_erp_data.sql");

  const sql = fs.readFileSync(migrationPath, "utf-8");
  const seedSql = fs.readFileSync(seedPath, "utf-8");

  const missingTables = REQUIRED_TABLES.filter(
    (tbl) => !new RegExp(`CREATE TABLE IF NOT EXISTS\\s+${tbl}\\b`, "i").test(sql)
  );

  const hasPgVector = /CREATE EXTENSION IF NOT EXISTS\s+vector/i.test(sql);
  const hasDoubleEntryCheck = /chk_single_sided_line/i.test(sql);
  const hasNonNegativeStock = /quantity_on_hand\s+INTEGER\s+NOT\s+NULL\s+DEFAULT\s+0\s+CHECK\s*\(quantity_on_hand\s*>=\s*0\)/i.test(sql);

  return {
    valid: missingTables.length === 0 && hasPgVector && hasDoubleEntryCheck && hasNonNegativeStock,
    missingTables,
    hasPgVector,
    hasDoubleEntryCheck,
    hasNonNegativeStock,
    seedHasData: seedSql.includes("INSERT INTO vendors") && seedSql.includes("INSERT INTO journal_lines"),
  };
}