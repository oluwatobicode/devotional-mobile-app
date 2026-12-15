import suggestions from "@/data/verse-suggestions.json";

// find a verse for a prayer point by keyword
export function suggestVerse(text: string): string | null {
  const words = text.toLowerCase();
  const match = suggestions.find((s) => s.keywords.some((k) => words.includes(k)));
  return match?.ref ?? null;
}
