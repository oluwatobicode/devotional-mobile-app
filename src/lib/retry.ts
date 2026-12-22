import { isAxiosError } from "axios";

import { isApiError } from "./apiMessage";

const MAX_WAIT_MS = 30_000;

// the server's retry-after header in ms, if it sent one
export function retryAfterMs(error: unknown, now = Date.now()): number | undefined {
  if (!isAxiosError(error)) return undefined;
  const raw = error.response?.headers?.["retry-after"];
  if (raw === undefined || raw === null || String(raw).trim() === "") return undefined;
  const seconds = Number(raw);
  if (Number.isFinite(seconds)) return Math.max(0, seconds) * 1000;
  const at = Date.parse(String(raw));
  return Number.isNaN(at) ? undefined : Math.max(0, at - now);
}

// true when the server was too busy and did nothing
export function isServerBusy(error: unknown) {
  return isApiError(error, "SERVER_BUSY");
}

// at least the server's retry-after, at least the backoff, plus up to 25% jitter
export function waitBeforeRetry(backoffMs: number, error: unknown, random = Math.random) {
  const ms = Math.max(retryAfterMs(error) ?? 0, backoffMs);
  return Math.round(ms + ms * 0.25 * random());
}

// react query retry delay: doubles from 1 s up to 30 s, never sooner than retry-after
export function retryDelay(failureCount: number, error: unknown) {
  return waitBeforeRetry(Math.min(1000 * 2 ** failureCount, MAX_WAIT_MS), error);
}
