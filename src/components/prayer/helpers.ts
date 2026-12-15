import { router } from "expo-router";

import { BOOKS } from "@/data/bible-books";
import { chapterName, getVerse } from "@/lib/bible";
import type { PrayerPoint, PrayerSession } from "@/stores/prayer";

export type ParsedRef = { book: string; chapter: number; verse: number; endVerse?: number };

// finds a book by name or short form
function findBook(name: string) {
  const q = name.trim().toLowerCase().replace(/\.$/, "");
  if (!q) return undefined;
  if (q === "psalm") return BOOKS.find((b) => b.id === "PSA");
  return (
    BOOKS.find((b) => b.name.toLowerCase() === q) ??
    BOOKS.find((b) => b.name.toLowerCase().startsWith(q) || b.id.toLowerCase() === q)
  );
}

// parses a verse reference
export function parseRef(ref: string): ParsedRef | undefined {
  const match = ref.trim().match(/^(.+?)\s+(\d+):(\d+)(?:\s*[-–]\s*(\d+))?$/);
  if (!match) return undefined;
  const book = findBook(match[1]);
  if (!book) return undefined;
  const chapter = Number(match[2]);
  const verse = Number(match[3]);
  const endVerse = match[4] ? Number(match[4]) : undefined;
  if (!getVerse({ book: book.id, chapter, verse })) return undefined;
  return { book: book.id, chapter, verse, endVerse: endVerse && endVerse > verse ? endVerse : undefined };
}

// display name for a reference
export const refName = (r: ParsedRef) =>
  `${chapterName(r)}:${r.verse}${r.endVerse ? `–${r.endVerse}` : ""}`;

// kjv text for a reference
export function refText(r: ParsedRef) {
  const verses: string[] = [];
  for (let v = r.verse; v <= (r.endVerse ?? r.verse); v++) {
    const text = getVerse({ book: r.book, chapter: r.chapter, verse: v });
    if (text) verses.push(text);
  }
  return verses.join(" ");
}

// opens the reader at a reference
export const openRef = (r: ParsedRef) =>
  router.push({
    pathname: "/bible/[book]/[chapter]",
    params: { book: r.book, chapter: r.chapter, verse: r.verse },
  });

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// date like 9 dec
export const shortDate = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
// date like wed, 9 dec
export const dayDate = (d: Date) => `${WEEKDAYS[d.getDay()]}, ${shortDate(d)}`;

// session day as a local date
export function sessionDate(s: PrayerSession) {
  const [y, m, d] = s.date.split("-").map(Number);
  return new Date(y, m - 1, d);
}

// when a prayer point was added
export function createdDate(p: PrayerPoint) {
  if (p.createdAt) return new Date(p.createdAt);
  const fromId = Number(p.id);
  return Number.isFinite(fromId) && fromId > 1e12 ? new Date(fromId) : undefined;
}

// how many sessions included this point
export const timesPrayed = (p: PrayerPoint, sessions: PrayerSession[]) =>
  sessions.filter((s) => s.pointIds?.includes(p.id)).length;

// subtitle for a prayer point
export function pointSubtitle(p: PrayerPoint, sessions: PrayerSession[]) {
  const times = timesPrayed(p, sessions);
  if (times > 0) return `Prayed ${times} ${times === 1 ? "time" : "times"}`;
  const created = createdDate(p);
  return created ? `Since ${shortDate(created)}` : "Not prayed yet";
}

// whole days between two dates
export function daysBetween(from: Date, to: Date) {
  return Math.max(1, Math.round((to.getTime() - from.getTime()) / 86_400_000));
}
