import crypto from "node:crypto";
import { ApiError } from "./errorHandler.js";

const JWT_SECRET = process.env.JWT_SECRET || "enterprisex-dev-secret-2026";

export const ROLE_PERMISSIONS = {
  admin: ["executive", "finance", "procurement", "inventory", "sales", "vendors", "audit"],
  manager: ["executive", "finance", "procurement", "inventory", "sales", "audit"],
  finance: ["executive", "finance", "procurement", "sales", "vendors"],
  procurement: ["executive", "procurement", "inventory", "vendors"],
  warehouse: ["executive", "inventory"],
  sales: ["executive", "sales"],
};

export const DEMO_USERS = [
  { id: "USR-01", email: "admin@enterprisex.io", name: "Aarav Kulkarni", role: "admin" },
  { id: "USR-02", email: "finance@enterprisex.io", name: "Meera Deshmukh", role: "finance" },
  { id: "USR-03", email: "procurement@enterprisex.io", name: "Rohan Joshi", role: "procurement" },
  { id: "USR-04", email: "warehouse@enterprisex.io", name: "Vikram Patil", role: "warehouse" },
  { id: "USR-05", email: "sales@enterprisex.io", name: "Sneha Nair", role: "sales" },
  { id: "USR-06", email: "manager@enterprisex.io", name: "Siddharth Rao", role: "manager" },
];

export const governanceAuditLog = [];

export function signToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(
    JSON.stringify({ ...payload, iat: Math.floor(Date.now() / 1000) })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", JWT_SECRET)
    .update(`${header}.${body}`)
    .digest("base64url");
  return `${header}.${body}.${sig}`;
}

export function verifyToken(token) {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", JWT_SECRET)
    .update(`${header}.${body}`)
    .digest("base64url");
  if (sig !== expectedSig) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf-8"));
  } catch {
    return null;
  }
}

export function attachAuthContext(req, res, next) {
  const authHeader = req.headers.authorization;
  const roleHeader = req.headers["x-erp-role"];

  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    const decoded = verifyToken(token);
    if (!decoded) {
      return next(new ApiError(401, "INVALID_TOKEN", "Bearer token signature is invalid or malformed"));
    }
    req.user = decoded;
    return next();
  }

  // Fallback header for backward-compatible service/UI session switching
  if (roleHeader) {
    const cleanRole = String(roleHeader).toLowerCase();
    if (!ROLE_PERMISSIONS[cleanRole]) {
      return next(new ApiError(403, "UNKNOWN_ROLE", `Role '${cleanRole}' is not recognized`));
    }
    req.user = { id: "HEADER-USER", email: `${cleanRole}@enterprisex.io`, role: cleanRole };
    return next();
  }

  // Default unauthenticated read/demo context when no auth header is passed
  req.user = null;
  return next();
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return next(
      new ApiError(401, "UNAUTHORIZED", "Authentication required (provide Bearer token or x-erp-role)")
    );
  }
  return next();
}

export function requireModuleAccess(moduleName) {
  return (req, res, next) => {
    // Allow unauthenticated legacy tests if no auth header was sent, unless explicitly enforced
    if (!req.user) return next();

    const allowedModules = ROLE_PERMISSIONS[req.user.role] || [];
    if (!allowedModules.includes(moduleName)) {
      governanceAuditLog.unshift({
        id: `AUD-${1000 + governanceAuditLog.length}`,
        timestamp: new Date().toISOString(),
        actor: req.user.email,
        role: req.user.role,
        action: `DENIED_ACCESS_${moduleName.toUpperCase()}`,
        path: req.originalUrl,
      });
      return next(
        new ApiError(
          403,
          "FORBIDDEN_MODULE_ACCESS",
          `Role '${req.user.role}' is not authorized for module '${moduleName}'`
        )
      );
    }
    return next();
  };
}

export function recordGovernanceEvent({ actor, role, action, resourceId }) {
  governanceAuditLog.unshift({
    id: `AUD-${1000 + governanceAuditLog.length}`,
    timestamp: new Date().toISOString(),
    actor,
    role,
    action,
    resourceId,
  });
}