import { create } from "zustand";

export type Toast = {
  message: string;
  action?: { label: string; href: string };
};

export type ServerStreak = {
  today: string;
  current: number;
  todayFull: boolean;
  graceDaysLeft: number;
};

type SyncState = {
  syncing: boolean;
  ready: boolean;
  serverStreak: ServerStreak | null;
  lastSyncedAt: number | null;
  toast: Toast | null;

  startSync: () => void;
  finishSync: (count: number, action?: Toast["action"]) => void;
  failSync: () => void;
  showToast: (toast: Toast) => void;
  hideToast: () => void;
};

const TOAST_MS = 4000;
let toastTimer: ReturnType<typeof setTimeout> | undefined;

// sync status and toasts
export const useSync = create<SyncState>()((set, get) => ({
  syncing: false,
  ready: false,
  serverStreak: null,
  lastSyncedAt: null,
  toast: null,

  startSync: () => set({ syncing: true }),
  finishSync: (count, action) => {
    set({ syncing: false, lastSyncedAt: Date.now() });
    if (count > 0) {
      get().showToast({
        message: `Synced ${count} offline ${count === 1 ? "activity" : "activities"}`,
        action,
      });
    }
  },
  failSync: () => set({ syncing: false }),
  showToast: (toast) => {
    clearTimeout(toastTimer);
    set({ toast });
    toastTimer = setTimeout(() => set({ toast: null }), TOAST_MS);
  },
  hideToast: () => {
    clearTimeout(toastTimer);
    set({ toast: null });
  },
}));
