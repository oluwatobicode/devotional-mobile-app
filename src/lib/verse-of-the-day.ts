import verses from "@/data/verses.json";
import { type VerseRef } from "@/lib/bible";
import { dayOfYear } from "@/lib/dates";

/** One entry of verses.json. `book` is a USFM code like "PHP"; `verse` is the first verse of the ref. */
export type DailyVerse = (typeof verses)[number];

/**
 * Today's verse. Picked by day of the year, so everyone sees the same verse on the same day
 * and it changes at midnight. Both the Today card and the Verse of the day screen call this,
 * so they always agree.
 *
 * Later this will come from the backend (GET /me/word-of-the-day); see docs/backend.md.
 */
export function verseOfTheDay(date = new Date()): DailyVerse {
  return verses[dayOfYear(date) % verses.length];
}

/** The book/chapter/verse part, e.g. to bookmark it or open the reader. */
export function verseRefOf(v: DailyVerse): VerseRef {
  return { book: v.book, chapter: v.chapter, verse: v.verse };
}
