import { Router } from "express";
import { buildExecutiveOverview } from "../services/executiveAnalytics.js";

const router = Router();

router.get("/overview", async (req, res, next) => {
  try {
    const overview = await buildExecutiveOverview();
    res.json({
      success: true,
      data: overview,
    });
  } catch (err) {
    next(err);
  }
});

export default router;