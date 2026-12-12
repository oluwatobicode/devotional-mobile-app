import { useBible } from "@/stores/bible";
import { usePrayer } from "@/stores/prayer";
import { usePreferences } from "@/stores/preferences";
import { useProgress } from "@/stores/progress";
import { getBadges, getStats } from "./stats";

/** Reads the stores the You screens need and works out the numbers and badges. */
export function useStats() {
  const plan = usePreferences((s) => s.tracks);
  const done = useProgress((s) => s.done);
  const graceUsed = useProgress((s) => s.graceUsed);
  const read = useBible((s) => s.read);
  const sessions = usePrayer((s) => s.sessions);

  const progress = { done, plan, graceUsed };
  const stats = getStats(progress, read, sessions);
  const badges = getBadges(stats, read);

  return { progress, stats, badges, earned: badges.filter((b) => b.earned).length };
}
