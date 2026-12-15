import { usePlan } from "@/hooks/catalog/useCatalog";
import { countDone, currentDay } from "@/lib/plans";
import { useBible } from "@/stores/bible";
import { usePlans } from "@/stores/plans";

// the active reading plan and its progress
export function useActivePlan() {
  const activeId = usePlans((s) => s.activeId);
  const progress = usePlans((s) =>
    s.activeId ? s.started[s.activeId] : undefined,
  );
  const read = useBible((s) => s.read);

  const plan = usePlan(activeId ?? undefined);
  if (!plan || !progress) return null;

  const day = currentDay(plan, progress, read);
  return {
    plan,
    progress,

    day,
    done: countDone(plan, progress, read),
    finished: day > plan.days.length,
  };
}
