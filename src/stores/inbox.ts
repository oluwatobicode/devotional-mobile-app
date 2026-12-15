import type { Href } from "expo-router";
import { useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import data from "@/data/notifications.json";
import { storage } from "./storage";

export type NotificationIcon = "badge" | "answered" | "sermon" | "streak";

export type InboxItem = {
  id: string;
  title: string;
  body: string;
  minutesAgo: number;
  avatar?: { letter: string; color: string };
  icon?: NotificationIcon;
  kind?: "invite";
  href: Href;
  read: boolean;
};

export const NOTIFICATIONS = data as InboxItem[];

export type LocalInboxItem = Omit<InboxItem, "minutesAgo" | "read" | "kind"> & {
  createdAt: number;
};

const MAX_LOCAL = 50;

type InboxData = {
  readIds: string[];
  dismissedIds: string[];
  local: LocalInboxItem[];
};

type InboxState = InboxData & {
  addItem: (item: Omit<LocalInboxItem, "createdAt">) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  dismiss: (id: string) => void;
  clearAll: () => void;
};

// inbox read, dismissed and local items
export const useInbox = create<InboxState>()(
  persist(
    (set) => ({
      readIds: [],
      dismissedIds: [],
      local: [],
      addItem: (item) =>
        set((s) =>
          s.local.some((n) => n.id === item.id)
            ? s
            : { local: [{ ...item, createdAt: Date.now() }, ...s.local].slice(0, MAX_LOCAL) },
        ),
      markRead: (id) =>
        set((s) => (s.readIds.includes(id) ? s : { readIds: [...s.readIds, id] })),
      markAllRead: () => set((s) => ({ readIds: allIds(s.local) })),
      dismiss: (id) => set((s) => ({ dismissedIds: [...s.dismissedIds, id] })),
      clearAll: () => set((s) => ({ dismissedIds: allIds(s.local) })),
    }),
    {
      name: "lamba-inbox",
      storage,
      version: 1,
      migrate: (saved) => {
        const old = (saved ?? {}) as Partial<InboxData>;
        return { readIds: old.readIds ?? [], dismissedIds: old.dismissedIds ?? [], local: old.local ?? [] } as InboxState;
      },
    },
  ),
);

// every item id, seed and local
const allIds = (local: LocalInboxItem[]) => [...NOTIFICATIONS.map((n) => n.id), ...local.map((n) => n.id)];

// local item as an inbox item
const fromLocal = (item: LocalInboxItem, now: number): InboxItem => ({
  ...item,
  minutesAgo: Math.max(0, Math.floor((now - item.createdAt) / 60_000)),
  read: false,
});

// true if the item has been read
export const isRead = (item: InboxItem, readIds: string[]) => item.read || readIds.includes(item.id);

// inbox items not dismissed, newest first
export function useInboxItems() {
  const dismissedIds = useInbox((s) => s.dismissedIds);
  const local = useInbox((s) => s.local);
  const [now] = useState(Date.now);
  return [...local.map((n) => fromLocal(n, now)), ...NOTIFICATIONS]
    .filter((n) => !dismissedIds.includes(n.id))
    .sort((a, b) => a.minutesAgo - b.minutesAgo);
}

// number of unread items
export function useUnreadCount() {
  return useInbox((s) => {
    const unread = (n: { id: string; read?: boolean }) => !s.dismissedIds.includes(n.id) && !n.read && !s.readIds.includes(n.id);
    return NOTIFICATIONS.filter(unread).length + s.local.filter(unread).length;
  });
}
