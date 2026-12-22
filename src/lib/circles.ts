import type { TrackId } from "@/data/types";
import { useCatalog } from "@/stores/catalog";
import { dayKey, weekOf } from "./dates";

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
  saidAmen?: boolean;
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
  stoodInGap?: { note: string; date: string };
};

export type CircleNotify = { finishes: boolean; nudges: boolean; evening: boolean };

export type CircleGaps = { coveredToday: string[]; leftThisWeek: number };

export type Circle = {
  id: string;
  name: string;
  type: CircleType;
  inviteCode: string | null;
  inviteExpiresOn: string | null;
  maxMembers: number;
  standInGapPerWeek: number;
  challenge: CircleChallenge | null;
  members: Member[];
  testimonies: Testimony[];
  requests: CircleRequest[];
  partner?: PartnerInfo | null;
  notify: CircleNotify;
  nudgedToday: string[];
  gaps: CircleGaps;
  testimonyCount?: number;
  testimoniesNextCursor?: string | null;
  requestsNextCursor?: string | null;
};

export type InvitePreview = {
  id: string;
  code: string;
  name: string;
  type: CircleType;
  memberCount: number;
  maxMembers: number;
  full: boolean;
  isMember: boolean;
  challenge: CircleChallenge | null;
  owner: { name: string; color: AvatarColor } | null;
  expiresOn: string;
};

// your user id as ME, anyone else as is
const toMe = (id: string, myId: string) => (id === myId ? ME : id);

// a testimony from the api, with your id as ME
export function testimonyFromServer(t: Testimony, myId: string): Testimony {
  return { ...t, memberId: toMe(t.memberId, myId) };
}

// a request from the api, with your id as ME
export function requestFromServer(r: CircleRequest, myId: string): CircleRequest {
  return { ...r, memberId: toMe(r.memberId, myId) };
}

// a circle from the api, with your id as ME
export function fromServer(c: Circle, myId: string): Circle {
  return {
    ...c,
    members: c.members.map((m) => ({ ...m, id: toMe(m.id, myId) })),
    testimonies: (c.testimonies ?? []).map((t) => testimonyFromServer(t, myId)),
    requests: (c.requests ?? []).map((r) => requestFromServer(r, myId)),
    partner: c.partner ? { ...c.partner, partnerId: toMe(c.partner.partnerId, myId) } : c.partner,
    nudgedToday: c.nudgedToday ?? [],
    gaps: c.gaps ?? { coveredToday: [], leftThisWeek: c.standInGapPerWeek },
  };
}

export const CODE_PREFIX = "LAMBA-";

const CODE_INPUT_MAX = 16;
const CODE_LETTERS = /^[A-HJKMNP-Z2-9]+$/;
const CODE_IN_TEXT = /LAMBA[\s-]*[A-Z0-9]{4}(?:[\s-]*[A-Z0-9]{4})?(?![A-Z0-9])/;

// the letters after LAMBA, up to 8
function codeBody(input: string) {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return (raw.startsWith("LAMBA") ? raw.slice(5) : raw).slice(0, 8);
}

// normalize input to "LAMBA-XXXX-XXXX", or an old "LAMBA-XXXX"
export function normalizeCode(input: string) {
  const body = codeBody(input);
  return body.length > 4 ? `${CODE_PREFIX}${body.slice(0, 4)}-${body.slice(4)}` : CODE_PREFIX + body;
}

// true when the code has 8 code letters, or 4 for an old one
export function isCompleteCode(code: string) {
  const body = codeBody(code);
  return (body.length === 4 || body.length === 8) && CODE_LETTERS.test(body);
}

// true for a full 8-letter code
export function isLongCode(code: string) {
  return codeBody(code).length === 8;
}

// tidy typed or pasted text for the code box, pulling a code out of a pasted message
export function tidyCodeInput(text: string) {
  const upper = text.toUpperCase();
  const found = upper.length > CODE_INPUT_MAX ? CODE_IN_TEXT.exec(upper) : null;
  if (found) return normalizeCode(found[0]);
  return upper.replace(/[^A-Z0-9 -]/g, "").slice(0, CODE_INPUT_MAX);
}

// invite link for a code
export function inviteLink(code: string) {
  return `lamba.app/join/${code}`;
}

// days until the invite expires
export function inviteDaysLeft(circle: Pick<Circle, "inviteExpiresOn">, today = new Date()) {
  if (!circle.inviteExpiresOn) return 0;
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

export type ChallengeTemplate = {
  id: string;
  title: string;
  kind: "prayer" | "reading";
  days: number;
  rule: string;
  minutes?: number;
  icon: string;
  color: string;
};

// find a challenge template
export function findChallenge(id: string, list: ChallengeTemplate[] = useCatalog.getState().challenges) {
  return list.find((c) => c.id === id);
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
