import type { TrackId } from "@/data/types";
import { addDays, dayKey } from "./dates";

export type DoneByDay = Record<string, TrackId[]>;

/** Grace days each month: a missed day that does not break your streak. */
export const GRACE_DAYS_PER_MONTH = 2;

type Progress = {
  done: DoneByDay;
  plan: TrackId[];
  /** Days a grace day was used for (day keys). */
  graceUsed: string[];
};

/** A day counts when every track in the plan was done. */
export function isDayComplete(done: DoneByDay, plan: TrackId[], date: Date) {
  const list = done[dayKey(date)] ?? [];
  return plan.length > 0 && plan.every((id) => list.includes(id));
}

/** Complete, or covered by a grace day: either way it keeps the streak going. */
export function keepsStreak({ done, plan, graceUsed }: Progress, date: Date) {
  return isDayComplete(done, plan, date) || graceUsed.includes(dayKey(date));
}

/**
 * Days in a row that keep the streak. If today is not finished yet the streak is still
 * alive, so we start counting from yesterday.
 */
export function streakLength(progress: Progress, today: Date) {
  let day = keepsStreak(progress, today) ? today : addDays(today, -1);
  let count = 0;
  while (keepsStreak(progress, day)) {
    count++;
    day = addDays(day, -1);
  }
  return count;
}

/** Grace days still available in the month of `today`. */
export function graceDaysLeft(graceUsed: string[], today: Date) {
  const month = dayKey(today).slice(0, 7); // "2026-12"
  const usedThisMonth = graceUsed.filter((key) => key.startsWith(month)).length;
  return Math.max(0, GRACE_DAYS_PER_MONTH - usedThisMonth);
}

/** Yesterday was missed, but the day before kept a streak going: worth saving. */
export function missedYesterday(progress: Progress, today: Date) {
  return !keepsStreak(progress, addDays(today, -1)) && keepsStreak(progress, addDays(today, -2));
}
