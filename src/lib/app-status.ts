import { Platform } from "react-native";
import { create } from "zustand";

import { APP_VERSION, api } from "@/api/axiosinstance";

export type AppStatusResponse = {
  minVersion: string;
  maintenance: boolean;
  message: string | null;
  storeUrl?: string;
  statusUrl?: string;
};

export type AppStatus =
  | { kind: "ok" }
  | { kind: "update"; current: string; required: string; storeUrl?: string }
  | { kind: "maintenance"; message: string | null; statusUrl?: string };

export { APP_VERSION };

// fetch app status from the server
export async function fetchAppStatus(): Promise<AppStatusResponse> {
  return api.get<AppStatusResponse>("/app-status", { platform: Platform.OS });
}

// decide between ok, update and maintenance
export function decideAppStatus(res: AppStatusResponse, current = APP_VERSION): AppStatus {
  if (res.maintenance) return { kind: "maintenance", message: res.message, statusUrl: res.statusUrl };
  if (compareVersions(current, res.minVersion) < 0) {
    return { kind: "update", current, required: res.minVersion, storeUrl: res.storeUrl };
  }
  return { kind: "ok" };
}

// compare two version strings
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
  checking: boolean;
};

// current app status
export const useAppStatus = create<AppStatusState>()(() => ({
  status: { kind: "ok" },
  checking: false,
}));

// check app status and update the store
export async function checkAppStatus() {
  useAppStatus.setState({ checking: true });
  try {
    const res = await fetchAppStatus();
    useAppStatus.setState({ status: decideAppStatus(res), checking: false });
  } catch {
    useAppStatus.setState({ checking: false });
  }
}
