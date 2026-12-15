import type { TrackId } from "@/data/types";
import { syncStreakAlert } from "@/lib/notifications";
import { isDayComplete } from "@/lib/progress";
import { usePreferences } from "@/stores/preferences";
import { useProgress } from "@/stores/progress";

// mark a task done, true if it finished the day
export function useCompleteTask() {
  const plan = usePreferences((s) => s.tracks);
  const markDone = useProgress((s) => s.markDone);

  return (id: TrackId) => {
    const now = new Date();
    const wasComplete = isDayComplete(useProgress.getState().done, plan, now);
    markDone(id);
    void syncStreakAlert();
    return !wasComplete && isDayComplete(useProgress.getState().done, plan, now);
  };
}
