import { useMutation, useQuery } from "@tanstack/react-query";

import { api } from "@/api/axiosinstance";
import { sync } from "@/api/sync";
import { isApiError } from "@/lib/apiMessage";
import { dayKey } from "@/lib/dates";
import { verseOfTheDay, type DailyVerse } from "@/lib/verse-of-the-day";
import { useAuth } from "@/stores/auth";
import { useOutbox } from "@/stores/outbox";
import { useSettings } from "@/stores/settings";
import { useWord, type Word } from "@/stores/word";

export type WordFeedback = "spoke_to_me" | "saved" | "shared" | "skipped";

export const wordKeys = {
  day: (date: string, personal: boolean) => ["word", date, personal] as const,
};

// load the server's verse for a day and keep it
async function fetchWord(date: string): Promise<Word | null> {
  if (useOutbox.getState().entries.some((e) => e.key === "preferences:preferences")) await sync();
  try {
    const word = await api.get<Word>("/me/word-of-the-day", { date });
    useWord.getState().putWord(word);
    return word;
  } catch (error) {
    if (isApiError(error, "WORD_NOT_AVAILABLE")) return null;
    if (!isApiError(error, "WORD_DATE_OUT_OF_RANGE")) throw error;
    const word = await api.get<Word>("/me/word-of-the-day");
    useWord.getState().putWord(word);
    return word;
  }
}

// today's verse: the server's personal pick, or the bundled one offline
export function useWordOfTheDay(date = new Date()): DailyVerse {
  const key = dayKey(date);
  const signedIn = useAuth((s) => s.user !== null);
  const personal = useSettings((s) => s.personalWord);
  useQuery({
    queryKey: wordKeys.day(key, personal),
    queryFn: () => fetchWord(key),
    enabled: signedIn,
    staleTime: 60 * 60_000,
  });
  const word = useWord((s) => s.words[key]);
  if (!word) return verseOfTheDay(date);
  const { text, ref, book, chapter, verse, thought, translation, reason, verseId } = word;
  return { text, ref, book, chapter, verse, thought, translation, reason, verseId };
}

// tell the server how the day's verse landed, fire and forget
export function useWordFeedback() {
  const mutation = useMutation({
    mutationFn: (body: { verseId: string; kind: WordFeedback }) =>
      api.post("/me/word-of-the-day/feedback", body),
  });
  return (verseId: string | null, kind: WordFeedback) => {
    if (verseId) mutation.mutate({ verseId, kind });
  };
}
