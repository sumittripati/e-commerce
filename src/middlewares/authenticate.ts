import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  verifyAccessToken,
  type AuthUser,
} from "../config/jwt";

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser;
    }
  }
}

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authorization = req.headers.authorization;

  if (!authorization) {
    res.status(401).json({
      message: "Authentication required",
    });
    return;
  }

  const match = /^Bearer ([^\s]+)$/.exec(
    authorization
  );

  if (!match) {
    res.status(401).json({
      message: "Invalid authorization header",
    });
    return;
  }

  try {
    req.authUser = await verifyAccessToken(
      match[1]
    );

    next();
  } catch {
    res.status(401).json({
      message: "Invalid or expired token",
    });
  }
}