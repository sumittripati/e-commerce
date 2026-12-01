import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  checkFixedWindowLimit,
} from "../services/rate-limit.service";

export async function rateLimitMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (process.env.RATE_LIMIT_ENABLED === "false") {
    next();
    return;
  }

  try {
    const clientId = req.ip ?? "unknown";

    const maxRequests = Number(
      process.env.RATE_LIMIT_MAX ?? 5
    );

    const windowSeconds = Number(
      process.env.RATE_LIMIT_WINDOW_SECONDS ?? 10
    );

    const result = await checkFixedWindowLimit(
      clientId,
      maxRequests,
      windowSeconds
    );

    res.setHeader(
      "X-RateLimit-Remaining",
      String(result.remaining)
    );

    if (!result.allowed) {
      res.setHeader(
        "Retry-After",
        String(result.retryAfterSeconds)
      );

      res.status(429).json({
        message:
          "Too many requests. Please try again later.",
        retryAfterSeconds:
          result.retryAfterSeconds,
      });

      return;
    }

    next();
  } catch (error) {
    next(error);
  }
}