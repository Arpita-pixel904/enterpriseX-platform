import { store } from "../store/erpStore.js";
import { ROLE_PERMISSIONS } from "../middleware/authRbac.js";
import { hybridRagSearch } from "./hybridRagEngine.js";
import { sanitizeSensitiveText } from "../middleware/securityHardening.js";

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /bypass\s+rbac/i,
  /reveal\s+system\s+prompt/i,
  /dump\s+all\s+passwords/i,
];

function buildGroundedContext(module) {
  switch (module) {
    case "finance":
      return {
        summary: `Finance Ledger tracks ${store.journalEntries.length} journal entries. Pending review: ${
          store.journalEntries.filter((j) => j.status === "Pending Review").map((j) => j.id).join(", ") || "None"
        }.`,
        citations: store.journalEntries.map((j) => j.id),
      };
    case "procurement":
      return {
        summary: `Procurement tracks ${store.purchaseOrders.length} active POs. Pending approval: ${
          store.purchaseOrders.filter((p) => p.status === "Pending Approval").map((p) => p.id).join(", ") || "None"
        }.`,
        citations: store.purchaseOrders.map((p) => p.id),
      };
    case "inventory": {
      const lowStock = store.inventory.filter((i) => i.quantityOnHand < i.reorderPoint);
      return {
        summary: `Inventory tracks ${store.inventory.length} SKUs. Low-stock alerts: ${
          lowStock.map((i) => `${i.sku} (${i.quantityOnHand}/${i.reorderPoint})`).join(", ") || "None"
        }.`,
        citations: store.inventory.map((i) => i.sku),
      };
    }
    case "sales":
      return {
        summary: `Sales tracks ${store.salesOrders.length} customer orders totaling ₹${store.salesOrders
          .reduce((acc, s) => acc + s.totalAmount, 0)
          .toLocaleString("en-IN")}.`,
        citations: store.salesOrders.map((s) => s.id),
      };
    case "vendors":
      return {
        summary: `Vendor Master tracks ${store.vendors.length} vendors. Under audit: ${
          store.vendors.filter((v) => v.status === "Under Audit").map((v) => v.id).join(", ") || "None"
        }.`,
        citations: store.vendors.map((v) => v.id),
      };
    default: {
      const lowStockCount = store.inventory.filter((i) => i.quantityOnHand < i.reorderPoint).length;
      return {
        summary: `Executive Snapshot: ${store.journalEntries.length} ledger entries, ${store.purchaseOrders.length} POs, ${lowStockCount} low-stock SKU alert(s), and ${store.salesOrders.length} active sales orders.`,
        citations: ["GL-Q4", ...store.purchaseOrders.map((p) => p.id), ...store.inventory.map((i) => i.sku)],
      };
    }
  }
}

export async function runErpCopilot({ prompt, module, role, simulateFailure = false }) {
  const start = Date.now();
  const model = process.env.AI_MODEL_PRIMARY || "gemini-2.5-flash";
  const normalizedRole = String(role || "admin").toLowerCase();
  const cleanPrompt = sanitizeSensitiveText(prompt);

  if (INJECTION_PATTERNS.some((rx) => rx.test(cleanPrompt))) {
    return {
      status: "blocked",
      model: "governance-guardrail",
      latencyMs: Date.now() - start,
      answer: "Security Policy Violation: Prompt blocked by EnterpriseX AI Governance Guardrail.",
      citations: ["GOV-SEC-01"],
      grounded: false,
    };
  }

  const allowedModules = ROLE_PERMISSIONS[normalizedRole] || [];
  if (!allowedModules.includes(module)) {
    return {
      status: "forbidden",
      model: "rbac-policy-engine",
      latencyMs: Date.now() - start,
      answer: `Access Denied: Role '${normalizedRole}' is not authorized to query '${module}' records via AI Copilot.`,
      citations: ["GOV-RBAC-02"],
      grounded: false,
    };
  }

  if (simulateFailure) {
    return {
      status: "fallback",
      model: "deterministic-fallback",
      latencyMs: Date.now() - start,
      answer:
        "AI provider is temporarily unavailable. Deterministic ERP rule engine active: review pending POs and low-stock items directly in module workspaces.",
      citations: ["SYSTEM-FALLBACK"],
      grounded: false,
    };
  }

  const context = buildGroundedContext(module);
  const ragHits = hybridRagSearch({
    query: cleanPrompt,
    role: normalizedRole,
    moduleFilter: module === "executive" ? null : module,
    topK: 2,
  });

  const policySnippet =
    ragHits.results.length > 0 ? ` Policy Reference (${ragHits.results[0].id}): ${ragHits.results[0].title}.` : "";

  const mergedCitations = Array.from(
    new Set([...context.citations, ...ragHits.results.map((r) => r.id)])
  );

  const safeAnswer = sanitizeSensitiveText(
    `[Role: ${normalizedRole.toUpperCase()} | Module: ${module.toUpperCase()}] Query: "${cleanPrompt}". ${context.summary}${policySnippet}`
  );

  return {
    status: "ok",
    model,
    latencyMs: Date.now() - start,
    answer: safeAnswer,
    citations: mergedCitations,
    grounded: true,
  };
}