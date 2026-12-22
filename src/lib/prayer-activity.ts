import { Platform } from "react-native";

import { formatMinutes } from "@/lib/duration";
import { getWidgets, widgetLamb } from "@/lib/widgets";
import type { LiveActivityHandle, PrayerActivityProps } from "@/widgets/types";

export type PrayerTimer = { endsAt: number | null; leftMs: number; totalMs: number };

const OPEN_URL = "lambapp:///prayer/session";
const DONE_SHOWS_FOR = 2 * 60_000;

let current: LiveActivityHandle<PrayerActivityProps> | null = null;
let busy: Promise<void> = Promise.resolve();

// the live activity factory, only on ios builds that have widgets
function factory() {
  return Platform.OS === "ios" ? (getWidgets()?.PrayerActivity ?? null) : null;
}

// run one live activity change at a time
function queue(job: () => Promise<void>) {
  busy = busy.then(job).catch((e) => console.warn("Prayer live activity failed", e));
  return busy;
}

// props for the timer as it is now
async function propsFor(timer: PrayerTimer, state: PrayerActivityProps["state"]): Promise<PrayerActivityProps> {
  return {
    state,
    endsAt: timer.endsAt ?? Date.now() + timer.leftMs,
    totalMs: timer.totalMs,
    leftMs: timer.leftMs,
    label: `${formatMinutes(Math.round(timer.totalMs / 60_000))} with God`,
    lamb: await widgetLamb("verse"),
  };
}

// show or update the prayer timer on the lock screen and dynamic island
export function showPrayerActivity(timer: PrayerTimer) {
  const live = factory();
  if (!live) return;
  return queue(async () => {
    const running = timer.endsAt !== null;
    const props = await propsFor(timer, running ? "running" : "paused");
    const stale = running ? new Date(props.endsAt) : undefined;
    if (current) await current.update(props, stale);
    else current = live.start(props, OPEN_URL, stale);
  });
}

// end the prayer timer, showing amen for a moment
export function finishPrayerActivity(timer: PrayerTimer) {
  if (!factory()) return;
  return queue(async () => {
    const activity = current;
    current = null;
    if (activity) await activity.end({ after: new Date(Date.now() + DONE_SHOWS_FOR) }, await propsFor(timer, "done"));
  });
}

// take the prayer timer away without finishing
export function stopPrayerActivity() {
  if (!factory()) return;
  return queue(async () => {
    const activity = current;
    current = null;
    if (activity) await activity.end("immediate");
  });
}

// remove prayer timers left over from a session that never ended
export function clearOldPrayerActivities() {
  const live = factory();
  if (!live || current) return;
  return queue(async () => {
    await Promise.all(live.getInstances().map((a) => a.end("immediate")));
  });
}
