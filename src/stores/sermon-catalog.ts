import { create } from "zustand";
import { persist } from "zustand/middleware";

import bundled from "@/data/sermons.json";
import type { Sermon } from "@/lib/sermons";

import { storage } from "./storage";

type CatalogData = {
  playlistId: string;
  sermons: Sermon[];
  etag: string | null;
  today: { date: string; sermon: Sermon } | null;
};

type CatalogState = CatalogData & {
  setCatalog: (playlistId: string, sermons: Sermon[], etag: string | null) => void;
  setToday: (date: string, sermon: Sermon) => void;
};

const initial = (): CatalogData => ({
  playlistId: bundled.playlistId,
  sermons: bundled.sermons as Sermon[],
  etag: null,
  today: null,
});

// sermon list from the api, saved for offline
export const useSermonCatalog = create<CatalogState>()(
  persist(
    (set, get) => ({
      ...initial(),
      setCatalog: (playlistId, sermons, etag) => {
        if (sermons.length === 0) return;
        set({ playlistId: playlistId || get().playlistId, sermons, etag });
      },
      setToday: (date, sermon) => {
        const known = get().sermons.some((s) => s.id === sermon.id);
        set({ today: { date, sermon }, ...(known ? {} : { sermons: [sermon, ...get().sermons] }) });
      },
    }),
    {
      name: "lamba-sermon-catalog",
      storage,
      version: 1,
      migrate: () => initial(),
    },
  ),
);
