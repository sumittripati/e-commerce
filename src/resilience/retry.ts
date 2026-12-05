import {
  OperationDeadlineError,
} from "./errors";

export interface RetryOptions {
  maxAttempts: number;
  baseDelayMs: number;
  maxDelayMs: number;
  deadlineMs: number;
  isRetryable: (error: unknown) => boolean;
}

export function fullJitterDelay(
  retryNumber: number,
  baseDelayMs: number,
  maxDelayMs: number
): number {
  const cap = Math.min(
    maxDelayMs,
    baseDelayMs * 2 ** (retryNumber - 1)
  );

  return Math.floor(Math.random() * cap);
}

function sleep(
  ms: number,
  signal: AbortSignal
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new OperationDeadlineError());
      return;
    }

    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    function onAbort(): void {
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      reject(new OperationDeadlineError());
    }

    signal.addEventListener("abort", onAbort, {
      once: true,
    });
  });
}

export async function withRetry<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  options: RetryOptions
): Promise<T> {
  if (
    !Number.isInteger(options.maxAttempts) ||
    options.maxAttempts < 1 ||
    options.deadlineMs <= 0 ||
    options.baseDelayMs < 0 ||
    options.maxDelayMs < options.baseDelayMs
  ) {
    throw new Error("Invalid retry configuration");
  }

  const controller = new AbortController();

  const deadlineTimer = setTimeout(
    () => controller.abort(),
    options.deadlineMs
  );

  try {
    for (
      let attempt = 1;
      attempt <= options.maxAttempts;
      attempt++
    ) {
      if (controller.signal.aborted) {
        throw new OperationDeadlineError();
      }

      try {
        const result = await operation(
          controller.signal
        );

        if (controller.signal.aborted) {
          throw new OperationDeadlineError();
        }

        return result;
      } catch (error) {
        if (controller.signal.aborted) {
          throw new OperationDeadlineError();
        }

        const shouldRetry =
          options.isRetryable(error) &&
          attempt < options.maxAttempts;

        if (!shouldRetry) {
          throw error;
        }

        const delay = fullJitterDelay(
          attempt,
          options.baseDelayMs,
          options.maxDelayMs
        );

        await sleep(delay, controller.signal);
      }
    }

    throw new Error("Unreachable retry state");
  } finally {
    clearTimeout(deadlineTimer);
  }
}