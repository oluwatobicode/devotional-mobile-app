import type { Href } from "expo-router";
import { useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { queueChange } from "./outbox";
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

export type ServerInboxItem = Omit<InboxItem, "minutesAgo" | "read"> & {
  createdAt: string;
  read?: boolean;
  readAt?: string | null;
  dismissedAt?: string | null;
};

export type LocalInboxItem = Omit<InboxItem, "minutesAgo" | "read" | "kind"> & {
  createdAt: number;
};

const MAX_LOCAL = 50;
const MAX_SERVER = 200;

type InboxData = {
  items: ServerInboxItem[];
  nextCursor: string | null;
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

const initial = (): InboxData => ({ items: [], nextCursor: null, readIds: [], dismissedIds: [], local: [] });

// true for items the server made
export const isServerId = (id: string) => id.startsWith("srv-");

// queue an item's read and dismissed state
function queueItem(item: ServerInboxItem) {
  const data: Record<string, string> = { id: item.id };
  if (item.readAt) data.readAt = item.readAt;
  if (item.dismissedAt) data.dismissedAt = item.dismissedAt;
  queueChange({ type: "inboxItem", op: "upsert", data });
}

// stamp server items and queue the change
function stampItems(items: ServerInboxItem[], ids: Set<string>, field: "readAt" | "dismissedAt") {
  const now = new Date().toISOString();
  return items.map((item) => {
    if (!ids.has(item.id) || item[field]) return item;
    const next = { ...item, [field]: now, ...(field === "readAt" ? { read: true } : {}) };
    queueItem(next);
    return next;
  });
}

// inbox items from the server, plus local ones shown before they sync
export const useInbox = create<InboxState>()(
  persist(
    (set) => ({
      ...initial(),
      addItem: (item) =>
        set((s) =>
          s.local.some((n) => n.id === item.id)
            ? s
            : { local: [{ ...item, createdAt: Date.now() }, ...s.local].slice(0, MAX_LOCAL) },
        ),
      markRead: (id) =>
        set((s) =>
          isServerId(id)
            ? { items: stampItems(s.items, new Set([id]), "readAt") }
            : s.readIds.includes(id)
              ? s
              : { readIds: [...s.readIds, id] },
        ),
      markAllRead: () =>
        set((s) => ({
          items: stampItems(s.items, new Set(s.items.map((n) => n.id)), "readAt"),
          readIds: s.local.map((n) => n.id),
        })),
      dismiss: (id) =>
        set((s) =>
          isServerId(id)
            ? { items: stampItems(s.items, new Set([id]), "dismissedAt") }
            : { dismissedIds: [...s.dismissedIds, id] },
        ),
      clearAll: () =>
        set((s) => ({
          items: stampItems(s.items, new Set(s.items.map((n) => n.id)), "dismissedAt"),
          dismissedIds: s.local.map((n) => n.id),
        })),
    }),
    {
      name: "lamba-inbox",
      storage,
      version: 2,
      migrate: (saved) => {
        const old = (saved ?? {}) as Partial<InboxData>;
        return { ...initial(), local: old.local ?? [], readIds: old.readIds ?? [], dismissedIds: old.dismissedIds ?? [] } as InboxState;
      },
    },
  ),
);

// a server item with read set from its read time
function normalize(item: ServerInboxItem): ServerInboxItem {
  return { ...item, read: item.readAt !== undefined ? !!item.readAt : !!item.read };
}

// add or replace server items, never queueing anything
export function mergeServerItems(incoming: ServerInboxItem[]) {
  if (incoming.length === 0) return;
  const state = useInbox.getState();
  const byId = new Map(state.items.map((n) => [n.id, n]));
  for (const item of incoming) byId.set(item.id, normalize({ ...byId.get(item.id), ...item }));

  let local = state.local;
  for (const item of incoming) {
    const days = /^srv-milestone-(\d+)-/.exec(item.id)?.[1];
    if (!days) continue;
    const localId = `milestone-${days}`;
    if (!local.some((n) => n.id === localId)) continue;
    local = local.filter((n) => n.id !== localId);
    const merged = byId.get(item.id)!;
    if (state.readIds.includes(localId) && !merged.readAt) {
      const read = { ...merged, read: true, readAt: new Date().toISOString() };
      byId.set(item.id, read);
      queueItem(read);
    }
  }

  const items = [...byId.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, MAX_SERVER);
  useInbox.setState({ items, local });
}

// local item as an inbox item
const fromLocal = (item: LocalInboxItem, now: number): InboxItem => ({
  ...item,
  minutesAgo: Math.max(0, Math.floor((now - item.createdAt) / 60_000)),
  read: false,
});

// server item as an inbox item
const fromServer = (item: ServerInboxItem, now: number): InboxItem => ({
  id: item.id,
  title: item.title,
  body: item.body,
  href: item.href,
  icon: item.icon,
  avatar: item.avatar,
  kind: item.kind,
  minutesAgo: Math.max(0, Math.floor((now - Date.parse(item.createdAt)) / 60_000)),
  read: !!item.read,
});

// true if the item has been read
export const isRead = (item: InboxItem, readIds: string[]) => item.read || readIds.includes(item.id);

// inbox items not dismissed, newest first
export function useInboxItems() {
  const dismissedIds = useInbox((s) => s.dismissedIds);
  const local = useInbox((s) => s.local);
  const items = useInbox((s) => s.items);
  const [now] = useState(Date.now);
  return [
    ...local.filter((n) => !dismissedIds.includes(n.id)).map((n) => fromLocal(n, now)),
    ...items.filter((n) => !n.dismissedAt).map((n) => fromServer(n, now)),
  ].sort((a, b) => a.minutesAgo - b.minutesAgo);
}

// number of unread items
export function useUnreadCount() {
  return useInbox(
    (s) =>
      s.items.filter((n) => !n.dismissedAt && !n.read).length +
      s.local.filter((n) => !s.dismissedIds.includes(n.id) && !s.readIds.includes(n.id)).length,
  );
}
