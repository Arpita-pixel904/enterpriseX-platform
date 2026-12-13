# Assessment 01 – ERP Frontend Architecture & AI Copilot Extension

## 1. Objective
Build a modular Next.js App Router frontend covering Executive, Finance, Procurement, Inventory, Sales, and Vendor workspaces with permission-aware navigation and a grounded AI Copilot drawer.

## 2. Architecture Decisions
- **Modular Workspace Separation:** Shared shell (`Sidebar`, `Topbar`, `AuthRoleContext`) isolates role state and module switching while preventing unauthorized workspace rendering.
- **Input Validation & Safe Errors:** Quick transaction forms validate minimum lengths and required fields client-side without exposing internal stack traces.
- **AI Copilot Resilience:** Supports streaming response rendering, mid-stream cancellation (`Stop`), source citation badges grounded in ERP record IDs, and an explicit fallback banner when the AI provider is offline so core ERP workflows stay unaffected.

## 3. Setup & Verification
```bash
cd frontend
npm install
npm test
npm run dev