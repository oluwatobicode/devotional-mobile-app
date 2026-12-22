import type { AxiosResponse } from "axios";
import { addNetworkStateListener } from "expo-network";
import { AppState } from "react-native";

import { api, axiosInstance } from "@/api/axiosinstance";
import { loadMissingPlans } from "@/api/catalog";
import { sendPendingCover } from "@/api/circles";
import { onApiError, queryClient } from "@/api/queryClient";
import { getTokens } from "@/api/tokens";
import { apiErrorCode, apiStatus, isApiError } from "@/lib/apiMessage";
import { useAppStatus } from "@/lib/app-status";
import { retryAfterMs, waitBeforeRetry } from "@/lib/retry";
import { applyPulled, dropUnseen, localHistory, resolveChange, restamp, undoRefused } from "@/lib/sync-data";
import { useAuth } from "@/stores/auth";
import { type Change, type OutboxEntry, resetOutbox, useOutbox } from "@/stores/outbox";
import { clearLocalData } from "@/stores/settings";
import { type ServerStreak, useSync } from "@/stores/sync";
import type { ApiEnvelope } from "@/types/api";

type Rejection = { index: number; type: string | null; id: string | null; reason: string; message: string };
type PushResult = { applied: number; rejected: Rejection[]; rev: string; streak: ServerStreak };
type PullResult = { changes: Change[]; rev: string; hasMore: boolean; resync?: boolean };

const MAX_BATCH = 500;
const DEBOUNCE_MS = 3000;
const KEY_RETRY_MS = 5 * 60_000;
const MAX_BACKOFF_MS = 5 * 60_000;
const OFFLINE_ACTIVITY_MS = 60_000;
const ACTIVITY_TYPES = new Set(["dayTrack", "prayerSession", "chapterRead"]);
const RETRY_REASONS = new Set(["CLOCK_AHEAD", "KEY_UNAVAILABLE"]);
const SHOWN_REASONS = new Set(["DATE_IN_FUTURE", "CLOCK_AHEAD", "SYNC_LIMIT_REACHED"]);

let clockOffset = 0;
let backoffMs = 2000;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let debounceTimer: ReturnType<typeof setTimeout> | undefined;
let running: Promise<void> | null = null;
let again = false;

// server time, worked out from the date header
const serverNow = () => Date.now() + clockOffset;

// remember how far the phone's clock is from the server's
function noteClock(res: AxiosResponse) {
  const date = Date.parse(String(res.headers.date ?? ""));
  if (!Number.isNaN(date)) clockOffset = date - Date.now();
}

// send a batch of changes
async function post(changes: Change[], initial: boolean): Promise<PushResult> {
  const res = await axiosInstance.post<ApiEnvelope<PushResult>>(
    "/sync/push",
    { changes },
    initial ? { headers: { "X-Sync-Import": "initial" } } : undefined,
  );
  noteClock(res);
  return res.data.data;
}

// true when sync may talk to the server
async function canSync() {
  return !!useAuth.getState().user && useAppStatus.getState().status.kind === "ok" && !!(await getTokens());
}

// show a refused change's message, once per kind
function tellUser(reason: string, message: string, told: Set<string>) {
  if (!SHOWN_REASONS.has(reason) || told.has(reason)) return;
  told.add(reason);
  useSync.getState().showToast({ message });
}

// the message for a refused change, kinder for the prayer point limit
function messageFor(change: Change, r: Rejection) {
  if (r.reason !== "SYNC_LIMIT_REACHED" || change.type !== "prayerPoint") return r.message;
  return "You’ve saved as many prayer points as Lamba can keep. Delete some old ones to save new ones.";
}

// handle a refused change: true to keep it for a later push
function onRejected(change: Change, r: Rejection, told: Set<string>): boolean {
  tellUser(r.reason, messageFor(change, r), told);
  if (RETRY_REASONS.has(r.reason)) return true;
  if (r.reason === "DATE_TOO_OLD" || r.reason === "GRACE_DAY_LIMIT") undoRefused(change);
  if (r.reason === "VALIDATION_FAILED" || r.reason.startsWith("UNKNOWN_")) {
    console.warn(`Sync refused a ${change.type}: ${r.reason} ${r.message}`);
  }
  return false;
}

// update the outbox after a push answered
function afterPush(batch: OutboxEntry[], result: PushResult, told: Set<string>) {
  const rejected = new Map(result.rejected.map((r) => [r.index, r]));
  const done = new Set<string>();
  const later = new Map<string, OutboxEntry>();
  let activities = 0;

  batch.forEach((entry, i) => {
    const r = rejected.get(i);
    if (!r || !onRejected(entry.change, r, told)) {
      done.add(`${entry.key}@${entry.version}`);
      if (!r && ACTIVITY_TYPES.has(entry.change.type) && Date.now() - entry.queuedAt > OFFLINE_ACTIVITY_MS) activities++;
      return;
    }
    later.set(
      `${entry.key}@${entry.version}`,
      r.reason === "CLOCK_AHEAD"
        ? { ...entry, change: restamp(resolveChange(entry.change), serverNow()) }
        : { ...entry, waitUntil: Date.now() + KEY_RETRY_MS },
    );
  });

  useOutbox.setState((s) => ({
    entries: s.entries
      .filter((e) => !done.has(`${e.key}@${e.version}`))
      .map((e) => later.get(`${e.key}@${e.version}`) ?? e),
  }));
  useSync.setState({ serverStreak: result.streak });
  return activities;
}

// push every ready change in the outbox
async function pushOutbox() {
  const told = new Set<string>();
  let size = MAX_BATCH;
  let activities = 0;
  for (let round = 0; round < 20; round++) {
    const now = Date.now();
    const batch = useOutbox.getState().entries.filter((e) => !e.waitUntil || e.waitUntil <= now).slice(0, size);
    if (batch.length === 0) break;
    let result: PushResult;
    try {
      result = await post(batch.map((e) => resolveChange(e.change)), false);
    } catch (error) {
      if (apiStatus(error) === 413 && size > 1) {
        size = Math.ceil(size / 2);
        continue;
      }
      throw error;
    }
    activities += afterPush(batch, result, told);
  }
  if (activities > 0) useSync.getState().finishSync(activities);
}

// handle refusals in the first upload, keeping retryable ones in the outbox
function afterImport(batch: Change[], result: PushResult, told: Set<string>) {
  for (const r of result.rejected) {
    const change = batch[r.index];
    if (change && onRejected(change, r, told)) {
      useOutbox.getState().queue(r.reason === "CLOCK_AHEAD" ? restamp(change, serverNow()) : change);
    }
  }
  useSync.setState({ serverStreak: result.streak });
}

// upload the phone's history once, the first time this account syncs here
async function importLocalHistory() {
  const { changes, hasHistory } = localHistory();
  if (!hasHistory) {
    useOutbox.setState({ migrated: true });
    return;
  }
  const told = new Set<string>();
  let initial = true;
  for (let i = 0; i < changes.length; i += MAX_BATCH) {
    const batch = changes.slice(i, i + MAX_BATCH);
    let result: PushResult;
    try {
      result = await post(batch, initial);
    } catch (error) {
      if (!initial || !isApiError(error, "IMPORT_ALREADY_DONE", "IMPORT_WINDOW_CLOSED")) throw error;
      useOutbox.setState({ migrated: true });
      initial = false;
      result = await post(batch, false);
    }
    afterImport(batch, result, told);
  }
  useOutbox.setState({ migrated: true, cursor: "0" });
}

// pull every change since the cursor, starting over when the server asks
async function pull() {
  let since = useOutbox.getState().cursor;
  let fromZero = since === "0";
  let firstPage = true;
  let resync = false;
  const seen = new Set<string>();

  for (let page = 0; page < 1000; page++) {
    const params: Record<string, string> = { since };
    if (fromZero && !firstPage) params.full = "1";
    const res = await axiosInstance.get<ApiEnvelope<PullResult>>("/sync/pull", { params });
    noteClock(res);
    const data = res.data.data;

    if (data.resync) {
      since = "0";
      fromZero = true;
      firstPage = true;
      resync = true;
      seen.clear();
      continue;
    }

    applyPulled(data.changes, resync ? seen : undefined);
    since = data.rev;
    firstPage = false;
    if (!resync) useOutbox.setState({ cursor: since });
    if (!data.hasMore) break;
  }

  if (resync) {
    dropUnseen(seen);
    useOutbox.setState({ cursor: since });
  }
}

// tell the server about a new time zone
async function updateTimezone() {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (useOutbox.getState().timezone === timezone) return;
  try {
    await api.patch("/me", { timezone });
    useOutbox.setState({ timezone });
  } catch {}
}

// tie this phone's data to the signed-in account
function claimData(userId: string) {
  const { owner } = useOutbox.getState();
  if (owner === userId) return;
  if (owner !== null) {
    clearLocalData();
    resetOutbox();
    useOutbox.setState({ migrated: true });
  }
  useOutbox.setState({ owner: userId });
}

// wait, then try again
function retryLater(ms: number) {
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => void sync(), ms);
}

// decide what to do after a failed sync
function onFailure(error: unknown) {
  onApiError(error);
  useSync.getState().failSync();
  const status = apiStatus(error);
  const code = apiErrorCode(error);
  if (status === 401 || code === "MAINTENANCE") return;
  if (status === 429) {
    retryLater(retryAfterMs(error) ?? 30_000);
    return;
  }
  if (status === undefined || status >= 500) {
    retryLater(waitBeforeRetry(backoffMs, error));
    backoffMs = Math.min(backoffMs * 2, MAX_BACKOFF_MS);
    return;
  }
  console.warn("Sync failed", status, code);
}

// come back when the next waiting change is due
function wakeForWaiting() {
  const now = Date.now();
  const due = useOutbox
    .getState()
    .entries.map((e) => e.waitUntil ?? 0)
    .filter((t) => t > now);
  if (due.length > 0) retryLater(Math.min(...due) - now + 200);
}

// follow-ups once this phone's changes are on the server
async function afterSync() {
  await sendPendingCover();
  void loadMissingPlans();
  void queryClient.invalidateQueries({ queryKey: ["circles"] });
}

// one sync: claim, upload, push, pull
async function runOnce() {
  try {
    if (!(await canSync())) return;
    const user = useAuth.getState().user!;
    claimData(user.id);
    const backlog = useOutbox
      .getState()
      .entries.some((e) => ACTIVITY_TYPES.has(e.change.type) && Date.now() - e.queuedAt > OFFLINE_ACTIVITY_MS);
    if (backlog) useSync.getState().startSync();
    if (!useOutbox.getState().migrated) await importLocalHistory();
    await updateTimezone();
    await pushOutbox();
    await pull();
    backoffMs = 2000;
    useSync.setState({ syncing: false, lastSyncedAt: Date.now() });
    wakeForWaiting();
    void afterSync();
  } catch (error) {
    onFailure(error);
  } finally {
    useSync.setState({ ready: true });
  }
}

// push then pull, one at a time
export function sync(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    try {
      do {
        again = false;
        await runOnce();
      } while (again);
    } finally {
      running = null;
    }
  })();
  return running;
}

// sync a few seconds after the last local change
function syncSoon() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => void sync(), DEBOUNCE_MS);
}

// try one last push before signing out
export async function pushBeforeSignOut() {
  const attempt = (async () => {
    if (await canSync()) await pushOutbox();
  })().catch(() => {});
  await Promise.race([attempt, new Promise((resolve) => setTimeout(resolve, 5000))]);
}

// forget sync state after the account is deleted
export function forgetSyncData() {
  resetOutbox();
  useSync.setState({ serverStreak: null });
}

let started = false;

// start syncing on launch, sign-in, foreground, reconnect and local changes
export function startSync() {
  if (started) return;
  started = true;

  let newest = Math.max(0, ...useOutbox.getState().entries.map((e) => e.version));
  useOutbox.subscribe((s) => {
    const top = Math.max(0, ...s.entries.map((e) => e.version));
    if (top > newest) syncSoon();
    newest = top;
  });

  let signedIn = !!useAuth.getState().user;
  useAuth.subscribe((s) => {
    const now = !!s.user;
    if (now && !signedIn) void sync();
    if (!now) useSync.setState({ serverStreak: null });
    signedIn = now;
  });

  AppState.addEventListener("change", (state) => state === "active" && void sync());
  let online = true;
  addNetworkStateListener(({ isConnected, isInternetReachable }) => {
    const now = isConnected !== false && isInternetReachable !== false;
    if (now && !online) void sync();
    online = now;
  });

  void sync();
}
