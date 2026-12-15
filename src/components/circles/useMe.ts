import { type Circle, firstName, trackForChallenge } from "@/lib/circles";
import { dayKey } from "@/lib/dates";
import { useAuth } from "@/stores/auth";
import { useProgress } from "@/stores/progress";

// current user as a circle member
export function useMe() {
  const name = useAuth((s) => firstName(s.user?.name));
  const doneToday = useProgress((s) => s.done[dayKey(new Date())]);

  // whether you finished today for this circle
  const isDone = (circle: Circle) => (doneToday ?? []).includes(trackForChallenge(circle.challenge));

  return { name, isDone };
}
