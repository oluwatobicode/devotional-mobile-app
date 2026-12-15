import { router, useFocusEffect } from "expo-router";
import { useCallback } from "react";

import { graceDaysLeft, missedYesterday } from "@/lib/progress";
import { useMilestones } from "@/stores/milestones";
import { usePreferences } from "@/stores/preferences";
import { useProgress } from "@/stores/progress";

// ask once about reminders after sign-up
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
