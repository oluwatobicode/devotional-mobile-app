import type { TrackId } from "@/data/types";
import { addDays, dayKey } from "./dates";

export type DoneByDay = Record<string, TrackId[]>;

export const GRACE_DAYS_PER_MONTH = 2;

export type Progress = {
  done: DoneByDay;
  plan: TrackId[];
  graceUsed: string[];
};

// true when every track was done that day
export function isDayComplete(done: DoneByDay, plan: TrackId[], date: Date) {
  const list = done[dayKey(date)] ?? [];
  return plan.length > 0 && plan.every((id) => list.includes(id));
}

// day complete or covered by a grace day
export function keepsStreak({ done, plan, graceUsed }: Progress, date: Date) {
  return isDayComplete(done, plan, date) || graceUsed.includes(dayKey(date));
}

// days in a row that keep the streak
export function streakLength(progress: Progress, today: Date) {
  let day = keepsStreak(progress, today) ? today : addDays(today, -1);
  let count = 0;
  while (keepsStreak(progress, day)) {
    count++;
    day = addDays(day, -1);
  }
  return count;
}

// grace days left this month
export function graceDaysLeft(graceUsed: string[], today: Date) {
  const month = dayKey(today).slice(0, 7);
  const usedThisMonth = graceUsed.filter((key) => key.startsWith(month)).length;
  return Math.max(0, GRACE_DAYS_PER_MONTH - usedThisMonth);
}

// yesterday missed after a streak day
export function missedYesterday(progress: Progress, today: Date) {
  return !keepsStreak(progress, addDays(today, -1)) && keepsStreak(progress, addDays(today, -2));
}
