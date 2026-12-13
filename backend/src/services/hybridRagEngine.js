import { ROLE_PERMISSIONS } from "../middleware/authRbac.js";
import { ApiError } from "../middleware/errorHandler.js";

const VOCAB_DIMENSIONS = [
  "finance",
  "ledger",
  "journal",
  "gst",
  "tax",
  "audit",
  "procurement",
  "vendor",
  "po",
  "grn",
  "match",
  "invoice",
  "inventory",
  "stock",
  "warehouse",
  "sku",
  "reorder",
  "sales",
  "order",
  "dispatch",
  "revenue",
  "compliance",
  "approval",
  "sla",
];

const INITIAL_KNOWLEDGE_BASE = [
  {
    id: "KB-FIN-001",
    module: "finance",
    title: "Double-Entry & Segregation of Duties Policy",
    content:
      "All general ledger journal entries must balance total debits against total credits. Under Segregation of Duties (SoD), the finance officer who drafts a journal entry cannot self-post it; a secondary finance reviewer or manager must approve posting.",
  },
  {
    id: "KB-FIN-002",
    module: "finance",
    title: "GST Input Tax Credit Reconciliation Guideline",
    content:
      "GST Input Tax Credit (1410-GST-ITC) must be reconciled against vendor tax invoices prior to monthly return filing. Unposted GST clearing entries require controller review.",
  },
  {
    id: "KB-PROC-001",
    module: "procurement",
    title: "High-Value Purchase Order Approval Thresholds",
    content:
      "Purchase orders at or above ₹10,00,000 require Department Manager approval before vendor dispatch. Vendors marked Under Audit or below 90% SLA score are placed on automatic compliance hold.",
  },
  {
    id: "KB-PROC-002",
    module: "procurement",
    title: "3-Way Invoice Matching Tolerance Standard",
    content:
      "Vendor invoices must pass 3-way matching across Purchase Order, verified Goods Receipt Note (GRN), and Invoice amount within a 2% price variance tolerance before payment release.",
  },
  {
    id: "KB-INV-001",
    module: "inventory",
    title: "Warehouse Safety Stock & Automated Reorder Protocol",
    content:
      "When warehouse SKU quantity on hand drops below the configured reorder point, the replenishment engine triggers a 2x safety buffer purchase recommendation at Pune Chakan Hub.",
  },
  {
    id: "KB-SALES-001",
    module: "sales",
    title: "Order-to-Cash Dispatch & Revenue Recognition Standard",
    content:
      "Sales orders reserve stock upon confirmation. Upon warehouse dispatch, customer invoices are issued and Revenue (4010-SALES) plus COGS (5010-COGS) journal entries are auto-posted.",
  },
];

let knowledgeDocuments = [];

export function computeDeterministicEmbedding(text) {
  const tokens = String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  const vec = VOCAB_DIMENSIONS.map((dim) => {
    let score = 0;
    for (const tok of tokens) {
      if (tok === dim) score += 1.0;
      else if (tok.includes(dim) || dim.includes(tok)) score += 0.4;
    }
    return score;
  });

  const norm = Math.sqrt(vec.reduce((acc, v) => acc + v * v, 0)) || 1;
  return vec.map((v) => Number((v / norm).toFixed(6)));
}

function cosineSimilarity(vecA, vecB) {
  let dot = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
  }
  return Number(dot.toFixed(6));
}

function lexicalKeywordScore(query, docText) {
  const qTokens = Array.from(
    new Set(
      String(query || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, " ")
        .split(/\s+/)
        .filter((t) => t.length > 2)
    )
  );
  if (qTokens.length === 0) return 0;

  const lowerDoc = docText.toLowerCase();
  let hits = 0;
  for (const token of qTokens) {
    if (lowerDoc.includes(token)) hits += 1;
  }
  return Number((hits / qTokens.length).toFixed(6));
}

export function resetKnowledgeBase() {
  knowledgeDocuments = INITIAL_KNOWLEDGE_BASE.map((doc) => ({
    ...doc,
    embedding: computeDeterministicEmbedding(`${doc.title} ${doc.content}`),
  }));
}

resetKnowledgeBase();

export function ingestKnowledgeDocument({ id, module, title, content }) {
  const cleanId = id || `KB-${module.toUpperCase()}-${100 + knowledgeDocuments.length}`;
  const doc = {
    id: cleanId,
    module,
    title,
    content,
    embedding: computeDeterministicEmbedding(`${title} ${content}`),
  };
  knowledgeDocuments.unshift(doc);
  return doc;
}

export function hybridRagSearch({ query, role = "admin", moduleFilter = null, topK = 3 }) {
  const normalizedRole = String(role || "admin").toLowerCase();
  const allowedModules = ROLE_PERMISSIONS[normalizedRole];
  if (!allowedModules) {
    throw new ApiError(403, "UNKNOWN_ROLE", `Role '${normalizedRole}' is not recognized`);
  }

  if (moduleFilter && !allowedModules.includes(moduleFilter)) {
    throw new ApiError(
      403,
      "FORBIDDEN_RAG_SCOPE",
      `Role '${normalizedRole}' cannot search module '${moduleFilter}'`
    );
  }

  const queryVec = computeDeterministicEmbedding(query);

  const candidates = knowledgeDocuments
    .filter((doc) => allowedModules.includes(doc.module))
    .filter((doc) => (!moduleFilter ? true : doc.module === moduleFilter))
    .map((doc) => {
      const vectorScore = cosineSimilarity(queryVec, doc.embedding);
      const lexicalScore = lexicalKeywordScore(query, `${doc.title} ${doc.content}`);
      // Weighted Hybrid Fusion: 60% semantic vector similarity + 40% lexical overlap
      const hybridScore = Number((0.6 * vectorScore + 0.4 * lexicalScore).toFixed(4));
      return {
        id: doc.id,
        module: doc.module,
        title: doc.title,
        content: doc.content,
        scores: {
          vector: vectorScore,
          lexical: lexicalScore,
          hybrid: hybridScore,
        },
      };
    })
    .filter((item) => item.scores.hybrid > 0)
    .sort((a, b) => b.scores.hybrid - a.scores.hybrid)
    .slice(0, topK);

  return {
    query,
    role: normalizedRole,
    allowedModules,
    resultCount: candidates.length,
    results: candidates,
  };
}