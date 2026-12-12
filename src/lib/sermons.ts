import data from "@/data/sermons.json";
import { formatMinutes } from "@/lib/duration";

export type TopicId = "faith" | "prayer" | "purpose" | "family" | "finance" | "purity";

export type Sermon = {
  /** The YouTube video id. */
  id: string;
  title: string;
  /** Length in seconds. */
  duration: number;
  preacher?: string;
  /** Conference or multi-part series this sermon belongs to, if any. */
  series?: string;
  part?: number;
  topic?: TopicId;
};

export type Series = { id: string; title: string; sermons: Sermon[] };

/** What the series screen shows: a real series, one topic, or the whole playlist. */
export type Collection = {
  kind: "series" | "topic" | "all";
  title: string;
  overline: string;
  subtitle: string;
  sermons: Sermon[];
};

// The playlist, newest first (same order as on YouTube).
export const SERMONS = data.sermons as Sermon[];
export const PLAYLIST_URL = `https://www.youtube.com/playlist?list=${data.playlistId}`;

/** The six topic tiles in Figma 4.1, in grid order. */
export const TOPICS: { id: TopicId; label: string }[] = [
  { id: "faith", label: "Faith" },
  { id: "prayer", label: "Prayer" },
  { id: "purpose", label: "Purpose" },
  { id: "family", label: "Family" },
  { id: "finance", label: "Finance" },
  { id: "purity", label: "Purity" },
];

export function getSermon(id: string | undefined) {
  return SERMONS.find((s) => s.id === id);
}

export function topicLabel(id: TopicId | undefined) {
  return TOPICS.find((t) => t.id === id)?.label;
}

export const thumbnailUrl = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const youtubeUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;

/** 2676 seconds → "45 min", 4381 → "1 h 13 min" */
export function sermonLength(seconds: number) {
  return formatMinutes(Math.max(1, Math.round(seconds / 60)));
}

/** "Faith Conference Abuja" → "faith-conference-abuja", used in the URL /sermons/series/<id>. */
const slug = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/**
 * Sermons grouped by series. The playlist is newest first, so we reverse it to get the
 * order they were preached in, then put numbered parts in order (Part 1, Part 2...).
 */
export const SERIES: Series[] = (() => {
  const byTitle = new Map<string, Sermon[]>();
  for (const s of [...SERMONS].reverse()) {
    if (!s.series) continue;
    byTitle.set(s.series, [...(byTitle.get(s.series) ?? []), s]);
  }
  return [...byTitle].map(([title, sermons]) => ({
    id: slug(title),
    title,
    // Sermons without a part number keep their place (sort is stable).
    sermons: [...sermons].sort((a, b) => (a.part ?? 0) - (b.part ?? 0)),
  }));
})();

export function sermonsInTopic(topic: TopicId) {
  return SERMONS.filter((s) => s.topic === topic);
}

/** Turns the id in /sermons/series/<id> into what that screen should show. */
export function getCollection(id: string | undefined): Collection | undefined {
  if (id === "all") {
    return {
      kind: "all",
      title: "All sermons",
      overline: `${SERMONS.length} sermons · Newest first`,
      subtitle: "Emmanuel Iren Live on YouTube",
      sermons: SERMONS,
    };
  }
  const topic = TOPICS.find((t) => `topic-${t.id}` === id);
  if (topic) {
    const sermons = sermonsInTopic(topic.id);
    return {
      kind: "topic",
      title: topic.label,
      overline: `Topic · ${sermons.length} sermons`,
      subtitle: "Newest first",
      sermons,
    };
  }
  const series = SERIES.find((s) => s.id === id);
  if (series) {
    const preacher = series.sermons[0].preacher;
    return {
      kind: "series",
      title: series.title,
      overline: [`${series.sermons.length}-part series`, preacher].filter(Boolean).join(" · "),
      subtitle: `${sermonLength(series.sermons.reduce((sum, s) => sum + s.duration, 0))} in total`,
      sermons: series.sermons,
    };
  }
  return undefined;
}

export function seriesOf(sermon: Sermon) {
  return SERIES.find((s) => s.title === sermon.series);
}

/** The sermon before and after this one: within its series if it has one, otherwise in the playlist. */
export function neighbours(sermon: Sermon) {
  const list = seriesOf(sermon)?.sermons ?? SERMONS;
  const i = list.findIndex((s) => s.id === sermon.id);
  return { previous: list[i - 1] as Sermon | undefined, next: list[i + 1] as Sermon | undefined };
}

/**
 * Today's sermon: walks through the playlist one sermon per day, so everyone gets the same
 * sermon on the same day and it does not change after you watch it.
 */
export function todaysSermon(date = new Date()) {
  const days = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return SERMONS[days % SERMONS.length];
}

/** Case-insensitive match on title, preacher or series. */
export function searchSermons(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return SERMONS.filter((s) =>
    [s.title, s.preacher, s.series, topicLabel(s.topic)].some((field) => field?.toLowerCase().includes(q)),
  );
}

export const sermonHref = (id: string) => `/sermons/${id}` as const;
export const notesHref = (id: string) => `/sermons/${id}/notes` as const;
export const collectionHref = (id: string) => `/sermons/series/${id}` as const;
