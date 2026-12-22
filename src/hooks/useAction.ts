import { useMutation } from "@tanstack/react-query";
import { isAxiosError } from "axios";

import { isApiError } from "@/lib/apiMessage";
import { isServerBusy, retryDelay } from "@/lib/retry";
import { newId } from "@/stores/prayer";

type Callbacks<R> = { onSuccess?: (result: R) => void; onError?: (error: unknown) => void };

// true when the same request can be sent again with the same key
function retryable(count: number, error: unknown) {
  if (isApiError(error, "REQUEST_IN_PROGRESS") || isServerBusy(error)) return count < 3;
  return isAxiosError(error) && !error.response && count < 1;
}

// a mutation with one idempotency key per tap, reused on every retry
export function useAction<I, R>(
  fn: (input: I, key: string) => Promise<R>,
  options: { onSuccess?: (result: R) => void; onError?: (error: unknown, input: I) => void } = {},
) {
  const mutation = useMutation({
    mutationFn: ({ input, key }: { input: I; key: string }) => fn(input, key),
    retry: retryable,
    retryDelay: (count, error) => (isServerBusy(error) ? retryDelay(count, error) : 1500),
    onSuccess: (result) => options.onSuccess?.(result),
    onError: (error, { input }) => options.onError?.(error, input),
  });
  return {
    isPending: mutation.isPending,
    error: mutation.error,
    reset: mutation.reset,
    mutate: (input: I, callbacks: Callbacks<R> = {}) =>
      mutation.mutate({ input, key: newId() }, { onSuccess: callbacks.onSuccess, onError: callbacks.onError }),
  };
}
