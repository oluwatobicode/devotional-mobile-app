import {
  focusManager,
  MutationCache,
  onlineManager,
  QueryCache,
  QueryClient,
} from "@tanstack/react-query";
import { addNetworkStateListener } from "expo-network";
import { AppState, Platform } from "react-native";

import { clearTokens } from "@/api/tokens";
import { apiErrorCode, apiMessage, apiStatus } from "@/lib/apiMessage";
import { useAppStatus } from "@/lib/app-status";
import { isServerBusy, retryDelay } from "@/lib/retry";
import { cancelAllNotifications } from "@/lib/notifications";
import { useAuth } from "@/stores/auth";

const SESSION_OVER = ["SESSION_EXPIRED", "UNAUTHORIZED", "ACCOUNT_NOT_FOUND"];

// sign out when the session is over
function endSessionOn401(error: unknown) {
  if (
    apiStatus(error) !== 401 ||
    !SESSION_OVER.includes(apiErrorCode(error) ?? "")
  )
    return;
  if (!useAuth.getState().user) return;
  void endLocalSession();
}

// sign out and keep the message when staff suspended the account
function endSessionOnSuspend(error: unknown) {
  if (apiErrorCode(error) !== "ACCOUNT_SUSPENDED") return;
  useAuth.getState().setSuspended(apiMessage(error));
  if (useAuth.getState().user) void endLocalSession();
}

// show the maintenance screen on a 503
function showMaintenance(error: unknown) {
  if (apiErrorCode(error) !== "MAINTENANCE") return;
  useAppStatus.setState({
    status: { kind: "maintenance", message: apiMessage(error) },
  });
}

// handle errors from any request
export function onApiError(error: unknown) {
  endSessionOn401(error);
  endSessionOnSuspend(error);
  showMaintenance(error);
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: onApiError }),
  mutationCache: new MutationCache({ onError: onApiError }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) => {
        if (isServerBusy(error)) return count < 3;
        const status = apiStatus(error);
        return (status === undefined || status >= 500) && count < 1;
      },
      retryDelay,
    },
    mutations: {
      retry: (count, error) => isServerBusy(error) && count < 2,
      retryDelay,
    },
  },
});

// drop every cached response
export function forgetSession() {
  queryClient.clear();
}

// sign out on this phone only
export async function endLocalSession() {
  await clearTokens();
  forgetSession();
  if (useAuth.getState().user) useAuth.getState().signOut();
  void cancelAllNotifications();
}

if (Platform.OS !== "web") {
  AppState.addEventListener("change", (state) =>
    focusManager.setFocused(state === "active"),
  );
  onlineManager.setEventListener((setOnline) => {
    const subscription = addNetworkStateListener(
      ({ isConnected, isInternetReachable }) =>
        setOnline(isConnected !== false && isInternetReachable !== false),
    );
    return () => subscription.remove();
  });
}
