import { create } from "zustand";
import { persist } from "zustand/middleware";

import { storage } from "./storage";

export type BibleVersion = { id: number; abbreviation: string; name: string };

type BibleVersionState = {
  version: BibleVersion | null;
  setVersion: (version: BibleVersion | null) => void;
};

// the bible translation picked on this phone, null for the bundled kjv
export const useBibleVersion = create<BibleVersionState>()(
  persist(
    (set) => ({
      version: null,
      setVersion: (version) => set({ version }),
    }),
    { name: "lamba-bible-version", storage },
  ),
);
