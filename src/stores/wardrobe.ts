import { create } from "zustand";
import { persist } from "zustand/middleware";

import { touchPreferences } from "./outbox";
import { storage } from "./storage";

export type WardrobeItemId = "crown" | "round-glasses" | "party-hat" | "scarf" | "bow-tie" | "wool-beanie";

type WardrobeData = {
  wearing: WardrobeItemId[];
};

type WardrobeState = WardrobeData & {
  setWearing: (items: WardrobeItemId[]) => void;
};

const initial = (): WardrobeData => ({ wearing: [] });

// what lamb is wearing
export const useWardrobe = create<WardrobeState>()(
  persist(
    (set) => ({
      ...initial(),
      setWearing: (wearing) => {
        set({ wearing });
        touchPreferences();
      },
    }),
    {
      name: "lamba-wardrobe",
      storage,
      version: 1,
      migrate: () => initial(),
    },
  ),
);
