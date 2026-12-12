import type { TrackId } from "@/data/types";
import { syncStreakAlert } from "@/lib/notifications";
import { isDayComplete } from "@/lib/progress";
import { usePreferences } from "@/stores/preferences";
import { useProgress } from "@/stores/progress";

/**
 * Returns a function that marks a task done for today.
 * It returns true when that task finished the whole plan, so the screen can show Full day!
 */
export function useCompleteTask() {
  const plan = usePreferences((s) => s.tracks);
  const markDone = useProgress((s) => s.markDone);

  return (id: TrackId) => {
    const now = new Date();
    // getState() reads the store right now, without subscribing this component to it.
    const wasComplete = isDayComplete(useProgress.getState().done, plan, now);
    markDone(id);
    void syncStreakAlert(); // today done → move "streak ends tonight" to tomorrow
    return !wasComplete && isDayComplete(useProgress.getState().done, plan, now);
  };
}
