import { router, useFocusEffect } from "expo-router";
import { useCallback } from "react";

import { graceDaysLeft, missedYesterday } from "@/lib/progress";
import { useMilestones } from "@/stores/milestones";
import { usePreferences } from "@/stores/preferences";
import { useProgress } from "@/stores/progress";

/**
 * Shows "Want the lamb to remind you tomorrow?" (Figma 2.3) once: the first time Today is
 * on screen after signing up. Call it in Today *before* the missed-day effect.
 *
 * `useFocusEffect` runs each time Today becomes the visible screen (not while a modal is
 * covering it), so if "Missed a day" is about to open, we skip this time and ask when the
 * user comes back to Today.
 */
export function useAskForReminders() {
  useFocusEffect(
    useCallback(() => {
      if (useMilestones.getState().askedNotifications) return;

      const { done, graceUsed } = useProgress.getState();
      const plan = usePreferences.getState().tracks;
      const now = new Date();
      const missedDayWillOpen =
        missedYesterday({ done, plan, graceUsed }, now) && graceDaysLeft(graceUsed, now) > 0;
      if (missedDayWillOpen) return;

      useMilestones.getState().markAskedNotifications();
      router.push("/notification-permission");
    }, []),
  );
}
