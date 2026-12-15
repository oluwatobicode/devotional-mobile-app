import { axiosInstance } from "@/api/axiosinstance";
import { getTokens } from "@/api/tokens";
import { allPlans, type ReadingPlan } from "@/lib/plans";
import type { ChallengeTemplate } from "@/lib/circles";
import { useAuth } from "@/stores/auth";
import { useCatalog } from "@/stores/catalog";
import { usePlans } from "@/stores/plans";
import type { ApiEnvelope } from "@/types/api";

// get a list, skipped when the etag still matches
async function getWithEtag<T>(url: string, etag: string | null) {
  const res = await axiosInstance.get<ApiEnvelope<T>>(url, {
    headers: etag ? { "If-None-Match": etag } : undefined,
    validateStatus: (status) => (status >= 200 && status < 300) || status === 304,
  });
  if (res.status === 304) return null;
  return { data: res.data.data, etag: (res.headers.etag as string | undefined) ?? null };
}

// load the reading plans
export async function fetchPlans() {
  const res = await getWithEtag<ReadingPlan[]>("/plans", useCatalog.getState().plansEtag);
  if (res && res.data.length > 0) useCatalog.setState({ plans: res.data, plansEtag: res.etag });
  return useCatalog.getState().plans;
}

// load every plan this account is on, hidden ones too
export async function fetchMyPlans() {
  const res = await getWithEtag<ReadingPlan[]>("/plans/mine", useCatalog.getState().myPlansEtag);
  if (res) useCatalog.setState({ myPlans: res.data, myPlansEtag: res.etag });
  return useCatalog.getState().myPlans;
}

// load the circle challenges
export async function fetchChallenges() {
  const res = await getWithEtag<ChallengeTemplate[]>("/challenges", useCatalog.getState().challengesEtag);
  if (res && res.data.length > 0) useCatalog.setState({ challenges: res.data, challengesEtag: res.etag });
  return useCatalog.getState().challenges;
}

// fetch the user's plans when one they are on isn't known here
export async function loadMissingPlans() {
  if (!useAuth.getState().user || !(await getTokens())) return;
  const known = new Set(allPlans().map((p) => p.id));
  const missing = Object.keys(usePlans.getState().started).some((id) => !known.has(id));
  if (missing) await fetchMyPlans().catch(() => undefined);
}
