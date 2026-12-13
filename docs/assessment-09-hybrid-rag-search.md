# Assessment 09 – Hybrid RAG Knowledge Base & Semantic ERP Search

## 1. Objective
Implement a role-aware Hybrid Retrieval-Augmented Generation (RAG) engine combining semantic vector cosine similarity with lexical keyword matching, integrated into the EnterpriseX AI Copilot.

## 2. Retrieval & Security Architecture
- **Hybrid Scoring Fusion:** Combines dense vector cosine similarity (`60%`) with normalized lexical keyword overlap (`40%`) across indexed ERP Standard Operating Procedures (SOPs).
- **RBAC Pre-Filtering:** Filters candidate knowledge chunks against `ROLE_PERMISSIONS[role]` prior to ranking and rejects unauthorized `moduleFilter` scopes with `403 FORBIDDEN_RAG_SCOPE`.
- **Copilot Grounding:** `runErpCopilot` automatically queries the Hybrid RAG index and merges policy citations (`KB-*`) with live transactional record IDs.

## 3. Verification
```bash
cd backend
npm test