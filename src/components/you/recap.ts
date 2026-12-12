import { BOOKS, type Book } from "@/data/bible-books";
import type { TrackId } from "@/data/types";
import { countRead, type ReadByBook } from "@/lib/bible";
import type { Circle } from "@/lib/circles";
import { addDays, dayKey } from "@/lib/dates";
import { type DoneByDay, keepsStreak } from "@/lib/progress";
import type { RecentChapter } from "@/stores/bible";
import type { PrayerPoint, PrayerSession } from "@/stores/prayer";
import { hasNote, type SermonNote } from "@/stores/sermons";

// Numbers for the Monthly recap (Figma 8.5) and Year in review (8.14–8.17).
// Everything is worked out from what the stores already save.

type Progress = { done: DoneByDay; plan: TrackId[]; graceUsed: string[] };

/** A stretch of days, both ends included. The end is today, so the numbers are "so far". */
export type Period = { start: Date; end: Date };

export const monthSoFar = (today: Date): Period => ({
  start: new Date(today.getFullYear(), today.getMonth(), 1),
  end: today,
});

export const yearSoFar = (today: Date): Period => ({
  start: new Date(today.getFullYear(), 0, 1),
  end: today,
});

/** Every day in the period. */
export function daysIn({ start, end }: Period) {
  const days: Date[] = [];
  for (let day = start; dayKey(day) <= dayKey(end); day = addDays(day, 1)) days.push(day);
  return days;
}

/** Is this ISO date inside the period? */
export function within(iso: string | undefined, { start, end }: Period) {
  if (!iso) return false;
  const key = dayKey(new Date(iso));
  return key >= dayKey(start) && key <= dayKey(end);
}

/** Days you did at least one thing (read, prayed or listened). */
export function activeDays(done: DoneByDay, period: Period) {
  return daysIn(period).filter((d) => (done[dayKey(d)] ?? []).length > 0).length;
}

/** Days one track was done. */
export function trackDays(done: DoneByDay, track: TrackId, period: Period) {
  return daysIn(period).filter((d) => (done[dayKey(d)] ?? []).includes(track)).length;
}

/** The longest run of days in the period that kept the streak. */
export function longestRun(progress: Progress, period: Period) {
  let best = 0;
  let run = 0;
  for (const day of daysIn(period)) {
    run = keepsStreak(progress, day) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

export function prayerMinutes(sessions: PrayerSession[], period: Period) {
  return sessions.filter((s) => within(s.date, period)).reduce((sum, s) => sum + s.minutes, 0);
}

export function answeredPrayers(points: PrayerPoint[], period: Period) {
  return points.filter((p) => within(p.answeredAt, period)).length;
}

/** Sermons you wrote notes for. */
export function sermonNotes(notes: Record<string, SermonNote>, period: Period) {
  return Object.values(notes).filter((n) => hasNote(n) && within(n.updatedAt, period)).length;
}

/**
 * The Bible store remembers which chapters were read but not when. So for a month we count
 * days the Bible track was done (one chapter or more each day). For the year we use whichever
 * is bigger: that, or every chapter ever marked read.
 */
export const chaptersInMonth = (done: DoneByDay, period: Period) => trackDays(done, "bible", period);
export const chaptersInYear = (done: DoneByDay, read: ReadByBook, period: Period) =>
  Math.max(countRead(read), trackDays(done, "bible", period));

/** 45 → "45 min", 1080 → "18 hrs". */
export function hours(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.round(minutes / 60);
  return `${h} ${h === 1 ? "hr" : "hrs"}`;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// ── Books ───────────────────────────────────────────────────────────────────

/** Books where every chapter is marked read, in Bible order. */
export const finishedBooks = (read: ReadByBook) =>
  BOOKS.filter((b) => (read[b.id]?.length ?? 0) >= b.chapters);

/** Books opened in the period ("Recently read" keeps the last 10 chapters). */
export function booksOpened(recent: RecentChapter[], period: Period) {
  const ids = new Set(recent.filter((r) => within(r.at, period)).map((r) => r.book));
  return BOOKS.filter((b) => ids.has(b.id));
}

export type TopBook = { book: Book; chapters: number; complete: boolean };

/** The books with the most chapters read. */
export function topBooks(read: ReadByBook, count = 3): TopBook[] {
  return BOOKS.map((book) => ({ book, chapters: read[book.id]?.length ?? 0 }))
    .filter((b) => b.chapters > 0)
    .sort((a, b) => b.chapters - a.chapters)
    .slice(0, count)
    .map((b) => ({ ...b, complete: b.chapters >= b.book.chapters }));
}

/** "Ruth, Jonah, Philippians and James" */
export function listNames(names: string[]) {
  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

// ── Circles ─────────────────────────────────────────────────────────────────

/**
 * The circle to show on the recap: your first family / group / partner circle (church-wide
 * last). With a challenge running, "19 of 21 days done together" counts your days since day 1.
 */
export function topCircle(circles: Circle[], done: DoneByDay, today: Date) {
  const circle = [...circles].sort((a, b) => Number(a.type === "church") - Number(b.type === "church"))[0];
  if (!circle) return undefined;

  const challenge = circle.challenge;
  if (!challenge) {
    return { circle, detail: plural(circle.members.length, "member") };
  }
  const [y, m, d] = challenge.startedOn.split("-").map(Number);
  const start = new Date(y, m - 1, d);
  const sinceStart = daysIn({ start, end: today }).slice(0, challenge.totalDays);
  const yours = sinceStart.filter((day) => (done[dayKey(day)] ?? []).length > 0).length;
  return { circle, detail: `${yours} of ${sinceStart.length} days done together` };
}
