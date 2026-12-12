import suggestions from "@/data/verse-suggestions.json";

/**
 * Pretend AI: finds a verse for a prayer point by looking for keywords.
 * Later this can call the real API instead; the screens will not need to change.
 */
export function suggestVerse(text: string): string | null {
  const words = text.toLowerCase();
  const match = suggestions.find((s) => s.keywords.some((k) => words.includes(k)));
  return match?.ref ?? null;
}
