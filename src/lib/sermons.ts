import { dayKey } from "@/lib/dates";
import { formatMinutes } from "@/lib/duration";
import { useSermonCatalog } from "@/stores/sermon-catalog";

export type TopicId = "faith" | "prayer" | "purpose" | "family" | "finance" | "purity";

export type Sermon = {
  id: string;
  title: string;
  duration: number;
  preacher?: string;
  series?: string;
  part?: number;
  topic?: TopicId;
  publishedAt?: string;
};

export type Series = { id: string; title: string; sermons: Sermon[] };

export type Collection = {
  kind: "series" | "topic" | "all";
  title: string;
  overline: string;
  subtitle: string;
  sermons: Sermon[];
};

export const playlistUrl = (playlistId: string) => `https://www.youtube.com/playlist?list=${playlistId}`;

export const TOPICS: { id: TopicId; label: string }[] = [
  { id: "faith", label: "Faith" },
  { id: "prayer", label: "Prayer" },
  { id: "purpose", label: "Purpose" },
  { id: "family", label: "Family" },
  { id: "finance", label: "Finance" },
  { id: "purity", label: "Purity" },
];

// find a sermon by id
export function getSermon(sermons: Sermon[], id: string | undefined) {
  return sermons.find((s) => s.id === id);
}

// label for a topic id
export function topicLabel(id: TopicId | undefined) {
  return TOPICS.find((t) => t.id === id)?.label;
}

export const thumbnailUrl = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const youtubeUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;

// sermon length like "45 min"
export function sermonLength(seconds: number) {
  return formatMinutes(Math.max(1, Math.round(seconds / 60)));
}

// title as a url slug
const slug = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

// sermons grouped into series, oldest series first
export function seriesList(sermons: Sermon[]): Series[] {
  const byTitle = new Map<string, Sermon[]>();
  for (const s of [...sermons].reverse()) {
    if (!s.series) continue;
    byTitle.set(s.series, [...(byTitle.get(s.series) ?? []), s]);
  }
  return [...byTitle].map(([title, sermons]) => ({
    id: slug(title),
    title,
    sermons: [...sermons].sort((a, b) => (a.part ?? 0) - (b.part ?? 0)),
  }));
}

// sermons in a topic
export function sermonsInTopic(sermons: Sermon[], topic: TopicId) {
  return sermons.filter((s) => s.topic === topic);
}

// series, topic or full playlist for an id
export function getCollection(sermons: Sermon[], id: string | undefined): Collection | undefined {
  if (id === "all") {
    return {
      kind: "all",
      title: "All sermons",
      overline: `${sermons.length} sermons · Newest first`,
      subtitle: "Emmanuel Iren Live on YouTube",
      sermons,
    };
  }
  const topic = TOPICS.find((t) => `topic-${t.id}` === id);
  if (topic) {
    const inTopic = sermonsInTopic(sermons, topic.id);
    return {
      kind: "topic",
      title: topic.label,
      overline: `Topic · ${inTopic.length} sermons`,
      subtitle: "Newest first",
      sermons: inTopic,
    };
  }
  const series = seriesList(sermons).find((s) => s.id === id);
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

// series a sermon belongs to
export function seriesOf(sermons: Sermon[], sermon: Sermon) {
  return seriesList(sermons).find((s) => s.title === sermon.series);
}

// previous and next sermon
export function neighbours(sermons: Sermon[], sermon: Sermon) {
  const list = seriesOf(sermons, sermon)?.sermons ?? sermons;
  const i = list.findIndex((s) => s.id === sermon.id);
  return { previous: list[i - 1] as Sermon | undefined, next: list[i + 1] as Sermon | undefined };
}

// one sermon per day, cycling through the list
export function cycleSermon(sermons: Sermon[], date = new Date()) {
  const days = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return sermons[days % sermons.length];
}

// today's sermon from the saved list, for code outside react
export function todaysSermon(date = new Date()) {
  const { sermons, today } = useSermonCatalog.getState();
  if (today?.date === dayKey(date)) return today.sermon;
  return cycleSermon(sermons, date);
}

// search sermons by title, preacher or series
export function searchSermons(sermons: Sermon[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return sermons.filter((s) =>
    [s.title, s.preacher, s.series, topicLabel(s.topic)].some((field) => field?.toLowerCase().includes(q)),
  );
}

export const sermonHref = (id: string) => `/sermons/${id}` as const;
export const notesHref = (id: string) => `/sermons/${id}/notes` as const;
export const collectionHref = (id: string) => `/sermons/series/${id}` as const;
