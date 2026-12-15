import verses from "@/data/verses.json";
import { type VerseRef } from "@/lib/bible";
import { dayOfYear } from "@/lib/dates";

export type DailyVerse = (typeof verses)[number];

// today's verse, picked by day of the year
export function verseOfTheDay(date = new Date()): DailyVerse {
  return verses[dayOfYear(date) % verses.length];
}

// book, chapter and verse of a daily verse
export function verseRefOf(v: DailyVerse): VerseRef {
  return { book: v.book, chapter: v.chapter, verse: v.verse };
}
