import { create } from "zustand";
import { persist } from "zustand/middleware";

import { storage } from "./storage";

export type User = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  /** When the account was made (ISO date), for "joined Nov 2026". */
  joinedAt?: string;
  /** Optional church campus, e.g. "CCI Lekki". */
  campus?: string;
};

type AuthState = {
  user: User | null;
  setUser: (user: User | null) => void;
  signOut: () => void;
  /** Set when the account was deleted but "Done" wasn't tapped yet (see finishAccountDeletion). */
  pendingDeletion?: boolean;
  setPendingDeletion: (pending: boolean) => void;
};

// `persist` saves the state to the phone, so you stay signed in after closing the app.
export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),
      signOut: () => set({ user: null, pendingDeletion: false }),
      setPendingDeletion: (pending) => set({ pendingDeletion: pending }),
    }),
    { name: "lamba-auth", storage },
  ),
);
