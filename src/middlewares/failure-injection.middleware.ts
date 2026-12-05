import type {
  RequestHandler,
} from "express";

export const failureInjectionMiddleware:
  RequestHandler = async (
    _req,
    _res,
    next
  ) => {
    if (
      process.env.NODE_ENV === "production" ||
      process.env.ENABLE_FAILURE_INJECTION !== "true"
    ) {
      next();
      return;
    }

    const delayMs =
      Number(process.env.SIMULATED_DELAY_MS ?? 0);

    if (delayMs > 0) {
      await new Promise((resolve) =>
        setTimeout(resolve, delayMs)
      );
    }

    next();
  };
