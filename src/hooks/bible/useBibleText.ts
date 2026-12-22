import { useQuery } from "@tanstack/react-query";
import { Alert } from "react-native";

import { axiosInstance } from "@/api/axiosinstance";
import { isApiError } from "@/lib/apiMessage";
import { getChapter, type Position } from "@/lib/bible";
import { useAuth } from "@/stores/auth";
import { type BibleVersion, useBibleVersion } from "@/stores/bible-version";
import type { ApiEnvelope } from "@/types/api";

export type Translation = BibleVersion & { language: string; copyright: string };
export type ReaderVerse = { number: number; endNumber?: number; text: string };

type ChapterResponse = {
  translation: BibleVersion;
  book: string;
  chapter: number;
  reference: string;
  verses: ReaderVerse[];
  copyright: string;
};

type Fresh<T> = { value: T; freshUntil: number };

export const bibleKeys = {
  translations: ["bible", "translations"] as const,
  chapter: (id: number, book: string, chapter: number) => ["bible", "chapter", id, book, chapter] as const,
};

// how long the server lets us keep an answer, in ms
function maxAge(header: unknown) {
  const match = /max-age=(\d+)/.exec(String(header ?? ""));
  return match ? Number(match[1]) * 1000 : 0;
}

// get a bible route and note how long it may be kept
async function getFresh<T>(url: string): Promise<Fresh<T>> {
  const res = await axiosInstance.get<ApiEnvelope<T>>(url);
  return { value: res.data.data, freshUntil: Date.now() + maxAge(res.headers["cache-control"]) };
}

// time left before a kept answer must be fetched again
const keepFor = (data: Fresh<unknown> | undefined) => (data ? Math.max(0, data.freshUntil - Date.now()) : 0);

// translations from youversion, empty when they can't be loaded
export function useTranslations() {
  const signedIn = useAuth((s) => s.user !== null);
  const query = useQuery({
    queryKey: bibleKeys.translations,
    queryFn: () => getFresh<Translation[]>("/bible/translations"),
    enabled: signedIn,
    staleTime: (q) => keepFor(q.state.data),
  });
  return { translations: query.data?.value ?? [], isLoading: query.isLoading, failed: query.isError };
}

// load one chapter of a translation, falling back to kjv if it was withdrawn
async function fetchChapter(version: BibleVersion, pos: Position) {
  try {
    return await getFresh<ChapterResponse>(`/bible/${version.id}/${pos.book}/${pos.chapter}`);
  } catch (error) {
    if (isApiError(error, "TRANSLATION_NOT_FOUND")) {
      useBibleVersion.getState().setVersion(null);
      Alert.alert(`${version.abbreviation} isn't available any more`, "We've switched you back to the KJV.");
    }
    throw error;
  }
}

// verses of a chapter in the picked translation, or the bundled kjv
export function useChapterText(pos: Position) {
  const version = useBibleVersion((s) => s.version);
  const query = useQuery({
    queryKey: bibleKeys.chapter(version?.id ?? 0, pos.book, pos.chapter),
    queryFn: () => fetchChapter(version!, pos),
    enabled: version !== null,
    staleTime: (q) => keepFor(q.state.data),
    gcTime: 10 * 60_000,
    retry: false,
  });

  if (!version) {
    const kjv = getChapter(pos);
    return {
      verses: kjv?.map((text, i): ReaderVerse => ({ number: i + 1, text })),
      abbreviation: "KJV",
      copyright: null,
      isLoading: false,
      error: null,
      retry: () => undefined,
    };
  }
  return {
    verses: query.data?.value.verses,
    abbreviation: version.abbreviation,
    copyright: query.data?.value.copyright ?? null,
    isLoading: query.isLoading,
    error: query.error,
    retry: () => void query.refetch(),
  };
}
