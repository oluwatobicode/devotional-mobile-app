import { colorScheme } from "nativewind";

import type { QuietTimeId, TrackId } from "@/data/types";
import type { HighlightColor } from "@/lib/bible";
import type { PlanProgress } from "@/lib/plans";
import { useBible } from "@/stores/bible";
import { mergeServerItems, type ServerInboxItem, useInbox } from "@/stores/inbox";
import { isMilestone, useMilestones } from "@/stores/milestones";
import { type Change, changeKey, useOutbox } from "@/stores/outbox";
import { newId, type PrayerPoint, type PrayerSession, usePrayer } from "@/stores/prayer";
import { usePlans } from "@/stores/plans";
import { usePreferences } from "@/stores/preferences";
import { useProgress } from "@/stores/progress";
import { useSermons } from "@/stores/sermons";
import { type AvatarStyle, type ThemeChoice, useSettings } from "@/stores/settings";
import { useWardrobe, type WardrobeItemId } from "@/stores/wardrobe";

type Data = Record<string, unknown>;

// the preferences row, every field, as it is now
export function preferencesChange(): Change {
  const { tracks, quietTime } = usePreferences.getState();
  const { theme, avatar, notifications, personalWord } = useSettings.getState();
  const { askedNotifications, offeredWidget } = useMilestones.getState();
  return {
    type: "preferences",
    op: "upsert",
    data: {
      tracks,
      quietTime,
      theme,
      avatar,
      notifications,
      wearing: useWardrobe.getState().wearing,
      prayerSettings: usePrayer.getState().settings,
      askedNotifications,
      offeredWidget: offeredWidget ?? false,
      personalWordOptIn: personalWord,
      updatedAt: useOutbox.getState().prefsUpdatedAt,
    },
  };
}

// fill in a queued change just before it is sent
export function resolveChange(change: Change): Change {
  return change.type === "preferences" ? preferencesChange() : change;
}

// move any time in a change that is ahead of the server back to the server's now
export function restamp(change: Change, serverNow: number): Change {
  const now = new Date(serverNow).toISOString();
  const data: Data = {};
  for (const [k, v] of Object.entries(change.data)) {
    const ahead = typeof v === "string" && /^\d{4}-\d\d-\d\dT/.test(v) && Date.parse(v) > serverNow;
    data[k] = ahead ? now : v;
  }
  if (change.type === "preferences") useOutbox.setState({ prefsUpdatedAt: now });
  return { ...change, data };
}

// undo a local tick or grace day the server refused for good
export function undoRefused(change: Change) {
  const d = change.data as { localDate?: string; track?: TrackId };
  if (change.type === "dayTrack" && d.localDate && d.track) {
    useProgress.setState((s) => ({
      done: { ...s.done, [d.localDate!]: (s.done[d.localDate!] ?? []).filter((t) => t !== d.track) },
    }));
  }
  if (change.type === "graceDay" && d.localDate) {
    useProgress.setState((s) => ({ graceUsed: s.graceUsed.filter((g) => g !== d.localDate) }));
  }
}

// noon on a day, or now if that is later
function noonOf(day: string) {
  const noon = new Date(`${day}T12:00:00`).getTime();
  return new Date(Math.min(noon, Date.now())).toISOString();
}

// give old sessions an id and a finish time, saved, so a retried upload sends the same rows
function stampOldSessions() {
  usePrayer.setState((s) => ({
    sessions: s.sessions.map((x) => (x.id && x.finishedAt ? x : { ...x, id: x.id ?? newId(), finishedAt: x.finishedAt ?? noonOf(x.date) })),
  }));
}

// a prayer point as a change
const pointChange = (p: PrayerPoint): Change => ({
  type: "prayerPoint",
  op: "upsert",
  data: {
    id: p.id,
    text: p.text,
    verses: p.verses,
    createdAt: p.createdAt,
    answeredAt: p.answeredAt ?? null,
    testimony: p.testimony ?? null,
    updatedAt: p.updatedAt ?? p.createdAt ?? new Date().toISOString(),
  },
});

// a prayer session as a change
const sessionChange = (x: PrayerSession): Change => ({
  type: "prayerSession",
  op: "upsert",
  data: {
    id: x.id,
    date: x.date,
    minutes: x.minutes,
    points: x.points,
    note: x.note,
    pointIds: x.pointIds,
    startedAt: x.startedAt,
    finishedAt: x.finishedAt,
  },
});

// everything on the phone as changes, in the order the first upload needs
export function localHistory(): { changes: Change[]; hasHistory: boolean } {
  stampOldSessions();
  const now = new Date().toISOString();
  const { done, graceUsed } = useProgress.getState();
  const { read, current, currentUpdatedAt, highlights, bookmarks } = useBible.getState();
  const { watched, positions, progressAt, notes } = useSermons.getState();
  const { started, activeId } = usePlans.getState();
  const { points, sessions } = usePrayer.getState();

  const dated: { day: string; change: Change }[] = [];
  for (const [day, tracks] of Object.entries(done)) {
    for (const track of tracks) dated.push({ day, change: { type: "dayTrack", op: "upsert", data: { localDate: day, track } } });
  }
  for (const day of graceUsed) dated.push({ day, change: { type: "graceDay", op: "upsert", data: { localDate: day } } });
  for (const x of sessions) dated.push({ day: x.date, change: sessionChange(x) });
  dated.sort((a, b) => a.day.localeCompare(b.day));

  const rest: Change[] = [];
  for (const [book, chapters] of Object.entries(read)) {
    for (const chapter of chapters) rest.push({ type: "chapterRead", op: "upsert", data: { book, chapter } });
  }
  if (currentUpdatedAt) {
    rest.push({ type: "biblePosition", op: "upsert", data: { book: current.book, chapter: current.chapter, updatedAt: currentUpdatedAt } });
  }
  for (const h of highlights) rest.push({ type: "highlight", op: "upsert", data: { ...h } });
  for (const b of bookmarks) rest.push({ type: "bookmark", op: "upsert", data: { ...b } });
  for (const [planId, p] of Object.entries(started)) {
    rest.push({
      type: "planProgress",
      op: "upsert",
      data: { planId, startedAt: p.startedAt, done: p.done, active: activeId === planId, updatedAt: p.updatedAt ?? p.startedAt },
    });
  }
  for (const id of new Set([...Object.keys(watched), ...Object.keys(positions)])) {
    rest.push({
      type: "sermonProgress",
      op: "upsert",
      data: { sermonId: id, watchedAt: watched[id] ?? null, positionSec: positions[id] ?? 0, updatedAt: progressAt[id] ?? watched[id] ?? now },
    });
  }
  for (const [id, note] of Object.entries(notes)) rest.push({ type: "sermonNote", op: "upsert", data: { sermonId: id, ...note } });
  for (const days of useMilestones.getState().shown) rest.push({ type: "milestone", op: "upsert", data: { days } });

  const history = [...points.map(pointChange), ...dated.map((d) => d.change), ...rest];
  return { changes: [preferencesChange(), ...history], hasHistory: history.length > 0 };
}

type Drafts = {
  done: Record<string, TrackId[]>;
  graceUsed: string[];
  shown: number[];
  read: Record<string, number[]>;
  current: { book: string; chapter: number } | null;
  currentUpdatedAt?: string;
  highlights: ReturnType<typeof useBible.getState>["highlights"];
  bookmarks: ReturnType<typeof useBible.getState>["bookmarks"];
  watched: Record<string, string>;
  positions: Record<string, number>;
  progressAt: Record<string, string>;
  notes: ReturnType<typeof useSermons.getState>["notes"];
  started: Record<string, PlanProgress>;
  activeId: string | null;
  points: PrayerPoint[];
  sessions: PrayerSession[];
  preferences: Data | null;
};

// copies of the synced store data to change in one go
function drafts(): Drafts {
  const p = useProgress.getState();
  const b = useBible.getState();
  const s = useSermons.getState();
  const pl = usePlans.getState();
  const pr = usePrayer.getState();
  return {
    done: { ...p.done },
    graceUsed: [...p.graceUsed],
    shown: [...useMilestones.getState().shown],
    read: { ...b.read },
    current: null,
    highlights: [...b.highlights],
    bookmarks: [...b.bookmarks],
    watched: { ...s.watched },
    positions: { ...s.positions },
    progressAt: { ...s.progressAt },
    notes: { ...s.notes },
    started: { ...pl.started },
    activeId: pl.activeId,
    points: [...pr.points],
    sessions: [...pr.sessions],
    preferences: null,
  };
}

// true if two rows point at the same verse
const sameVerse = (a: Data, b: { book: string; chapter: number; verse: number }) =>
  a.book === b.book && a.chapter === b.chapter && a.verse === b.verse;

// write one pulled change into the drafts
function applyOne(d: Drafts, { type, op, data }: Change) {
  const x = data as Record<string, never>;
  switch (type) {
    case "dayTrack": {
      const day: TrackId[] = d.done[x.localDate] ?? [];
      if (!day.includes(x.track)) d.done[x.localDate] = [...day, x.track];
      return;
    }
    case "graceDay":
      if (!d.graceUsed.includes(x.localDate)) d.graceUsed.push(x.localDate);
      return;
    case "milestone":
      if (!d.shown.includes(x.days)) d.shown.push(x.days);
      return;
    case "chapterRead": {
      const chapters: number[] = d.read[x.book] ?? [];
      if (!chapters.includes(x.chapter)) d.read[x.book] = [...chapters, x.chapter].sort((a, b) => a - b);
      return;
    }
    case "biblePosition":
      d.current = { book: x.book, chapter: x.chapter };
      d.currentUpdatedAt = x.updatedAt;
      return;
    case "highlight":
      d.highlights = d.highlights.filter((h) => !sameVerse(data, h));
      if (op === "upsert") {
        d.highlights.unshift({ book: x.book, chapter: x.chapter, verse: x.verse, color: x.color as HighlightColor, at: x.at });
      }
      return;
    case "bookmark":
      d.bookmarks = d.bookmarks.filter((h) => !sameVerse(data, h));
      if (op === "upsert") d.bookmarks.unshift({ book: x.book, chapter: x.chapter, verse: x.verse, at: x.at });
      return;
    case "sermonProgress":
      if (x.watchedAt) d.watched[x.sermonId] = x.watchedAt;
      else delete d.watched[x.sermonId];
      d.positions[x.sermonId] = x.positionSec ?? 0;
      d.progressAt[x.sermonId] = x.updatedAt;
      return;
    case "sermonNote":
      if (op === "delete") delete d.notes[x.sermonId];
      else d.notes[x.sermonId] = { stoodOut: x.stoodOut ?? "", verses: x.verses ?? [], action: x.action ?? "", updatedAt: x.updatedAt };
      return;
    case "planProgress":
      if (op === "delete") {
        delete d.started[x.planId];
        if (d.activeId === x.planId) d.activeId = Object.keys(d.started)[0] ?? null;
        return;
      }
      d.started[x.planId] = { startedAt: x.startedAt, done: x.done, updatedAt: x.updatedAt };
      if (x.active) d.activeId = x.planId;
      else if (d.activeId === x.planId) d.activeId = null;
      return;
    case "prayerPoint": {
      d.points = d.points.filter((p) => p.id !== x.id);
      if (op === "upsert") {
        d.points.push({
          id: x.id,
          text: x.text,
          verses: x.verses ?? [],
          createdAt: x.createdAt,
          answeredAt: x.answeredAt ?? undefined,
          testimony: x.testimony ?? undefined,
          updatedAt: x.updatedAt,
        });
      }
      return;
    }
    case "prayerSession": {
      const session: PrayerSession = {
        id: x.id,
        date: x.date,
        minutes: x.minutes,
        points: x.points,
        note: x.note ?? "",
        pointIds: x.pointIds,
        startedAt: x.startedAt,
        finishedAt: x.finishedAt ?? undefined,
      };
      const i = d.sessions.findIndex((s) => s.id === x.id);
      if (i === -1) d.sessions.push(session);
      else d.sessions[i] = session;
      return;
    }
    case "preferences":
      d.preferences = data;
      return;
  }
}

// drop rows a full pull didn't return, except ones still waiting to go up
function removeUnseen(d: Drafts, seen: Set<string>, waiting: Set<string>) {
  const keep = (key: string) => seen.has(key) || waiting.has(key);
  for (const [day, tracks] of Object.entries(d.done)) {
    d.done[day] = tracks.filter((t) => keep(`dayTrack:${day}:${t}`));
  }
  d.graceUsed = d.graceUsed.filter((day) => keep(`graceDay:${day}`));
  d.shown = d.shown.filter((days) => keep(`milestone:${days}`));
  for (const [book, chapters] of Object.entries(d.read)) {
    d.read[book] = chapters.filter((c) => keep(`chapterRead:${book}.${c}`));
  }
  d.highlights = d.highlights.filter((h) => keep(`highlight:${h.book}.${h.chapter}.${h.verse}`));
  d.bookmarks = d.bookmarks.filter((h) => keep(`bookmark:${h.book}.${h.chapter}.${h.verse}`));
  for (const id of Object.keys({ ...d.watched, ...d.positions })) {
    if (keep(`sermonProgress:${id}`)) continue;
    delete d.watched[id];
    delete d.positions[id];
    delete d.progressAt[id];
  }
  for (const id of Object.keys(d.notes)) if (!keep(`sermonNote:${id}`)) delete d.notes[id];
  for (const id of Object.keys(d.started)) if (!keep(`planProgress:${id}`)) delete d.started[id];
  if (d.activeId && !d.started[d.activeId]) d.activeId = Object.keys(d.started)[0] ?? null;
  d.points = d.points.filter((p) => keep(`prayerPoint:${p.id}`));
  d.sessions = d.sessions.filter((s) => !s.id || keep(`prayerSession:${s.id}`));
}

// save the drafts back into the stores, without queueing anything
function commit(d: Drafts) {
  useProgress.setState({ done: d.done, graceUsed: d.graceUsed });
  useMilestones.setState({ shown: d.shown.filter(isMilestone) });
  useBible.setState({
    read: d.read,
    highlights: d.highlights,
    bookmarks: d.bookmarks,
    ...(d.current ? { current: d.current, currentUpdatedAt: d.currentUpdatedAt } : {}),
  });
  useSermons.setState({ watched: d.watched, positions: d.positions, progressAt: d.progressAt, notes: d.notes });
  usePlans.setState({ started: d.started, activeId: d.activeId });
  usePrayer.setState({ points: d.points, sessions: d.sessions });
  if (d.preferences) applyPreferences(d.preferences);
}

// write the pulled preferences row into each store
function applyPreferences(x: Data) {
  const p = x as {
    tracks: TrackId[];
    quietTime: QuietTimeId;
    theme: ThemeChoice;
    avatar: AvatarStyle;
    notifications: { dailyReminder: boolean; streakAlerts: boolean; circleActivity: boolean; announcements?: boolean };
    wearing: string[];
    prayerSettings: ReturnType<typeof usePrayer.getState>["settings"];
    askedNotifications: boolean;
    offeredWidget: boolean;
    personalWordOptIn?: boolean;
    updatedAt: string;
  };
  usePreferences.setState({ tracks: p.tracks, quietTime: p.quietTime });
  const { dailyReminder, streakAlerts, circleActivity, announcements = true } = p.notifications;
  colorScheme.set(p.theme);
  useSettings.setState({
    theme: p.theme,
    avatar: p.avatar,
    notifications: { dailyReminder, streakAlerts, circleActivity, announcements },
    personalWord: p.personalWordOptIn ?? true,
  });
  useWardrobe.setState({ wearing: p.wearing as WardrobeItemId[] });
  usePrayer.setState({ settings: p.prayerSettings });
  useMilestones.setState({ askedNotifications: p.askedNotifications, offeredWidget: p.offeredWidget });
  useOutbox.setState({ prefsUpdatedAt: p.updatedAt });
}

// apply a page of pulled changes, skipping rows the phone is still sending
export function applyPulled(changes: Change[], seen?: Set<string>) {
  const waiting = new Set(useOutbox.getState().entries.map((e) => e.key));
  const d = drafts();
  const inbox: ServerInboxItem[] = [];
  for (const change of changes) {
    const key = changeKey(change);
    seen?.add(key);
    if (waiting.has(key)) continue;
    if (change.type === "inboxItem") inbox.push(change.data as ServerInboxItem);
    else applyOne(d, change);
  }
  commit(d);
  mergeServerItems(inbox);
}

// after a full pull, remove local rows the server no longer has
export function dropUnseen(seen: Set<string>) {
  const waiting = new Set(useOutbox.getState().entries.map((e) => e.key));
  const d = drafts();
  removeUnseen(d, seen, waiting);
  commit(d);
  useInbox.setState((s) => ({ items: s.items.filter((n) => seen.has(`inboxItem:${n.id}`) || waiting.has(`inboxItem:${n.id}`)) }));
}
