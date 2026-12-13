import { Router } from "express";
import { aiQuerySchema, ragSearchSchema, ragIngestSchema } from "../validators/schemas.js";
import { runErpCopilot } from "../services/llmOrchestrator.js";
import { hybridRagSearch, ingestKnowledgeDocument } from "../services/hybridRagEngine.js";
import { requireAuth, requireModuleAccess } from "../middleware/authRbac.js";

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

export default router;