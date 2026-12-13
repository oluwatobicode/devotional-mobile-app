import { create } from "zustand";
import { persist } from "zustand/middleware";

import { addDays, dayKey } from "@/lib/dates";
import {
  type Circle,
  type CircleChallenge,
  type CircleRequest,
  type CircleNotify,
  type CircleType,
  findCircleByCode,
  ME,
  makeInviteCode,
  type Role,
  seedCircle,
  seedCircles,
  weekStartKey,
} from "@/lib/circles";
import { storage } from "./storage";

/** "You nudged Daddy today" or "you stood in the gap for Daddy today". */
type MemberAction = { circleId: string; memberId: string; day: string };

type CirclesData = {
  /** The circles you are in, newest last. */
  circles: Circle[];
  nudges: MemberAction[];
  gaps: MemberAction[];
  /** Testimonies you said Amen to: "circleId:testimonyId". */
  amens: string[];
  /** Partner circles where you already said thank you for standing in the gap. */
  gapThanked: string[];
};

type NewCircle = { name: string; type: CircleType; challenge: CircleChallenge | null };

type CirclesState = CirclesData & {
  /** Makes a circle you own and returns it (for the invite screen). */
  createCircle: (input: NewCircle) => Circle;
  /** Joins the circle behind an invite code. Returns the circle id, or undefined for a bad code. */
  joinCircle: (code: string, role: Role) => string | undefined;
  leaveCircle: (id: string) => void;
  deleteCircle: (id: string) => void;
  renameCircle: (id: string, name: string) => void;
  setChallenge: (id: string, challenge: CircleChallenge | null) => void;
  setRole: (id: string, memberId: string, role: Role) => void;
  removeMember: (id: string, memberId: string) => void;
  setNotify: (id: string, key: keyof CircleNotify, value: boolean) => void;
  nudge: (id: string, memberId: string) => void;
  standInGap: (id: string, memberId: string) => void;
  toggleAmen: (id: string, testimonyId: string) => void;
  /**
   * Adds your testimony to the top of the wall. Pass `pointId` when it comes from an answered
   * prayer point: sharing the same point again updates that testimony instead of adding another.
   */
  addTestimony: (id: string, answered: string, text: string, pointId?: string) => void;
  /** Posts your prayer request to the circle board. Returns the new request id. */
  askForPrayer: (id: string, text: string, pointId?: string) => string;
  /** "I prayed for this": counts once a day per request. */
  prayForRequest: (id: string, requestId: string) => void;
  /** Marks one of your requests answered (keeps the first answered date). */
  markRequestAnswered: (id: string, requestId: string) => void;
  /** Marks every request linked to this prayer point answered, in all circles. */
  markPointRequestsAnswered: (pointId: string) => void;
  removeRequest: (id: string, requestId: string) => void;
  thankPartner: (id: string) => void;
};

function seed(): CirclesData {
  return { circles: seedCircles(), nudges: [], gaps: [], amens: [], gapThanked: [] };
}

/** Version 1 saved partner requests like this. */
type OldPartnerRequest = { id: string; title: string; text: string; prayedCount: number; answered: boolean };

/**
 * Upgrades one circle saved by version 1: partner requests become circle requests (asked by the
 * partner), and seed circles with no requests get the seed ones. Everything else is kept.
 */
function moveRequests(circle: Circle): Circle {
  if (Array.isArray(circle.requests)) return circle; // already upgraded
  const { requests: old = [], ...partner } = (circle.partner ?? {}) as Circle["partner"] & {
    requests?: OldPartnerRequest[];
  };
  const now = new Date().toISOString();
  let requests: CircleRequest[] = old.map((r) => ({
    id: r.id,
    memberId: circle.partner?.partnerId ?? "",
    text: r.text,
    createdAt: now,
    prayedCount: r.prayedCount,
    answeredAt: r.answered ? now : undefined,
  }));
  if (requests.length === 0) requests = seedCircle(circle.id)?.requests ?? [];
  return { ...circle, requests, partner: circle.partner ? (partner as Circle["partner"]) : undefined };
}

/**
 * Version 3: church-wide circles are gone. Drops any saved circle of type "church" and every
 * nudge, gap, Amen and thank-you that points at one. Your other circles are kept as they are.
 */
function dropChurchCircles(data: CirclesData): CirclesData {
  const removed = new Set(
    (data.circles ?? []).filter((c) => (c.type as string) === "church").map((c) => c.id),
  );
  const keep = (a: MemberAction) => !removed.has(a.circleId);
  return {
    ...data,
    circles: (data.circles ?? [])
      .filter((c) => !removed.has(c.id))
      // Older saves carried a `church` stats field on every circle: drop it too.
      .map((c) => {
        const { church: _church, ...rest } = c as Circle & { church?: unknown };
        return rest as Circle;
      }),
    nudges: (data.nudges ?? []).filter(keep),
    gaps: (data.gaps ?? []).filter(keep),
    amens: (data.amens ?? []).filter((key) => !removed.has(key.split(":")[0])),
    gapThanked: (data.gapThanked ?? []).filter((id) => !removed.has(id)),
  };
}

/** Returns a new list with circle `id` changed by `change`. */
function updateCircle(circles: Circle[], id: string, change: (c: Circle) => Circle) {
  return circles.map((c) => (c.id === id ? change(c) : c));
}

export const useCircles = create<CirclesState>()(
  persist(
    (set, get) => ({
      ...seed(),

      createCircle: ({ name, type, challenge }) => {
        const circle: Circle = {
          id: `c-${Date.now()}`,
          name,
          type,
          inviteCode: makeInviteCode(),
          inviteExpiresOn: dayKey(addDays(new Date(), 7)),
          maxMembers: type === "partner" ? 2 : 12,
          standInGapPerWeek: 1,
          challenge,
          members: [{ id: ME, name: "", color: "green", role: "doer", badge: "owner", doneToday: false, detail: "" }],
          testimonies: [],
          requests: [],
          partner:
            type === "partner"
              ? { partnerId: "", streak: 0, focus: "", todayTracks: [] }
              : undefined,
          notify: { finishes: true, nudges: true, evening: false },
        };
        set((s) => ({ circles: [...s.circles, circle] }));
        return circle;
      },

      joinCircle: (code, role) => {
        const found = findCircleByCode(code);
        if (!found) return undefined;
        // Already in it: nothing to add.
        if (get().circles.some((c) => c.id === found.id)) return found.id;

        const others = found.members.filter((m) => m.id !== ME);
        const me = { id: ME, name: "", color: "green", role, doneToday: false, detail: "" } as const;
        const circle: Circle = { ...found, members: [me, ...others] };
        set((s) => ({ circles: [...s.circles, circle] }));
        return circle.id;
      },

      leaveCircle: (id) => set((s) => ({ circles: s.circles.filter((c) => c.id !== id) })),

      // No backend yet, so deleting and leaving look the same on this phone.
      deleteCircle: (id) => set((s) => ({ circles: s.circles.filter((c) => c.id !== id) })),

      renameCircle: (id, name) =>
        set((s) => ({ circles: updateCircle(s.circles, id, (c) => ({ ...c, name })) })),

      setChallenge: (id, challenge) =>
        set((s) => ({ circles: updateCircle(s.circles, id, (c) => ({ ...c, challenge })) })),

      setRole: (id, memberId, role) =>
        set((s) => ({
          circles: updateCircle(s.circles, id, (c) => ({
            ...c,
            members: c.members.map((m) => (m.id === memberId ? { ...m, role } : m)),
          })),
        })),

      removeMember: (id, memberId) =>
        set((s) => ({
          circles: updateCircle(s.circles, id, (c) => ({
            ...c,
            members: c.members.filter((m) => m.id !== memberId),
          })),
        })),

      setNotify: (id, key, value) =>
        set((s) => ({
          circles: updateCircle(s.circles, id, (c) => ({ ...c, notify: { ...c.notify, [key]: value } })),
        })),

      nudge: (id, memberId) =>
        set((s) => ({ nudges: [...s.nudges, { circleId: id, memberId, day: dayKey(new Date()) }] })),

      standInGap: (id, memberId) =>
        set((s) => ({ gaps: [...s.gaps, { circleId: id, memberId, day: dayKey(new Date()) }] })),

      toggleAmen: (id, testimonyId) =>
        set((s) => {
          const key = `${id}:${testimonyId}`;
          const said = s.amens.includes(key);
          return {
            amens: said ? s.amens.filter((k) => k !== key) : [...s.amens, key],
            circles: updateCircle(s.circles, id, (c) => ({
              ...c,
              testimonies: c.testimonies.map((t) =>
                t.id === testimonyId ? { ...t, amens: t.amens + (said ? -1 : 1) } : t,
              ),
            })),
          };
        }),

      addTestimony: (id, answered, text, pointId) =>
        set((s) => ({
          circles: updateCircle(s.circles, id, (c) => {
            // Shared this prayer point before: update that testimony.
            if (pointId && c.testimonies.some((t) => t.pointId === pointId)) {
              return {
                ...c,
                testimonies: c.testimonies.map((t) => (t.pointId === pointId ? { ...t, answered, text } : t)),
              };
            }
            const testimony = {
              id: `t-${Date.now()}`,
              memberId: ME,
              date: new Date().toISOString(),
              answered,
              text,
              amens: 0,
              pointId,
            };
            return { ...c, testimonies: [testimony, ...c.testimonies] };
          }),
        })),

      askForPrayer: (id, text, pointId) => {
        // Add the circle id so two circles posted in the same millisecond get different ids.
        const request: CircleRequest = {
          id: `r-${Date.now()}-${id}`,
          memberId: ME,
          text: text.trim(),
          createdAt: new Date().toISOString(),
          prayedCount: 0,
          pointId,
        };
        set((s) => ({
          circles: updateCircle(s.circles, id, (c) => ({ ...c, requests: [request, ...c.requests] })),
        }));
        return request.id;
      },

      prayForRequest: (id, requestId) =>
        set((s) => {
          const today = dayKey(new Date());
          return {
            circles: updateCircle(s.circles, id, (c) => ({
              ...c,
              requests: c.requests.map((r) =>
                // Already prayed today: nothing changes.
                r.id === requestId && r.prayedByMe !== today
                  ? { ...r, prayedCount: r.prayedCount + 1, prayedByMe: today }
                  : r,
              ),
            })),
          };
        }),

      markRequestAnswered: (id, requestId) =>
        set((s) => ({
          circles: updateCircle(s.circles, id, (c) => ({
            ...c,
            requests: c.requests.map((r) =>
              r.id === requestId ? { ...r, answeredAt: r.answeredAt ?? new Date().toISOString() } : r,
            ),
          })),
        })),

      markPointRequestsAnswered: (pointId) =>
        set((s) => ({
          circles: s.circles.map((c) => ({
            ...c,
            requests: c.requests.map((r) =>
              r.pointId === pointId ? { ...r, answeredAt: r.answeredAt ?? new Date().toISOString() } : r,
            ),
          })),
        })),

      removeRequest: (id, requestId) =>
        set((s) => ({
          circles: updateCircle(s.circles, id, (c) => ({
            ...c,
            requests: c.requests.filter((r) => r.id !== requestId),
          })),
        })),

      thankPartner: (id) =>
        set((s) => (s.gapThanked.includes(id) ? s : { gapThanked: [...s.gapThanked, id] })),
    }),
    {
      name: "lamba-circles",
      storage,
      // Bump `version` when the saved shape changes, and teach `migrate` to upgrade old data.
      // Version 2 moved prayer requests from `partner.requests` to `circle.requests`.
      // Version 3 removed church-wide circles.
      version: 3,
      migrate: (saved, version) => {
        // Version 0 is from before circles were finished: start fresh.
        if (version < 1) return seed() as CirclesState;
        let data = saved as CirclesData;
        // Each step upgrades one version, so 1 → 3 runs both and 2 → 3 runs only the last.
        if (version < 2) data = { ...data, circles: data.circles.map(moveRequests) };
        if (version < 3) data = dropChurchCircles(data);
        return data as CirclesState;
      },
    },
  ),
);

// ---------------------------------------------------------------------------
// Small hooks so screens don't repeat the same selectors.
// ---------------------------------------------------------------------------

export function useCircle(id: string | undefined) {
  return useCircles((s) => s.circles.find((c) => c.id === id));
}

/** Members you already nudged today in this circle (max 1 nudge a day each). */
export function useNudgedToday(circleId: string) {
  const nudges = useCircles((s) => s.nudges);
  const today = dayKey(new Date());
  return nudges.filter((n) => n.circleId === circleId && n.day === today).map((n) => n.memberId);
}

/** Members you stood in the gap for today, and how many stand-ins are left this week. */
export function useGaps(circle: Circle | undefined) {
  const gaps = useCircles((s) => s.gaps);
  const today = dayKey(new Date());
  const monday = weekStartKey();
  const mine = gaps.filter((g) => g.circleId === circle?.id);
  return {
    coveredToday: mine.filter((g) => g.day === today).map((g) => g.memberId),
    leftThisWeek: Math.max(0, (circle?.standInGapPerWeek ?? 0) - mine.filter((g) => g.day >= monday).length),
  };
}
