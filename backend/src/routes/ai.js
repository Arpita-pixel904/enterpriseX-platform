import { Router } from "express";
import {
  aiQuerySchema,
  ragSearchSchema,
  ragIngestSchema,
  workflowDecisionSchema,
} from "../validators/schemas.js";
import { runErpCopilot } from "../services/llmOrchestrator.js";
import { hybridRagSearch, ingestKnowledgeDocument } from "../services/hybridRagEngine.js";
import {
  listWorkflowRuns,
  runReplenishmentWorkflow,
  decideWorkflowRun,
} from "../services/agentWorkflowEngine.js";
import { runAiEvaluationSuite } from "../services/aiEvaluator.js";
import { requireAuth, requireModuleAccess, recordGovernanceEvent } from "../middleware/authRbac.js";

const router = Router();

router.post("/copilot", async (req, res, next) => {
  try {
    const parsed = aiQuerySchema.parse(req.body);
    const effectiveRole = req.user ? req.user.role : parsed.role;
    const result = await runErpCopilot({
      ...parsed,
      role: effectiveRole,
    });
    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/rag/search", (req, res, next) => {
  try {
    const parsed = ragSearchSchema.parse(req.body);
    const effectiveRole = req.user ? req.user.role : parsed.role;
    const searchResult = hybridRagSearch({
      query: parsed.query,
      role: effectiveRole,
      moduleFilter: parsed.moduleFilter,
      topK: parsed.topK,
    });
    res.json({
      success: true,
      data: searchResult,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/rag/ingest", requireAuth, requireModuleAccess("audit"), (req, res, next) => {
  try {
    const parsed = ragIngestSchema.parse(req.body);
    const doc = ingestKnowledgeDocument(parsed);
    res.status(201).json({
      success: true,
      data: {
        id: doc.id,
        module: doc.module,
        title: doc.title,
        vectorDimensions: doc.embedding.length,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get("/workflows", (req, res) => {
  const runs = listWorkflowRuns();
  res.json({ success: true, count: runs.length, data: runs });
});

router.post("/workflows/replenishment", (req, res, next) => {
  try {
    const actor = req.user?.email || "ops@enterprisex.io";
    const role = req.user?.role || "admin";
    const run = runReplenishmentWorkflow({ requestedBy: actor, role });

    recordGovernanceEvent({
      actor,
      role,
      action: "AGENT_WORKFLOW_STARTED",
      resourceId: run.id,
    });

    res.status(201).json({ success: true, data: run });
  } catch (err) {
    next(err);
  }
});

router.post("/workflows/:id/decision", (req, res, next) => {
  try {
    const { decision } = workflowDecisionSchema.parse(req.body);
    const decidedBy = req.user?.email || "manager@enterprisex.io";
    const decidedRole = req.user?.role || "manager";

    const result = decideWorkflowRun({
      workflowId: req.params.id,
      decision,
      decidedBy,
      decidedRole,
    });

    recordGovernanceEvent({
      actor: decidedBy,
      role: decidedRole,
      action: `AGENT_WORKFLOW_${decision}D`,
      resourceId: result.workflow.id,
    });

    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

router.get("/evaluate", async (req, res, next) => {
  try {
    const report = await runAiEvaluationSuite();
    res.json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
});

export default router;