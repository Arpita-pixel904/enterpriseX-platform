import { Router } from "express";
import { aiQuerySchema } from "../validators/schemas.js";
import { runErpCopilot } from "../services/llmOrchestrator.js";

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

export default router;