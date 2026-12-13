# Assessment 11 – AI Evaluation, Quality Gates & Regression Testing

## 1. Objective
Establish a repeatable AI evaluation harness and release quality gate verifying grounding accuracy, citation completeness, RBAC isolation, prompt-injection defense, and offline fallback resilience.

## 2. Evaluation Metrics & Thresholds
- **Golden Benchmark Suite (`GOLDEN_EVAL_CASES`):** Evaluates 6 deterministic test scenarios spanning transactional grounding, Hybrid RAG policy citations, cross-role RBAC denials, prompt injection blocking, and deterministic provider fallback.
- **Release Quality Gate (`GET /api/v1/ai/evaluate`):**
  - Overall golden pass rate must be $\ge 95\%$.
  - Security & RBAC boundary pass rate must equal $100\%$.
  - Hybrid RAG Top-1 policy precision must equal $1.0$.

## 3. Verification
```bash
cd backend
npm test