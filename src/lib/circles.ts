import data from "@/data/circles.json";
import type { TrackId } from "@/data/types";
import { addDays, dayKey, weekOf } from "./dates";

// ---------------------------------------------------------------------------
// Shapes. A backend will send these later (see docs/backend.md, "Circles").
// ---------------------------------------------------------------------------

/** Circles are small and invite-only: a family, friends or a cell group, or two prayer partners. */
export type CircleType = "family" | "group" | "partner";
/** Doers do the daily challenge. Supporters cheer, nudge and pray without it. */
export type Role = "doer" | "supporter";
export type AvatarColor = "green" | "coral" | "teal" | "blue" | "rose" | "purple" | "prayer";

/** The signed-in user is always the member with this id. */
export const ME = "me";

export type Member = {
  id: string;
  /** Empty for "me": the name comes from the auth store. */
  name: string;
  color: AvatarColor;
  role: Role;
  /** Owner can delete the circle and remove people. Admin can remove people. */
  badge?: "owner" | "admin";
  /** Fake members only: did they finish today? For "me" the app reads the progress store. */
  doneToday: boolean;
  /** Grey line under the name on the board, e.g. "Prayed 45 min". */
  detail: string;
};

export type CircleChallenge = {
  id: string;
  /** Shown on the green header, e.g. "Family prayer altar". */
  label: string;
  /** e.g. "Pray 30 min daily" */
  rule: string;
  minutes?: number;
  /** Day 1 of the challenge, "YYYY-MM-DD". */
  startedOn: string;
  totalDays: number;
};

export type Testimony = {
  id: string;
  memberId: string;
  /** ISO date */
  date: string;
  /** The prayer that was answered, e.g. "Healing for Grandma". */
  answered: string;
  text: string;
  amens: number;
  /** Set when it came from one of your answered prayer points, so sharing again updates it. */
  pointId?: string;
};

/**
 * "Please pray for…" posted to a circle board. Any member of a circle can post one.
 * Later: GET /circles/:id/requests.
 */
export type CircleRequest = {
  id: string;
  /** Who asked. ME for your own requests. */
  memberId: string;
  text: string;
  /** ISO date it was posted. */
  createdAt: string;
  /** How many times members tapped "I prayed for this" (max once a day each). */
  prayedCount: number;
  /** The day ("YYYY-MM-DD") you last tapped "I prayed for this", so you can only tap once a day. */
  prayedByMe?: string;
  /** ISO date it was marked answered. No value = still waiting. */
  answeredAt?: string;
  /** Your own prayer point this request came from (Add prayer point → "Share with a circle"). */
  pointId?: string;
};

export type PartnerInfo = {
  partnerId: string;
  streak: number;
  focus: string;
  todayTracks: string[];
  /** Set when the partner covered a day you missed (Figma 6.8). */
  stoodInGap?: { note: string };
};

export type CircleNotify = { finishes: boolean; nudges: boolean; evening: boolean };

export type Circle = {
  id: string;
  name: string;
  type: CircleType;
  inviteCode: string;
  /** "YYYY-MM-DD": codes last 7 days. */
  inviteExpiresOn: string;
  maxMembers: number;
  standInGapPerWeek: number;
  challenge: CircleChallenge | null;
  members: Member[];
  testimonies: Testimony[];
  /** Prayer requests on the board. */
  requests: CircleRequest[];
  partner?: PartnerInfo;
  notify: CircleNotify;
};

// ---------------------------------------------------------------------------
// Fake data from src/data/circles.json
// ---------------------------------------------------------------------------

/** How a circle looks in circles.json: days are counted back from today. */
export type SeedCircle = (typeof data.circles)[number] | (typeof data.joinable)[number];

/** Turns a JSON circle into a real one, with dates worked out from today. */
export function fromSeed(seed: SeedCircle, today = new Date()): Circle {
  const s = seed as SeedCircle & {
    partner?: PartnerInfo;
    challenge: { id: string; label: string; rule: string; minutes?: number; day: number; totalDays: number } | null;
    testimonies: { id: string; memberId: string; daysAgo: number; answered: string; text: string; amens: number }[];
    requests?: SeedRequest[];
  };
  return {
    id: s.id,
    name: s.name,
    type: s.type as CircleType,
    inviteCode: s.inviteCode,
    inviteExpiresOn: dayKey(addDays(today, s.inviteDaysLeft)),
    maxMembers: s.maxMembers,
    standInGapPerWeek: s.standInGapPerWeek,
    challenge: s.challenge
      ? {
          id: s.challenge.id,
          label: s.challenge.label,
          rule: s.challenge.rule,
          minutes: s.challenge.minutes,
          startedOn: dayKey(addDays(today, 1 - s.challenge.day)),
          totalDays: s.challenge.totalDays,
        }
      : null,
    members: s.members.map((m) => ({ ...m, color: m.color as AvatarColor, role: m.role as Role }) as Member),
    testimonies: s.testimonies.map(({ daysAgo, ...t }) => ({
      ...t,
      date: addDays(today, -daysAgo).toISOString(),
    })),
    requests: (s.requests ?? []).map((r) => requestFromSeed(r, today)),
    partner: s.partner,
    notify: { finishes: true, nudges: true, evening: false },
  };
}

/** How a request looks in circles.json: dates are days back from today. */
type SeedRequest = {
  id: string;
  memberId: string;
  text: string;
  daysAgo: number;
  prayedCount: number;
  answeredDaysAgo?: number;
};

function requestFromSeed({ daysAgo, answeredDaysAgo, ...r }: SeedRequest, today: Date): CircleRequest {
  return {
    ...r,
    createdAt: addDays(today, -daysAgo).toISOString(),
    answeredAt: answeredDaysAgo === undefined ? undefined : addDays(today, -answeredDaysAgo).toISOString(),
  };
}

/** The seed version of one circle (used by the store's migrate to fill in new fields). */
export function seedCircle(id: string) {
  const s = data.circles.find((c) => c.id === id);
  return s ? fromSeed(s) : undefined;
}

/** The circles the user is already in on first open. */
export function seedCircles() {
  return data.circles.map((c) => fromSeed(c));
}

// ---------------------------------------------------------------------------
// Invite codes
// ---------------------------------------------------------------------------

export const CODE_PREFIX = "LAMBA-";
const CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I/L, they look alike

/** "lamba 7q2k" or "7Q2K" → "LAMBA-7Q2K" */
export function normalizeCode(input: string) {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = raw.startsWith("LAMBA") ? raw.slice(5) : raw;
  return CODE_PREFIX + body.slice(0, 4);
}

/** A full code has 4 characters after "LAMBA-". */
export function isCompleteCode(code: string) {
  return code.length === CODE_PREFIX.length + 4;
}

export function makeInviteCode() {
  let body = "";
  for (let i = 0; i < 4; i++) body += CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)];
  return CODE_PREFIX + body;
}

export function inviteLink(code: string) {
  return `lamba.app/join/${code}`;
}

/** Look up a code in the fake "server" data. Later: GET /circles/invites/:code */
export function findCircleByCode(code: string): Circle | undefined {
  const seed = [...data.circles, ...data.joinable].find((c) => c.inviteCode === code);
  return seed ? fromSeed(seed) : undefined;
}

export function inviteDaysLeft(circle: Circle, today = new Date()) {
  const days = Math.round((Date.parse(circle.inviteExpiresOn) - Date.parse(dayKey(today))) / 86_400_000);
  return Math.max(0, days);
}

// ---------------------------------------------------------------------------
// Members
// ---------------------------------------------------------------------------

/** Background + text colour classes for each avatar colour (full strings so Tailwind finds them). */
export const AVATAR_STYLES: Record<AvatarColor, { bg: string; text: string }> = {
  green: { bg: "bg-brand-green-fill", text: "text-text-on-dark" },
  coral: { bg: "bg-accent-coral", text: "text-text-on-accent" },
  teal: { bg: "bg-accent-teal", text: "text-text-on-accent" },
  blue: { bg: "bg-track-bible", text: "text-text-on-fill" },
  rose: { bg: "bg-accent-rose", text: "text-text-on-fill" },
  purple: { bg: "bg-track-sermon", text: "text-text-on-fill" },
  prayer: { bg: "bg-track-prayer", text: "text-text-on-accent" },
};

export function firstName(fullName: string | undefined) {
  return fullName?.trim().split(/\s+/)[0] || "You";
}

/** The name to show for a member. For you it's your own first name. */
export function memberName(member: Member, myName: string) {
  return member.id === ME ? myName : member.name;
}

export function initialOf(name: string) {
  return (name.trim()[0] ?? "?").toUpperCase();
}

export function owner(circle: Circle) {
  return circle.members.find((m) => m.badge === "owner");
}

export function isOwner(circle: Circle) {
  return owner(circle)?.id === ME;
}

/** Owners and admins can remove people. */
export function canManage(circle: Circle) {
  const me = circle.members.find((m) => m.id === ME);
  return me?.badge === "owner" || me?.badge === "admin";
}

/** Who becomes owner if you leave: an admin first, otherwise the next person. */
export function nextOwner(circle: Circle) {
  const others = circle.members.filter((m) => m.id !== ME);
  return others.find((m) => m.badge === "admin") ?? others[0];
}

export function partnerOf(circle: Circle) {
  return circle.members.find((m) => m.id === circle.partner?.partnerId);
}

// ---------------------------------------------------------------------------
// Prayer requests
// ---------------------------------------------------------------------------

/** Waiting requests first (newest on top), then answered ones (newest answer on top). */
export function sortRequests(requests: CircleRequest[]) {
  const waiting = requests.filter((r) => !r.answeredAt).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const answered = requests
    .filter((r) => r.answeredAt)
    .sort((a, b) => (b.answeredAt ?? "").localeCompare(a.answeredAt ?? ""));
  return [...waiting, ...answered];
}

/** True when you already tapped "I prayed for this" today. */
export function prayedToday(request: CircleRequest, today = new Date()) {
  return request.prayedByMe === dayKey(today);
}

/** "Prayed 3 times so far" */
export function prayedTimes(count: number) {
  return `Prayed ${count} ${count === 1 ? "time" : "times"} so far`;
}

/** The testimony chip shows "Answered · <title>", so keep the title short. */
export function testimonyTitle(text: string, max = 60) {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

export function roleCounts(circle: Circle) {
  const doers = circle.members.filter((m) => m.role === "doer").length;
  return { doers, supporters: circle.members.length - doers };
}

// ---------------------------------------------------------------------------
// Today
// ---------------------------------------------------------------------------

/** Which of your own daily tracks counts as "done" for this circle's challenge. */
export function trackForChallenge(challenge: CircleChallenge | null): TrackId {
  return challenge && findChallenge(challenge.id)?.kind === "reading" ? "bible" : "prayer";
}

/** "Day 8 of 21": day 1 is the start day, never past the last day. */
export function challengeDay(challenge: CircleChallenge, today = new Date()) {
  const days = Math.round((Date.parse(dayKey(today)) - Date.parse(challenge.startedOn)) / 86_400_000);
  return Math.min(challenge.totalDays, Math.max(1, days + 1));
}

/** How many members are done today. You count as done when your own track is ticked. */
export function doneCount(circle: Circle, meDone: boolean, covered: string[] = []) {
  return circle.members.filter((m) =>
    m.id === ME ? meDone : m.doneToday || covered.includes(m.id),
  ).length;
}

/** Monday of this week, so "1 left this week" resets every Monday. */
export function weekStartKey(today = new Date()) {
  return dayKey(weekOf(today)[0]);
}

/** 1,240 */
export function formatCount(n: number) {
  return n.toLocaleString("en-US");
}

// ---------------------------------------------------------------------------
// Catalogues for the create flow
// ---------------------------------------------------------------------------

export type ChallengeTemplate = (typeof data.challenges)[number] & { minutes?: number };

export const CHALLENGES: ChallengeTemplate[] = data.challenges;

export function findChallenge(id: string) {
  return CHALLENGES.find((c) => c.id === id);
}

/** "Pray {minutes} min daily" → "Pray 30 min daily" */
export function ruleText(template: ChallengeTemplate, minutes = template.minutes ?? 30) {
  return template.rule.replace("{minutes}", String(minutes));
}

/** A fresh challenge starting today. */
export function startChallenge(template: ChallengeTemplate, minutes?: number, label = template.title): CircleChallenge {
  return {
    id: template.id,
    label,
    rule: ruleText(template, minutes),
    minutes: template.kind === "prayer" ? (minutes ?? template.minutes) : undefined,
    startedOn: dayKey(new Date()),
    totalDays: template.days,
  };
}

export const CIRCLE_TYPES: { id: CircleType; title: string; description: string; maxMembers: number }[] = [
  { id: "family", title: "Family", description: "Pray and read with the people at home", maxMembers: 12 },
  { id: "group", title: "Friends or cell group", description: "Your house fellowship or service unit", maxMembers: 12 },
  { id: "partner", title: "Prayer partner", description: "Just you and one person", maxMembers: 2 },
];
