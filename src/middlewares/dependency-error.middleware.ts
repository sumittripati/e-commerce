import type { ErrorRequestHandler } from "express";
import {
  CircuitOpenError,
  DependencyTimeoutError,
  DependencyUnavailableError,
  OperationDeadlineError,
} from "../resilience/errors";

export const dependencyErrorMiddleware: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  const timedOut = error instanceof DependencyTimeoutError || error instanceof OperationDeadlineError;
  const unavailable = error instanceof DependencyUnavailableError || error instanceof CircuitOpenError;
  if (!timedOut && !unavailable) return next(error);

  res.status(error.statusCode).json({
    error: {
      code: timedOut ? "DEPENDENCY_TIMEOUT" : "DEPENDENCY_UNAVAILABLE",
      message: error.message,
      dependency: "Product Service",
    },
  });
};
