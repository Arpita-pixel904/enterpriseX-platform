# EnterpriseX — Integrated Finance, Procurement, Inventory & Sales ERP

EnterpriseX is a full-stack, modular ERP platform connecting Finance, Procurement, Vendor Management, Goods Receipt, Inventory, and Sales workflows with role-isolated Hybrid RAG, Human-in-the-Loop (HITL) agent workflows, event-driven webhooks, security DLP controls, AI quality gates, and consolidated executive analytics.

## Repository Structure
- `frontend/` — Next.js App Router + Tailwind CSS ERP UI & Copilot Drawer (`vercel.json`, `Dockerfile`)
- `backend/` — Express.js (ES Modules) REST APIs, RBAC Governance, Double-Entry Finance, P2P 3-Way Match, Inventory, O2C, Hybrid RAG, HITL Workflows, Event Bus, Security Hardening, AI Evaluator, Executive Analytics & Telemetry (`Dockerfile`)
- `database/` — PostgreSQL 16 + `pgvector` SQL Migrations & Seed Data (`docker-compose.yml`)
- `.github/workflows/ci.yml` — Automated CI/CD test & build pipeline
- `render.yaml` — Render Web Service deployment blueprint for Backend
- `docs/` — Per-assessment architecture & verification documentation across all 15 assessments

## Completed Assessments (15 / 15)
- [x] **Assessment 01 – ERP Frontend Architecture** (`frontend/`, `docs/assessment-01-frontend-architecture.md`)
- [x] **Assessment 02 – ERP Backend Architecture** (`backend/`, `docs/assessment-02-backend-apis.md`)
- [x] **Assessment 03 – PostgreSQL ERP Database Design & Schema** (`database/`, `docker-compose.yml`, `docs/assessment-03-database-schema.md`)
- [x] **Assessment 04 – Authentication, RBAC & Enterprise Governance** (`backend/src/middleware/authRbac.js`, `backend/src/routes/auth.js`, `docs/assessment-04-auth-rbac-governance.md`)
- [x] **Assessment 05 – Finance & Accounting Core Engine** (`backend/src/services/financeEngine.js`, `backend/src/routes/finance.js`, `docs/assessment-05-finance-accounting.md`)
- [x] **Assessment 06 – Procurement, Vendor Onboarding & 3-Way GRN Matching** (`backend/src/services/procurementEngine.js`, `backend/src/routes/procurement.js`, `docs/assessment-06-procurement-3way-match.md`)
- [x] **Assessment 07 – Inventory, Warehouse Operations & Automated Reorder Engine** (`backend/src/services/inventoryEngine.js`, `backend/src/routes/inventory.js`, `docs/assessment-07-inventory-warehouse.md`)
- [x] **Assessment 08 – Sales, Order Fulfillment & Automated Revenue Recognition** (`backend/src/services/salesEngine.js`, `backend/src/routes/sales.js`, `docs/assessment-08-sales-order-to-cash.md`)
- [x] **Assessment 09 – Hybrid RAG Knowledge Base & Semantic ERP Search** (`backend/src/services/hybridRagEngine.js`, `backend/src/routes/ai.js`, `docs/assessment-09-hybrid-rag-search.md`)
- [x] **Assessment 10 – Multi-Step Agentic Workflows & Human-in-the-Loop (HITL) Approvals** (`backend/src/services/agentWorkflowEngine.js`, `backend/src/routes/ai.js`, `docs/assessment-10-agentic-workflows-hitl.md`)
- [x] **Assessment 11 – AI Evaluation, Quality Gates & Regression Testing** (`backend/src/services/aiEvaluator.js`, `backend/src/routes/ai.js`, `docs/assessment-11-ai-evaluation-quality-gates.md`)
- [x] **Assessment 12 – Observability, Telemetry, CI/CD & Production Deployment** (`backend/src/middleware/observability.js`, `render.yaml`, `frontend/vercel.json`, `.github/workflows/ci.yml`, `docs/assessment-12-observability-deployment.md`)
- [x] **Assessment 13 – Cross-Module Event Bus, Asynchronous Processing & Webhooks** (`backend/src/services/erpEventBus.js`, `backend/src/routes/events.js`, `docs/assessment-13-event-bus-webhooks.md`)
- [x] **Assessment 14 – Security Hardening, PII Redaction, Rate Limiting & Compliance Controls** (`backend/src/middleware/securityHardening.js`, `docs/assessment-14-security-compliance.md`)
- [x] **Assessment 15 – Executive Analytics Consolidation, Capstone Verification & Live Deployment** (`backend/src/services/executiveAnalytics.js`, `backend/src/routes/executive.js`, `docs/assessment-15-executive-analytics-capstone.md`)

## Quick Start & Full Verification
```bash
# 1. Start PostgreSQL + pgvector
docker compose up -d postgres

# 2. Run All Backend Unit, Integration, AI Eval & Capstone Tests
cd backend && npm install && npm test && npm run dev

# 3. Run Frontend Tests & Production Build
cd frontend && npm install && npm test && npm run build && npm run dev