# Assessment 02 – ERP Backend Architecture & Agentic Orchestration

## 1. Objective
Implement a modular Express.js (ES Modules) backend service exposing domain-separated REST endpoints across Finance, Procurement, Inventory, Sales, Vendors, and AI Copilot orchestration.

## 2. Key Engineering Controls
- **Domain Isolation:** Separate route modules (`/api/v1/finance`, `/procurement`, `/inventory`, `/sales`, `/vendors`, `/ai`) backed by strict Zod request validation.
- **Cross-Module Business Invariants:**
  - Finance blocks self-offsetting journal entries (`debitAccount === creditAccount`).
  - Procurement blocks PO creation against vendors marked `Under Audit`.
  - Sales validates available stock and decrements inventory atomically to prevent overselling.
- **LLM Orchestrator:** Centralizes ERP data grounding, record citations, latency tracking, and deterministic fallback behavior when the AI provider is unavailable.
- **Observability Probes:** Exposes `/health` and `/ready` endpoints with structured JSON error envelopes.

## 3. Setup & Verification
```bash
cd backend
npm install
npm test
npm run dev