import type { Href } from "expo-router";
import { useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import data from "@/data/notifications.json";
import { storage } from "./storage";

export type NotificationIcon = "badge" | "answered" | "sermon" | "streak";

/**
 * One item in the inbox. Two sources: the fake seed (src/data/notifications.json, later the
 * backend) and items the app adds itself on this phone (`addItem`: milestones, answered prayers).
 */
export type InboxItem = {
  id: string;
  title: string;
  body: string;
  /** How long ago it arrived, so the demo always looks fresh. */
  minutesAgo: number;
  /** A person: their first letter on a coloured circle (a `bg-…` class). */
  avatar?: { letter: string; color: string };
  /** Or an app event: an icon on a tinted circle. */
  icon?: NotificationIcon;
  /** "invite" shows Accept / Decline buttons. */
  kind?: "invite";
  /** Where tapping the item goes. */
  href: Href;
  /** Already read when the app was installed (the "Earlier" items in Figma 12.1). */
  read: boolean;
};

export const NOTIFICATIONS = data as InboxItem[];

/** An item the app added on this phone. Saved with the time it arrived instead of `minutesAgo`. */
export type LocalInboxItem = Omit<InboxItem, "minutesAgo" | "read" | "kind"> & {
  /** When it was added (milliseconds since 1970, `Date.now()`). */
  createdAt: number;
};

/** Keep the newest local items only, so the saved list doesn't grow forever. */
const MAX_LOCAL = 50;

type InboxData = {
  /** Ids the user has opened (or marked read). */
  readIds: string[];
  /** Ids the user has removed (declined invites, "Clear all"). */
  dismissedIds: string[];
  /** Items added on this phone, newest first. Added in version 1. */
  local: LocalInboxItem[];
};

type InboxState = InboxData & {
  /**
   * Adds an item to the top of the inbox, arriving now. Use a stable id (e.g. "milestone-7"):
   * adding the same id twice does nothing.
   */
  addItem: (item: Omit<LocalInboxItem, "createdAt">) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  dismiss: (id: string) => void;
  clearAll: () => void;
};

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
      // Version 1 added `local`. Data saved by version 0 (no version) keeps its read and
      // dismissed ids and starts with no local items.
      version: 1,
      migrate: (saved) => {
        const old = (saved ?? {}) as Partial<InboxData>;
        return { readIds: old.readIds ?? [], dismissedIds: old.dismissedIds ?? [], local: old.local ?? [] } as InboxState;
      },
    },
  ),
);

/** Every item id, seed and local. */
const allIds = (local: LocalInboxItem[]) => [...NOTIFICATIONS.map((n) => n.id), ...local.map((n) => n.id)];

/** A local item as an inbox item, with `minutesAgo` worked out from when it arrived. */
const fromLocal = (item: LocalInboxItem, now: number): InboxItem => ({
  ...item,
  minutesAgo: Math.max(0, Math.floor((now - item.createdAt) / 60_000)),
  read: false,
});

/** True if the item has been read, either from the start or by the user. */
export const isRead = (item: InboxItem, readIds: string[]) => item.read || readIds.includes(item.id);

/** The items still in the inbox (not dismissed), newest first. */
export function useInboxItems() {
  const dismissedIds = useInbox((s) => s.dismissedIds);
  const local = useInbox((s) => s.local);
  // The time the screen opened (read once, so renders stay pure).
  const [now] = useState(Date.now);
  return [...local.map((n) => fromLocal(n, now)), ...NOTIFICATIONS]
    .filter((n) => !dismissedIds.includes(n.id))
    .sort((a, b) => a.minutesAgo - b.minutesAgo);
}

/** How many items are unread. Returns a number, so components only re-render when it changes. */
export function useUnreadCount() {
  return useInbox((s) => {
    const unread = (n: { id: string; read?: boolean }) => !s.dismissedIds.includes(n.id) && !n.read && !s.readIds.includes(n.id);
    return NOTIFICATIONS.filter(unread).length + s.local.filter(unread).length;
  });
}
