import { create } from "zustand";
import { persist } from "zustand/middleware";

import circlesData from "@/data/circles.json";
import plansData from "@/data/reading-plans.json";
import type { ChallengeTemplate } from "@/lib/circles";
import type { ReadingPlan } from "@/lib/plans";

import { storage } from "./storage";

type CatalogData = {
  plans: ReadingPlan[];
  plansEtag: string | null;
  myPlans: ReadingPlan[];
  myPlansEtag: string | null;
  challenges: ChallengeTemplate[];
  challengesEtag: string | null;
};

const initial = (): CatalogData => ({
  plans: plansData as ReadingPlan[],
  plansEtag: null,
  myPlans: [],
  myPlansEtag: null,
  challenges: circlesData.challenges as ChallengeTemplate[],
  challengesEtag: null,
});

// reading plans and challenges from the api, saved for offline
export const useCatalog = create<CatalogData>()(
  persist(() => initial(), {
    name: "lamba-catalog",
    storage,
    version: 1,
    migrate: () => initial(),
  }),
);

// forget the plans this account is on
export function resetMyPlans() {
  useCatalog.setState({ myPlans: [], myPlansEtag: null });
}
