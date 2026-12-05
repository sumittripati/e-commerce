import {
  CircuitOpenError,
} from "./errors";

export type CircuitState =
  | "CLOSED"
  | "OPEN"
  | "HALF_OPEN";

export interface CircuitBreakerOptions {
  failureThreshold: number;
  cooldownMs: number;
  isFailure: (error: unknown) => boolean;
}

export class CircuitBreaker {
  private state: CircuitState = "CLOSED";
  private failures = 0;
  private openedAt = 0;
  private probeInFlight = false;
  private generation = 0;

  constructor(
    private readonly options: CircuitBreakerOptions
  ) {
    if (
      !Number.isSafeInteger(options.failureThreshold) ||
      options.failureThreshold < 1 ||
      !Number.isFinite(options.cooldownMs) ||
      options.cooldownMs < 1
    ) {
      throw new Error("Invalid circuit configuration");
    }
  }

  getSnapshot() {
    return {
      state: this.state,
      failures: this.failures,
      probeInFlight: this.probeInFlight,
    };
  }

  async execute<T>(
    operation: () => Promise<T>
  ): Promise<T> {
    if (this.state === "OPEN") {
      const cooldownElapsed =
        Date.now() - this.openedAt >=
        this.options.cooldownMs;

      if (!cooldownElapsed) {
        throw new CircuitOpenError();
      }

      this.state = "HALF_OPEN";
    }

    if (this.state === "HALF_OPEN") {
      if (this.probeInFlight) {
        throw new CircuitOpenError();
      }

      this.probeInFlight = true;
    }

    const wasProbe =
      this.state === "HALF_OPEN";
    const generation = this.generation;

    try {
      const result = await operation();

      if (generation === this.generation) {
        this.failures = 0;
        this.state = "CLOSED";
      }

      return result;
    } catch (error) {
      if (generation !== this.generation) throw error;
      if (this.options.isFailure(error)) {
        if (wasProbe) {
          this.openCircuit();
        } else {
          this.failures++;

          if (
            this.failures >=
            this.options.failureThreshold
          ) {
            this.openCircuit();
          }
        }
      } else if (wasProbe) {
        // A reachable service returning a valid
        // business response is not an outage.
        this.failures = 0;
        this.state = "CLOSED";
      }

      throw error;
    } finally {
      if (wasProbe) {
        this.probeInFlight = false;
      }
    }
  }

  private openCircuit(): void {
    this.generation++;
    this.state = "OPEN";
    this.openedAt = Date.now();
    this.failures = 0;
  }
}
