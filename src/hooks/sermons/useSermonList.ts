import { useQuery } from "@tanstack/react-query";

import { api, axiosInstance } from "@/api/axiosinstance";
import { dayKey } from "@/lib/dates";
import { isApiError } from "@/lib/apiMessage";
import { cycleSermon, playlistUrl, type Sermon } from "@/lib/sermons";
import { useSermonCatalog } from "@/stores/sermon-catalog";
import type { ApiEnvelope } from "@/types/api";

type SermonListResponse = { playlistId: string; sermons: Sermon[] };

export const sermonKeys = {
  list: ["sermons", "list"] as const,
  today: (date: string) => ["sermons", "today", date] as const,
};

// load the sermon list, skipped when it hasn't changed
async function fetchSermons(): Promise<Sermon[]> {
  const { etag, setCatalog } = useSermonCatalog.getState();
  const res = await axiosInstance.get<ApiEnvelope<SermonListResponse>>("/sermons", {
    headers: etag ? { "If-None-Match": etag } : undefined,
    validateStatus: (status) => (status >= 200 && status < 300) || status === 304,
  });
  if (res.status === 200) {
    const { playlistId, sermons } = res.data.data;
    setCatalog(playlistId, sermons, (res.headers.etag as string | undefined) ?? null);
  }
  return useSermonCatalog.getState().sermons;
}

// all sermons, newest first
export function useSermonList() {
  useQuery({
    queryKey: sermonKeys.list,
    queryFn: fetchSermons,
    staleTime: 5 * 60_000,
  });
  const sermons = useSermonCatalog((s) => s.sermons);
  const playlistId = useSermonCatalog((s) => s.playlistId);
  return { sermons, playlistUrl: playlistUrl(playlistId) };
}

// load the sermon picked for a day
async function fetchToday(date: string): Promise<Sermon | null> {
  try {
    const sermon = await api.get<Sermon>("/sermons/today", { date });
    useSermonCatalog.getState().setToday(date, sermon);
    return sermon;
  } catch (error) {
    if (isApiError(error, "SERMON_NOT_FOUND")) return null;
    throw error;
  }
}

// today's sermon, falling back to the daily cycle offline
export function useTodaysSermon(date = new Date()) {
  const key = dayKey(date);
  const { sermons } = useSermonList();
  useQuery({
    queryKey: sermonKeys.today(key),
    queryFn: () => fetchToday(key),
    staleTime: 5 * 60_000,
  });
  const today = useSermonCatalog((s) => s.today);
  return today?.date === key ? today.sermon : cycleSermon(sermons, date);
}
