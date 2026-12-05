export class RetryableDependencyError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 503
  ) {
    super(message);
    this.name = "RetryableDependencyError";
  }
}

export class OperationDeadlineError extends Error {
  readonly statusCode = 504;

  constructor() {
    super("Product operation deadline exceeded");
    this.name = "OperationDeadlineError";
  }
}

export class CircuitOpenError extends Error {
  readonly statusCode = 503;

  constructor() {
    super("Product Service circuit is open");
    this.name = "CircuitOpenError";
  }
}
export class DependencyUnavailableError extends Error {
  readonly statusCode = 503;

  constructor(dependency: string) {
    super(`${dependency} is unavailable`);
  }
}

export class DependencyTimeoutError extends Error {
  readonly statusCode = 504;

  constructor(dependency: string) {
    super(`${dependency} request timed out`);
  }
}
