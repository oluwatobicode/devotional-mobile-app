import data from "@/data/circles.json";
import type { TrackId } from "@/data/types";
import { addDays, dayKey, weekOf } from "./dates";

export type CircleType = "family" | "group" | "partner";
export type Role = "doer" | "supporter";
export type AvatarColor = "green" | "coral" | "teal" | "blue" | "rose" | "purple" | "prayer";

export const ME = "me";

export type Member = {
  id: string;
  name: string;
  color: AvatarColor;
  role: Role;
  badge?: "owner" | "admin";
  doneToday: boolean;
  detail: string;
};

export type CircleChallenge = {
  id: string;
  label: string;
  rule: string;
  minutes?: number;
  startedOn: string;
  totalDays: number;
};

export type Testimony = {
  id: string;
  memberId: string;
  date: string;
  answered: string;
  text: string;
  amens: number;
  pointId?: string;
};

export type CircleRequest = {
  id: string;
  memberId: string;
  text: string;
  createdAt: string;
  prayedCount: number;
  prayedByMe?: string;
  answeredAt?: string;
  pointId?: string;
};

export type PartnerInfo = {
  partnerId: string;
  streak: number;
  focus: string;
  todayTracks: string[];
  stoodInGap?: { note: string };
};

export type CircleNotify = { finishes: boolean; nudges: boolean; evening: boolean };

export type Circle = {
  id: string;
  name: string;
  type: CircleType;
  inviteCode: string;
  inviteExpiresOn: string;
  maxMembers: number;
  standInGapPerWeek: number;
  challenge: CircleChallenge | null;
  members: Member[];
  testimonies: Testimony[];
  requests: CircleRequest[];
  partner?: PartnerInfo;
  notify: CircleNotify;
};

export type SeedCircle = (typeof data.circles)[number] | (typeof data.joinable)[number];

// build a circle from seed data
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

type SeedRequest = {
  id: string;
  memberId: string;
  text: string;
  daysAgo: number;
  prayedCount: number;
  answeredDaysAgo?: number;
};

// build a request from seed data
function requestFromSeed({ daysAgo, answeredDaysAgo, ...r }: SeedRequest, today: Date): CircleRequest {
  return {
    ...r,
    createdAt: addDays(today, -daysAgo).toISOString(),
    answeredAt: answeredDaysAgo === undefined ? undefined : addDays(today, -answeredDaysAgo).toISOString(),
  };
}

// seed version of one circle
export function seedCircle(id: string) {
  const s = data.circles.find((c) => c.id === id);
  return s ? fromSeed(s) : undefined;
}

// circles the user starts in
export function seedCircles() {
  return data.circles.map((c) => fromSeed(c));
}

export const CODE_PREFIX = "LAMBA-";
const CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

// normalize input to "LAMBA-XXXX"
export function normalizeCode(input: string) {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = raw.startsWith("LAMBA") ? raw.slice(5) : raw;
  return CODE_PREFIX + body.slice(0, 4);
}

// true when the code is complete
export function isCompleteCode(code: string) {
  return code.length === CODE_PREFIX.length + 4;
}

// random invite code
export function makeInviteCode() {
  let body = "";
  for (let i = 0; i < 4; i++) body += CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)];
  return CODE_PREFIX + body;
}

// invite link for a code
export function inviteLink(code: string) {
  return `lamba.app/join/${code}`;
}

// find a circle by invite code
export function findCircleByCode(code: string): Circle | undefined {
  const seed = [...data.circles, ...data.joinable].find((c) => c.inviteCode === code);
  return seed ? fromSeed(seed) : undefined;
}

// days until the invite expires
export function inviteDaysLeft(circle: Circle, today = new Date()) {
  const days = Math.round((Date.parse(circle.inviteExpiresOn) - Date.parse(dayKey(today))) / 86_400_000);
  return Math.max(0, days);
}

export const AVATAR_STYLES: Record<AvatarColor, { bg: string; text: string }> = {
  green: { bg: "bg-brand-green-fill", text: "text-text-on-dark" },
  coral: { bg: "bg-accent-coral", text: "text-text-on-accent" },
  teal: { bg: "bg-accent-teal", text: "text-text-on-accent" },
  blue: { bg: "bg-track-bible", text: "text-text-on-fill" },
  rose: { bg: "bg-accent-rose", text: "text-text-on-fill" },
  purple: { bg: "bg-track-sermon", text: "text-text-on-fill" },
  prayer: { bg: "bg-track-prayer", text: "text-text-on-accent" },
};

// first name, or "You"
export function firstName(fullName: string | undefined) {
  return fullName?.trim().split(/\s+/)[0] || "You";
}

// name to show for a member
export function memberName(member: Member, myName: string) {
  return member.id === ME ? myName : member.name;
}

// first letter of a name
export function initialOf(name: string) {
  return (name.trim()[0] ?? "?").toUpperCase();
}

// owner of the circle
export function owner(circle: Circle) {
  return circle.members.find((m) => m.badge === "owner");
}

// true if you own the circle
export function isOwner(circle: Circle) {
  return owner(circle)?.id === ME;
}

// true for owners and admins
export function canManage(circle: Circle) {
  const me = circle.members.find((m) => m.id === ME);
  return me?.badge === "owner" || me?.badge === "admin";
}

// who becomes owner if you leave
export function nextOwner(circle: Circle) {
  const others = circle.members.filter((m) => m.id !== ME);
  return others.find((m) => m.badge === "admin") ?? others[0];
}

// the prayer partner member
export function partnerOf(circle: Circle) {
  return circle.members.find((m) => m.id === circle.partner?.partnerId);
}

// waiting requests first, then answered
export function sortRequests(requests: CircleRequest[]) {
  const waiting = requests.filter((r) => !r.answeredAt).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const answered = requests
    .filter((r) => r.answeredAt)
    .sort((a, b) => (b.answeredAt ?? "").localeCompare(a.answeredAt ?? ""));
  return [...waiting, ...answered];
}

// true if you prayed for it today
export function prayedToday(request: CircleRequest, today = new Date()) {
  return request.prayedByMe === dayKey(today);
}

// "Prayed 3 times so far"
export function prayedTimes(count: number) {
  return `Prayed ${count} ${count === 1 ? "time" : "times"} so far`;
}

// shorten a testimony title
export function testimonyTitle(text: string, max = 60) {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

// count doers and supporters
export function roleCounts(circle: Circle) {
  const doers = circle.members.filter((m) => m.role === "doer").length;
  return { doers, supporters: circle.members.length - doers };
}

// your track that counts for the challenge
export function trackForChallenge(challenge: CircleChallenge | null): TrackId {
  return challenge && findChallenge(challenge.id)?.kind === "reading" ? "bible" : "prayer";
}

// current day of the challenge
export function challengeDay(challenge: CircleChallenge, today = new Date()) {
  const days = Math.round((Date.parse(dayKey(today)) - Date.parse(challenge.startedOn)) / 86_400_000);
  return Math.min(challenge.totalDays, Math.max(1, days + 1));
}

// members done today
export function doneCount(circle: Circle, meDone: boolean, covered: string[] = []) {
  return circle.members.filter((m) =>
    m.id === ME ? meDone : m.doneToday || covered.includes(m.id),
  ).length;
}

// monday of this week
export function weekStartKey(today = new Date()) {
  return dayKey(weekOf(today)[0]);
}

// number like 1,240
export function formatCount(n: number) {
  return n.toLocaleString("en-US");
}

export type ChallengeTemplate = (typeof data.challenges)[number] & { minutes?: number };

export const CHALLENGES: ChallengeTemplate[] = data.challenges;

// find a challenge template
export function findChallenge(id: string) {
  return CHALLENGES.find((c) => c.id === id);
}

// challenge rule with minutes filled in
export function ruleText(template: ChallengeTemplate, minutes = template.minutes ?? 30) {
  return template.rule.replace("{minutes}", String(minutes));
}

// new challenge starting today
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
