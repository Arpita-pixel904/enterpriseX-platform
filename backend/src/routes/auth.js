import { Router } from "express";
import { z } from "zod";
import {
  DEMO_USERS,
  ROLE_PERMISSIONS,
  signToken,
  requireAuth,
  requireModuleAccess,
  governanceAuditLog,
} from "../middleware/authRbac.js";
import { getSecurityPostureSummary } from "../middleware/securityHardening.js";
import { ApiError } from "../middleware/errorHandler.js";

const router = Router();

const loginSchema = z.object({
  email: z.string().email("Valid enterprise email is required"),
});

router.post("/login", (req, res, next) => {
  try {
    const { email } = loginSchema.parse(req.body);
    const user = DEMO_USERS.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "No active ERP user found for this email");
    }

    const token = signToken(user);
    res.json({
      success: true,
      data: {
        token,
        user,
        permissions: ROLE_PERMISSIONS[user.role],
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get("/me", requireAuth, (req, res) => {
  res.json({
    success: true,
    data: {
      user: req.user,
      permissions: ROLE_PERMISSIONS[req.user.role] || [],
    },
  });
});

router.get("/audit-logs", requireAuth, requireModuleAccess("audit"), (req, res) => {
  res.json({
    success: true,
    count: governanceAuditLog.length,
    data: governanceAuditLog,
  });
});

router.get("/security-posture", (req, res) => {
  res.json({
    success: true,
    data: getSecurityPostureSummary(),
  });
});

export default router;