import { chapterName, getBook, type Position, readingMinutes, type ReadByBook } from "@/lib/bible";
import { useCatalog } from "@/stores/catalog";
import type { colors } from "@/theme/colors";

export type PlanDay = { book: string; from: number; to?: number; title: string };

export type PlanTone = "green" | "blue" | "purple" | "orange";
export type PlanIconName = "book" | "leaf" | "star" | "heart" | "fire";

export type ReadingPlan = {
  id: string;
  title: string;
  icon: PlanIconName;
  color: keyof typeof colors;
  darkText?: boolean;
  tone: PlanTone;
  summary: string;
  description: string;
  minutes: number;
  readers?: number;
  meta?: string;
  tag?: string;
  challenge?: string;
  days: PlanDay[];
};

export type PlanProgress = { startedAt: string; done: number[]; updatedAt?: string };

// served plans, then hidden ones the user is on
export function mergePlans(plans: ReadingPlan[], myPlans: ReadingPlan[]) {
  const ids = new Set(plans.map((p) => p.id));
  return [...plans, ...myPlans.filter((p) => !ids.has(p.id))];
}

// every plan the phone knows right now
export function allPlans() {
  const { plans, myPlans } = useCatalog.getState();
  return mergePlans(plans, myPlans);
}

// find a plan by id
export const getPlan = (id: string) => allPlans().find((p) => p.id === id);

// chapters to read on a day
export function dayChapters(day: PlanDay): Position[] {
  const last = day.to ?? day.from;
  return Array.from({ length: last - day.from + 1 }, (_, i) => ({ book: day.book, chapter: day.from + i }));
}

// day name like "Matthew 1–3"
export function dayName(day: PlanDay) {
  if (!day.to || day.to === day.from) return chapterName({ book: day.book, chapter: day.from });
  return `${getBook(day.book)?.name ?? day.book} ${day.from}–${day.to}`;
}

// minutes to read a day
export const dayMinutes = (day: PlanDay) => dayChapters(day).reduce((sum, p) => sum + readingMinutes(p), 0);

// true when a plan day is ticked or fully read
export function isDayDone(plan: ReadingPlan, dayNumber: number, progress: PlanProgress, read: ReadByBook) {
  if (progress.done.includes(dayNumber)) return true;
  const day = plan.days[dayNumber - 1];
  return !!day && dayChapters(day).every((p) => read[p.book]?.includes(p.chapter));
}

// first day not done yet
export function currentDay(plan: ReadingPlan, progress: PlanProgress, read: ReadByBook) {
  const index = plan.days.findIndex((_, i) => !isDayDone(plan, i + 1, progress, read));
  return index === -1 ? plan.days.length + 1 : index + 1;
}

// number of days done
export function countDone(plan: ReadingPlan, progress: PlanProgress, read: ReadByBook) {
  return plan.days.filter((_, i) => isDayDone(plan, i + 1, progress, read)).length;
}
