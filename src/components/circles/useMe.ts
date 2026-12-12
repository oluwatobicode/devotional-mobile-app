import { type Circle, firstName, trackForChallenge } from "@/lib/circles";
import { dayKey } from "@/lib/dates";
import { useAuth } from "@/stores/auth";
import { useProgress } from "@/stores/progress";

/**
 * You, as a circle member: your first name, and whether you finished today.
 * "Done" comes from your own ticks on Today (the progress store), so ticking Prayer on Today
 * also ticks you on every prayer circle's board.
 */
export function useMe() {
  const name = useAuth((s) => firstName(s.user?.name));
  const doneToday = useProgress((s) => s.done[dayKey(new Date())]);

  const isDone = (circle: Circle) => (doneToday ?? []).includes(trackForChallenge(circle.challenge));

  return { name, isDone };
}
