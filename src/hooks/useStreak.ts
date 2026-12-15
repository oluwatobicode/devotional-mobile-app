import { dayKey } from "@/lib/dates";
import { type Progress, streakLength } from "@/lib/progress";
import { useOutbox } from "@/stores/outbox";
import { useSync } from "@/stores/sync";

const STREAK_TYPES = new Set(["dayTrack", "graceDay", "prayerSession", "preferences"]);

// streak for today, the server's when nothing that changes it is still waiting to go up
export function useStreak(progress: Progress, now: Date) {
  const server = useSync((s) => s.serverStreak);
  const pending = useOutbox((s) => s.entries.some((e) => STREAK_TYPES.has(e.change.type)));
  const local = streakLength(progress, now);
  return server && server.today === dayKey(now) && !pending ? server.current : local;
}
