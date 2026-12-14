import { NextFunction, Request, Response } from "express";
import { verifyToken } from "../utils/token";
import { MESSAGES } from "../constants/message";

// Add userId to Express's own Request type (set by requireAuth below)
declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: MESSAGES.AUTH.NO_TOKEN });
  }
  const token = header.slice(7);
  try {
    const payload = verifyToken(token);
    req.userId = payload.userId;
    next();
  } catch (err) {
    return res.status(401).json({ message: MESSAGES.AUTH.INVALID_TOKEN });
  }
}
