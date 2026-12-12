import Constants from "expo-constants";
import { create } from "zustand";

/**
 * Should the app open normally, ask for an update (Figma 11.20) or say we're down for
 * maintenance (Figma 11.21)? The root layout calls `checkAppStatus()` once at start-up and
 * shows a full-screen blocker when the answer isn't "ok".
 *
 * There is no backend yet, so `fetchAppStatus` returns "all fine". See docs/backend.md,
 * "App status (force update / maintenance)", for the endpoint it will call.
 */

/** What `GET /app-status` returns. */
export type AppStatusResponse = {
  /** Oldest app version that may still run, e.g. "2.0.0". */
  minVersion: string;
  /** True while the API is down for maintenance. */
  maintenance: boolean;
  /** Shown on the maintenance screen, e.g. "Scheduled maintenance until 2:00 AM WAT." */
  message: string | null;
  /** App Store / Play Store page for "Update now". */
  storeUrl?: string;
  /** Public status page for "See status page". */
  statusUrl?: string;
};

export type AppStatus =
  | { kind: "ok" }
  | { kind: "update"; current: string; required: string; storeUrl?: string }
  | { kind: "maintenance"; message: string | null; statusUrl?: string };

/** The version in app.json ("version"), baked into the build. */
export const APP_VERSION = Constants.expoConfig?.version ?? "0.0.0";

/** Asks the server. A stub for now: always "fine". */
export async function fetchAppStatus(): Promise<AppStatusResponse> {
  // When the API exists, replace the line below with:
  //   const res = await fetch(`${API_URL}/app-status`);
  //   if (!res.ok) throw new Error(`app-status ${res.status}`);
  //   return (await res.json()) as AppStatusResponse;
  return { minVersion: "0.0.0", maintenance: false, message: null };
}

/** Turns the server's answer into what to show. Maintenance wins over an update. */
export function decideAppStatus(res: AppStatusResponse, current = APP_VERSION): AppStatus {
  if (res.maintenance) return { kind: "maintenance", message: res.message, statusUrl: res.statusUrl };
  if (compareVersions(current, res.minVersion) < 0) {
    return { kind: "update", current, required: res.minVersion, storeUrl: res.storeUrl };
  }
  return { kind: "ok" };
}

/** "1.4.2" vs "2.0.0" → negative if a is older, 0 if equal, positive if newer. */
export function compareVersions(a: string, b: string) {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

type AppStatusState = {
  status: AppStatus;
  /** True while a check is running (the "Check again" button shows a spinner). */
  checking: boolean;
};

/** Not persisted: we ask again on every launch. */
export const useAppStatus = create<AppStatusState>()(() => ({
  status: { kind: "ok" },
  checking: false,
}));

/**
 * Asks the server and updates `useAppStatus`. If the request fails (offline, server down)
 * we keep the app usable: never lock people out because of a network error.
 */
export async function checkAppStatus() {
  useAppStatus.setState({ checking: true });
  try {
    const res = await fetchAppStatus();
    useAppStatus.setState({ status: decideAppStatus(res), checking: false });
  } catch {
    useAppStatus.setState({ checking: false });
  }
}
