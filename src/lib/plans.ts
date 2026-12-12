import data from "@/data/reading-plans.json";
import { chapterName, getBook, type Position, readingMinutes, type ReadByBook } from "@/lib/bible";
import type { colors } from "@/theme/colors";

/** One day of a plan: a chapter, or a run of chapters in one book ("Matthew 1–3"). */
export type PlanDay = { book: string; from: number; to?: number; title: string };

/** Chip colours used for the plan's icon box and tag (Figma 3.12). */
export type PlanTone = "green" | "blue" | "purple" | "orange";
export type PlanIconName = "book" | "leaf" | "star" | "heart" | "fire";

export type ReadingPlan = {
  id: string;
  title: string;
  icon: PlanIconName;
  /** Colour of the big card at the top of the plan (a theme token). */
  color: keyof typeof colors;
  /** True when the card colour is light, so the text on it must be dark. */
  darkText?: boolean;
  tone: PlanTone;
  /** One line for the "Featured" card. */
  summary: string;
  /** A sentence or two for the plan's own screen. */
  description: string;
  /** About how long a day takes. */
  minutes: number;
  /** People at church reading it, e.g. "1,940 reading". */
  readers?: number;
  /** Replaces "5 min a day" in the list, e.g. "with the church-wide circle". */
  meta?: string;
  tag?: string;
  /** The church circle that reads this plan together. */
  circleId?: string;
  /** The circle challenge to pre-select when starting a new circle for this plan. */
  challenge?: string;
  days: PlanDay[];
};

/** What the plans store saves for each started plan. */
export type PlanProgress = { startedAt: string; done: number[] };

export const PLANS = data as ReadingPlan[];

export const getPlan = (id: string) => PLANS.find((p) => p.id === id);

/** The chapters to read on a day, in order. */
export function dayChapters(day: PlanDay): Position[] {
  const last = day.to ?? day.from;
  return Array.from({ length: last - day.from + 1 }, (_, i) => ({ book: day.book, chapter: day.from + i }));
}

/** "Proverbs 1", or "Matthew 1–3" for a day with several chapters. */
export function dayName(day: PlanDay) {
  if (!day.to || day.to === day.from) return chapterName({ book: day.book, chapter: day.from });
  return `${getBook(day.book)?.name ?? day.book} ${day.from}–${day.to}`;
}

/** About how long the day's reading takes, counted from the bundled KJV text. */
export const dayMinutes = (day: PlanDay) => dayChapters(day).reduce((sum, p) => sum + readingMinutes(p), 0);

/**
 * A day counts as done when it was ticked off in the plan,
 * or when every chapter in it has been marked read in the Bible.
 * (Day numbers start at 1.)
 */
export function isDayDone(plan: ReadingPlan, dayNumber: number, progress: PlanProgress, read: ReadByBook) {
  if (progress.done.includes(dayNumber)) return true;
  const day = plan.days[dayNumber - 1];
  return !!day && dayChapters(day).every((p) => read[p.book]?.includes(p.chapter));
}

/** The first day not done yet. Returns days + 1 when the whole plan is finished. */
export function currentDay(plan: ReadingPlan, progress: PlanProgress, read: ReadByBook) {
  const index = plan.days.findIndex((_, i) => !isDayDone(plan, i + 1, progress, read));
  return index === -1 ? plan.days.length + 1 : index + 1;
}

/** How many days are done, for the progress bars. */
export function countDone(plan: ReadingPlan, progress: PlanProgress, read: ReadByBook) {
  return plan.days.filter((_, i) => isDayDone(plan, i + 1, progress, read)).length;
}
