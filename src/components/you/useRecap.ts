import { useAuth } from "@/stores/auth";
import { useBible } from "@/stores/bible";
import { useCircles } from "@/stores/circles";
import { usePrayer } from "@/stores/prayer";
import { usePreferences } from "@/stores/preferences";
import { useProgress } from "@/stores/progress";
import { useSermons } from "@/stores/sermons";
import {
  activeDays,
  answeredPrayers,
  booksOpened,
  chaptersInMonth,
  chaptersInYear,
  daysIn,
  finishedBooks,
  longestRun,
  monthSoFar,
  prayerMinutes,
  sermonNotes,
  topBooks,
  topCircle,
  trackDays,
  yearSoFar,
} from "./recap";

// reads the stores the recap needs
function useRecapStores() {
  const plan = usePreferences((s) => s.tracks);
  const done = useProgress((s) => s.done);
  const graceUsed = useProgress((s) => s.graceUsed);
  const read = useBible((s) => s.read);
  const recent = useBible((s) => s.recent);
  const highlights = useBible((s) => s.highlights);
  const sessions = usePrayer((s) => s.sessions);
  const points = usePrayer((s) => s.points);
  const notes = useSermons((s) => s.notes);
  const circles = useCircles((s) => s.circles);
  const user = useAuth((s) => s.user);
  return { progress: { done, plan, graceUsed }, read, recent, highlights, sessions, points, notes, circles, user };
}

// numbers for the monthly recap
export function useMonthRecap(today = new Date()) {
  const s = useRecapStores();
  const period = monthSoFar(today);
  const finished = finishedBooks(s.read);

  return {
    user: s.user,
    month: today.toLocaleDateString("en-GB", { month: "long" }),
    year: today.getFullYear(),
    daysSoFar: daysIn(period).length,
    activeDays: activeDays(s.progress.done, period),
    chapters: chaptersInMonth(s.progress.done, period),
    prayerMinutes: prayerMinutes(s.sessions, period),
    sermons: trackDays(s.progress.done, "sermons", period),
    longestStreak: longestRun(s.progress, period),
    answered: answeredPrayers(s.points, period),
    books: finished.length > 0
      ? { title: "Books finished", list: finished }
      : { title: "Books you read", list: booksOpened(s.recent, period) },
    circle: topCircle(s.circles, s.progress.done, today),
  };
}

// numbers for the yearly recap
export function useYearRecap(today = new Date()) {
  const s = useRecapStores();
  const period = yearSoFar(today);

  return {
    user: s.user,
    year: today.getFullYear(),
    activeDays: activeDays(s.progress.done, period),
    chapters: chaptersInYear(s.progress.done, s.read, period),
    prayerMinutes: prayerMinutes(s.sessions, period),
    sermonNotes: sermonNotes(s.notes, period),
    sermonsWatched: trackDays(s.progress.done, "sermons", period),
    longestStreak: longestRun(s.progress, period),
    answered: answeredPrayers(s.points, period),
    topBooks: topBooks(s.read),
    highlight: s.highlights.find((h) => new Date(h.at).getFullYear() === today.getFullYear()),
  };
}
