import { useQuery } from "@tanstack/react-query";

import { fetchChallenges, fetchPlans } from "@/api/catalog";
import { mergePlans } from "@/lib/plans";
import { useCatalog } from "@/stores/catalog";

export const catalogKeys = {
  plans: ["plans", "list"] as const,
  challenges: ["challenges", "list"] as const,
};

// every reading plan, plus hidden ones the user is on
export function usePlanList() {
  useQuery({ queryKey: catalogKeys.plans, queryFn: fetchPlans, staleTime: 5 * 60_000 });
  const plans = useCatalog((s) => s.plans);
  const myPlans = useCatalog((s) => s.myPlans);
  return mergePlans(plans, myPlans);
}

// one reading plan by id
export function usePlan(id: string | undefined) {
  return usePlanList().find((p) => p.id === id);
}

// every circle challenge
export function useChallenges() {
  useQuery({ queryKey: catalogKeys.challenges, queryFn: fetchChallenges, staleTime: 5 * 60_000 });
  return useCatalog((s) => s.challenges);
}
