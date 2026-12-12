import { create } from "zustand";

/**
 * Sync status (Figma 11.15): the "Syncing..." pill and the "Synced 3 offline activities" toast.
 *
 * Nothing syncs yet: everything lives on the phone. When the API arrives, the sync code
 * (e.g. when `useIsOnline()` turns true again) calls:
 *
 *   useSync.getState().startSync();                // pill appears
 *   await uploadQueuedActivity();                    // your API calls
 *   useSync.getState().finishSync(3);               // pill goes, toast "Synced 3 offline activities"
 *   // or, if it failed:
 *   useSync.getState().failSync();                  // pill goes, no toast
 *
 * Not persisted on purpose: a sync in progress means nothing after the app restarts.
 */

export type Toast = {
  message: string;
  /** Optional button on the right, e.g. "View". */
  action?: { label: string; href: string };
};

type SyncState = {
  /** True while offline activity is being uploaded. Shows the "Syncing..." pill. */
  syncing: boolean;
  /** When the last sync finished (ms since 1970), for "Last synced 7:42 AM". Null = never. */
  lastSyncedAt: number | null;
  /** The toast on screen, or null. */
  toast: Toast | null;

  startSync: () => void;
  /** Sync worked. `count` = how many things were uploaded; 0 shows no toast. */
  finishSync: (count: number, action?: Toast["action"]) => void;
  /** Sync failed: hide the pill and keep `lastSyncedAt` as it was. */
  failSync: () => void;
  showToast: (toast: Toast) => void;
  hideToast: () => void;
};

const TOAST_MS = 4000;
let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useSync = create<SyncState>()((set, get) => ({
  syncing: false,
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
    // The toast hides itself after a few seconds. A new toast restarts the timer.
    clearTimeout(toastTimer);
    set({ toast });
    toastTimer = setTimeout(() => set({ toast: null }), TOAST_MS);
  },
  hideToast: () => {
    clearTimeout(toastTimer);
    set({ toast: null });
  },
}));
