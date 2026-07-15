import type { Request, Response, NextFunction } from "express";
import { verifyToken, AuthPayload } from "../utils/jwt.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "未登录或登录已过期" });
  }
  const token = header.slice("Bearer ".length);
  try {
    req.user = verifyToken(token);
    next();
  } catch {
    return res.status(401).json({ error: "登录已过期，请重新登录" });
  }
}

// 角色权限：admin > manager > staff > viewer
const ROLE_LEVEL: Record<string, number> = {
  viewer: 0,
  staff: 1,
  manager: 2,
  admin: 3,
};

export function requireRole(minRole: keyof typeof ROLE_LEVEL) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: "未登录" });
    if (ROLE_LEVEL[req.user.role] < ROLE_LEVEL[minRole]) {
      return res.status(403).json({ error: "权限不足" });
    }
    next();
  };
}
