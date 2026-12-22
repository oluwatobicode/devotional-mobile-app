import { create } from "zustand";

type PrayerTimerState = {
  total: number;
  remaining: number;
  endsAt: number | null;
  started: boolean;
  note: string;
  reset: (total: number) => void;
  run: (seconds: number) => void;
  hold: (seconds: number) => void;
  setNote: (note: string) => void;
  clear: (total: number) => void;
};

// the prayer timer, kept outside the screen so leaving it doesn't stop it
export const usePrayerTimer = create<PrayerTimerState>()((set) => ({
  total: 0,
  remaining: 0,
  endsAt: null,
  started: false,
  note: "",
  reset: (total) => set({ total, remaining: total, endsAt: null }),
  run: (seconds) => set({ endsAt: Date.now() + seconds * 1000, started: true }),
  hold: (seconds) => set({ remaining: seconds, endsAt: null }),
  setNote: (note) => set({ note }),
  clear: (total) => set({ total, remaining: total, endsAt: null, started: false, note: "" }),
}));
