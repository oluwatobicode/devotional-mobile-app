import type { TrackId } from "@/data/types";
import { BOOKS } from "@/data/bible-books";
import { booksIn, booksInTestament, countChapters, countRead, type ReadByBook } from "@/lib/bible";
import { addDays, dayKey, weekOf } from "@/lib/dates";
import { type DoneByDay, isDayComplete, keepsStreak, streakLength } from "@/lib/progress";
import type { PrayerSession } from "@/stores/prayer";

export type Stats = {
  streak: number;
  bestStreak: number;
  chaptersRead: number;
  prayerMinutes: number;
  sermonsWatched: number;
};

type Progress = { done: DoneByDay; plan: TrackId[]; graceUsed: string[] };

// works out the you screen stats
export function getStats(
  progress: Progress,
  read: ReadByBook,
  sessions: PrayerSession[],
  today = new Date(),
): Stats {
  return {
    streak: streakLength(progress, today),
    bestStreak: bestStreak(progress, today),
    chaptersRead: countRead(read),
    prayerMinutes: sessions.reduce((sum, s) => sum + s.minutes, 0),
    sermonsWatched: Object.values(progress.done).filter((list) => list.includes("sermons")).length,
  };
}

// longest streak so far
export function bestStreak(progress: Progress, today: Date) {
  const keys = [...Object.keys(progress.done), ...progress.graceUsed].sort();
  if (keys.length === 0) return 0;

  let best = 0;
  let run = 0;
  for (let day = fromKey(keys[0]); dayKey(day) <= dayKey(today); day = addDays(day, 1)) {
    run = keepsStreak(progress, day) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

// date key to local date
function fromKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

// minutes as short m or h
export function shortHours(minutes: number) {
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h`;
}

export type DayStatus = "done" | "grace" | "today" | "none";

// streak status for one day
export function dayStatus(progress: Progress, date: Date, today: Date): DayStatus {
  if (isDayComplete(progress.done, progress.plan, date)) return "done";
  if (progress.graceUsed.includes(dayKey(date))) return "grace";
  if (dayKey(date) === dayKey(today)) return "today";
  return "none";
}

// weeks of a month for the calendar
export function monthWeeks(year: number, month: number) {
  const weeks: (Date | null)[][] = [];
  let monday = weekOf(new Date(year, month, 1))[0];
  while (true) {
    const week = weekOf(monday).map((d) => (d.getMonth() === month ? d : null));
    if (week.every((d) => d === null)) break;
    weeks.push(week);
    monday = addDays(monday, 7);
  }
  return weeks;
}

export type HeatLevel = 0 | 1 | 2 | 3;

// activity level for one day
export function heatLevel(progress: Progress, date: Date): HeatLevel {
  if (isDayComplete(progress.done, progress.plan, date)) return 3;
  const count = (progress.done[dayKey(date)] ?? []).length;
  return count >= 2 ? 2 : count === 1 ? 1 : 0;
}

// days done this week for one track
export function daysThisWeek(done: DoneByDay, track: TrackId, today: Date) {
  return weekOf(today).filter((d) => d <= today && (done[dayKey(d)] ?? []).includes(track)).length;
}

export type BadgeIcon = "book" | "fire" | "timer" | "notebook" | "hand" | "crown" | "medal" | "trophy";
export type BadgeTone = "blue" | "orange" | "purple" | "green";

export type Badge = {
  id: string;
  title: string;
  subtitle: string;
  icon: BadgeIcon;
  tone: BadgeTone;
  earned: boolean;
  hint: string;
  progress?: number;
};

const NT_CHAPTERS = countChapters(booksInTestament("new"));
const GOSPELS = booksIn("gospels");
const ALL_CHAPTERS = countChapters(BOOKS);

// badge with progress towards a goal
function goal(id: string, title: string, subtitle: string, icon: BadgeIcon, tone: BadgeTone, have: number, need: number, unit: (left: number) => string): Badge {
  const earned = have >= need;
  return { id, title, subtitle, icon, tone, earned, hint: earned ? subtitle : unit(need - have), progress: Math.min(1, have / need) };
}

// badge we can't track yet
function lockedForNow(id: string, title: string, subtitle: string, icon: BadgeIcon, tone: BadgeTone): Badge {
  return { id, title, subtitle, icon, tone, earned: false, hint: subtitle };
}

// all badges with their progress
export function getBadges(stats: Stats, read: ReadByBook): Badge[] {
  // days to go label
  const days = (n: number) => `${n} ${n === 1 ? "day" : "days"} to go`;
  // hours to go label
  const hours = (m: number) => `${Math.ceil(m / 60)} h to go`;
  // chapters to go label
  const chapters = (n: number) => `${n} chapters to go`;
  const best = stats.bestStreak;
  const prayer = stats.prayerMinutes;

  return [
    goal("first-chapter", "First chapter", "Read 1 chapter", "book", "blue", stats.chaptersRead, 1, () => "Read 1 chapter"),
    goal("streak-7", "7-day streak", "7 days in a row", "fire", "orange", best, 7, days),
    goal("prayer-10h", "10 hours", "Prayer warrior", "timer", "orange", prayer, 600, hours),
    lockedForNow("note-taker", "Note taker", "5 sermon notes", "notebook", "purple"),
    lockedForNow("stood-in-gap", "Stood in the gap", "Pray for a friend", "hand", "green"),
    goal("gospels", "Gospels done", "Matthew to John", "crown", "blue", countRead(read, GOSPELS), countChapters(GOSPELS), chapters),
    goal("streak-30", "30-day streak", "30 days in a row", "fire", "orange", best, 30, days),
    goal("new-testament", "New Testament", "All 260 chapters", "book", "blue", countRead(read, booksInTestament("new")), NT_CHAPTERS, () => `${countRead(read, booksInTestament("new"))} of ${NT_CHAPTERS}`),
    lockedForNow("21-days", "21 Days finisher", "21 Days of Prayer", "medal", "purple"),
    lockedForNow("circle-builder", "Circle builder", "Invite 5 people", "hand", "green"),
    goal("streak-100", "100-day streak", "100 days in a row", "trophy", "orange", best, 100, days),
    goal("prayer-100h", "100 hours", "Prayer", "timer", "orange", prayer, 6000, hours),
    goal("bible", "Whole Bible", "Read it all", "crown", "green", stats.chaptersRead, ALL_CHAPTERS, () => `${stats.chaptersRead} of ${ALL_CHAPTERS}`),
  ];
}

// locked badge closest to unlocking
export function nextBadge(badges: Badge[]) {
  return badges
    .filter((b) => !b.earned && b.progress !== undefined)
    .sort((a, b) => (b.progress ?? 0) - (a.progress ?? 0))[0];
}
