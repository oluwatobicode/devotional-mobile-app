import { create } from "zustand";
import { persist } from "zustand/middleware";

import { storage } from "./storage";

/** Everything Lamb can wear (Figma 8.13). The art and unlock rules live in components/you/wardrobe.ts. */
export type WardrobeItemId = "crown" | "round-glasses" | "party-hat" | "scarf" | "bow-tie" | "wool-beanie";

type WardrobeData = {
  /** What Lamb has on right now. At most one item per slot (head, face, neck). */
  wearing: WardrobeItemId[];
};

type WardrobeState = WardrobeData & {
  /** Saves the outfit picked on the Wardrobe screen. */
  setWearing: (items: WardrobeItemId[]) => void;
};

const initial = (): WardrobeData => ({ wearing: [] });

export const useWardrobe = create<WardrobeState>()(
  persist(
    (set) => ({
      ...initial(),
      setWearing: (wearing) => set({ wearing }),
    }),
    {
      name: "lamba-wardrobe",
      storage,
      // Bump `version` when the saved shape changes. Old saved data is replaced by `migrate`.
      version: 1,
      migrate: () => initial(),
    },
  ),
);
