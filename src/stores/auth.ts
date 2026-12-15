import { create } from "zustand";
import { persist } from "zustand/middleware";

import { storage } from "./storage";

export type User = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  joinedAt?: string;
  campus?: string;
};

type AuthState = {
  user: User | null;
  setUser: (user: User | null) => void;
  signOut: () => void;
  pendingDeletion?: boolean;
  setPendingDeletion: (pending: boolean) => void;
};

// signed-in user, saved on the phone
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
