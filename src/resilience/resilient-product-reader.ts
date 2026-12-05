import {
  CircuitBreaker,
} from "./circuit-breaker";

import {
  withRetry,
} from "./retry";

import {
  RetryableDependencyError,
  OperationDeadlineError,
} from "./errors";

import {
  DependencyUnavailableError,
  DependencyTimeoutError,
} from "../shared/errors/dependency.errors";

export interface ProductReader<T> {
  getById(
    productId: string,
    signal?: AbortSignal
  ): Promise<T | null>;
}

const isRetryable = (error: unknown): boolean =>
  error instanceof RetryableDependencyError ||
  error instanceof DependencyUnavailableError ||
  error instanceof DependencyTimeoutError ||
  error instanceof OperationDeadlineError;

const circuit = new CircuitBreaker({
  failureThreshold: Number(
    process.env.PRODUCT_CIRCUIT_FAILURE_THRESHOLD ?? 3
  ),
  cooldownMs: Number(
    process.env.PRODUCT_CIRCUIT_COOLDOWN_MS ?? 10000
  ),
  isFailure: isRetryable,
});

export class ResilientProductReader<T>
  implements ProductReader<T> {

  constructor(
    private readonly underlying: ProductReader<T>
  ) {}

  async getById(
    productId: string,
    callerSignal?: AbortSignal
  ): Promise<T | null> {
    return circuit.execute(() =>
      withRetry(
        (deadlineSignal) => {
          const signals = [deadlineSignal];

          if (callerSignal) {
            signals.push(callerSignal);
          }

          const combined =
            AbortSignal.any(signals);

          return this.underlying.getById(
            productId,
            combined
          );
        },
        {
          maxAttempts: Number(
            process.env.PRODUCT_MAX_ATTEMPTS ?? 3
          ),
          baseDelayMs: Number(
            process.env.PRODUCT_RETRY_BASE_DELAY_MS ?? 150
          ),
          maxDelayMs: Number(
            process.env.PRODUCT_RETRY_MAX_DELAY_MS ?? 600
          ),
          deadlineMs: Number(
            process.env.PRODUCT_OPERATION_DEADLINE_MS ?? 3500
          ),
          isRetryable,
        }
      )
    );
  }

  getCircuitState() {
    return circuit.getSnapshot();
  }
}