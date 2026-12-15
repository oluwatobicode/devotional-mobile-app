import { isAxiosError } from "axios";

import type { ApiErrorBody } from "@/types/api";

// error body from the api
function body(error: unknown): ApiErrorBody | undefined {
  return isAxiosError<ApiErrorBody>(error) ? error.response?.data : undefined;
}

// http status of a failed request
export function apiStatus(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined;
}

// api error code, e.g. "WRONG_PASSWORD"
export function apiErrorCode(error: unknown): string | undefined {
  return body(error)?.error?.code;
}

// true if the error has one of these codes
export function isApiError(error: unknown, ...codes: string[]): boolean {
  const code = apiErrorCode(error);
  return code !== undefined && codes.includes(code);
}

// message safe to show the user
export function apiMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (isAxiosError(error) && !error.response) {
    return "We can't reach Lamba right now. Check your connection and try again.";
  }
  if (body(error)?.error?.message) return body(error)!.error.message;
  return !isAxiosError(error) && error instanceof Error && error.message
    ? error.message
    : fallback;
}
