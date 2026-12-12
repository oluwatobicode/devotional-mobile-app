import { router } from "expo-router";

import { BOOKS } from "@/data/bible-books";
import { chapterName, getVerse } from "@/lib/bible";
import type { PrayerPoint, PrayerSession } from "@/stores/prayer";

// ── Verse references ─────────────────────────────────────────────────────────
// Prayer points store verses as display text, e.g. "Philippians 4:6–7".
// These helpers turn that text back into a book code, chapter and verses.

export type ParsedRef = { book: string; chapter: number; verse: number; endVerse?: number };

/** Finds a book by its name ("Philippians"), a short form ("Phil") or "Psalm". */
function findBook(name: string) {
  const q = name.trim().toLowerCase().replace(/\.$/, "");
  if (!q) return undefined;
  if (q === "psalm") return BOOKS.find((b) => b.id === "PSA");
  return (
    BOOKS.find((b) => b.name.toLowerCase() === q) ??
    BOOKS.find((b) => b.name.toLowerCase().startsWith(q) || b.id.toLowerCase() === q)
  );
}

/** "Philippians 4:6–7" → { book: "PHP", chapter: 4, verse: 6, endVerse: 7 }. Undefined if not a real verse. */
export function parseRef(ref: string): ParsedRef | undefined {
  const match = ref.trim().match(/^(.+?)\s+(\d+):(\d+)(?:\s*[-–]\s*(\d+))?$/);
  if (!match) return undefined;
  const book = findBook(match[1]);
  if (!book) return undefined;
  const chapter = Number(match[2]);
  const verse = Number(match[3]);
  const endVerse = match[4] ? Number(match[4]) : undefined;
  // Check the verse really exists in the KJV.
  if (!getVerse({ book: book.id, chapter, verse })) return undefined;
  return { book: book.id, chapter, verse, endVerse: endVerse && endVerse > verse ? endVerse : undefined };
}

/** The tidy display name, e.g. "phil 4:6-7" → "Philippians 4:6–7". */
export const refName = (r: ParsedRef) =>
  `${chapterName(r)}:${r.verse}${r.endVerse ? `–${r.endVerse}` : ""}`;

/** The KJV text of a reference, verses joined with spaces. */
export function refText(r: ParsedRef) {
  const verses: string[] = [];
  for (let v = r.verse; v <= (r.endVerse ?? r.verse); v++) {
    const text = getVerse({ book: r.book, chapter: r.chapter, verse: v });
    if (text) verses.push(text);
  }
  return verses.join(" ");
}

/** Opens the Bible reader at this verse (the reader scrolls to the `verse` param). */
export const openRef = (r: ParsedRef) =>
  router.push({
    pathname: "/bible/[book]/[chapter]",
    params: { book: r.book, chapter: r.chapter, verse: r.verse },
  });

// ── Dates ────────────────────────────────────────────────────────────────────

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "9 Dec" */
export const shortDate = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
/** "Wed, 9 Dec" */
export const dayDate = (d: Date) => `${WEEKDAYS[d.getDay()]}, ${shortDate(d)}`;

/** Sessions save their day as "2026-12-09". This reads it as a local date (not UTC). */
export function sessionDate(s: PrayerSession) {
  const [y, m, d] = s.date.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** When the point was added. Older points have no createdAt; their id is often Date.now(). */
export function createdDate(p: PrayerPoint) {
  if (p.createdAt) return new Date(p.createdAt);
  const fromId = Number(p.id);
  return Number.isFinite(fromId) && fromId > 1e12 ? new Date(fromId) : undefined;
}

/** How many prayer sessions this point was part of. */
export const timesPrayed = (p: PrayerPoint, sessions: PrayerSession[]) =>
  sessions.filter((s) => s.pointIds?.includes(p.id)).length;

/** "Prayed 6 times", or "Since 28 Nov" for a point not prayed yet. */
export function pointSubtitle(p: PrayerPoint, sessions: PrayerSession[]) {
  const times = timesPrayed(p, sessions);
  if (times > 0) return `Prayed ${times} ${times === 1 ? "time" : "times"}`;
  const created = createdDate(p);
  return created ? `Since ${shortDate(created)}` : "Not prayed yet";
}

/** Whole days between two dates (at least 1), e.g. for "Prayed for 19 days". */
export function daysBetween(from: Date, to: Date) {
  return Math.max(1, Math.round((to.getTime() - from.getTime()) / 86_400_000));
}
