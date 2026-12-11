/**
 * Abstraction over "what time is it?" so business rules that depend on the
 * current time (past events, cancellation window) can be tested deterministically.
 */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = {
  now: () => new Date(),
};
