import { countDone, currentDay, getPlan } from "@/lib/plans";
import { useBible } from "@/stores/bible";
import { usePlans } from "@/stores/plans";

/** The reading plan in progress (for Today and "Featured"), or null when none is started. */
export function useActivePlan() {
  const activeId = usePlans((s) => s.activeId);
  const progress = usePlans((s) => (s.activeId ? s.started[s.activeId] : undefined));
  const read = useBible((s) => s.read);

  const plan = activeId ? getPlan(activeId) : undefined;
  if (!plan || !progress) return null;

  const day = currentDay(plan, progress, read);
  return {
    plan,
    progress,
    /** Today's day number (days + 1 when finished). */
    day,
    done: countDone(plan, progress, read),
    finished: day > plan.days.length,
  };
}
