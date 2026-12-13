# Assessment 03 – PostgreSQL ERP Database Design & Schema

## 1. Objective
Design a normalized, constraint-enforced PostgreSQL 16 + `pgvector` schema covering double-entry accounting, vendor compliance, purchase orders, 3-way GRN matching, stock movements, sales orders, and AI governance/vector retrieval.

## 2. Schema Highlights
- **Financial Integrity:** `chart_of_accounts`, `journal_entries`, and `journal_lines` enforce single-sided positive debit/credit entries via `chk_single_sided_line`.
- **Supply Chain & Inventory Integrity:** `purchase_orders`, `goods_receipt_notes`, `inventory_items`, and `stock_movements` enforce referential links and `quantity_on_hand >= 0` checks.
- **AI Governance & Vector Grounding:**
  - `erp_knowledge_embeddings` stores `vector(1536)` chunks tagged with `allowed_roles TEXT[]` for role-aware RAG filtering.
  - `ai_audit_logs` records prompt metadata, model name, citations, latency, and fallback events.

## 3. Running with Docker & Verifying Schema
```bash
docker compose up -d postgres
cd backend
npm test