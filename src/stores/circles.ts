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

type MemberAction = { circleId: string; memberId: string; day: string };

type CirclesData = {
  circles: Circle[];
  nudges: MemberAction[];
  gaps: MemberAction[];
  amens: string[];
  gapThanked: string[];
};

type NewCircle = { name: string; type: CircleType; challenge: CircleChallenge | null };

type CirclesState = CirclesData & {
  createCircle: (input: NewCircle) => Circle;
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
  addTestimony: (id: string, answered: string, text: string, pointId?: string) => void;
  askForPrayer: (id: string, text: string, pointId?: string) => string;
  prayForRequest: (id: string, requestId: string) => void;
  markRequestAnswered: (id: string, requestId: string) => void;
  markPointRequestsAnswered: (pointId: string) => void;
  removeRequest: (id: string, requestId: string) => void;
  thankPartner: (id: string) => void;
};

// sample circles for a fresh install
function seed(): CirclesData {
  return { circles: seedCircles(), nudges: [], gaps: [], amens: [], gapThanked: [] };
}

type OldPartnerRequest = { id: string; title: string; text: string; prayedCount: number; answered: boolean };

// move old partner requests onto the circle
function moveRequests(circle: Circle): Circle {
  if (Array.isArray(circle.requests)) return circle;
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

// drop saved church-wide circles
function dropChurchCircles(data: CirclesData): CirclesData {
  const removed = new Set(
    (data.circles ?? []).filter((c) => (c.type as string) === "church").map((c) => c.id),
  );
  const keep = (a: MemberAction) => !removed.has(a.circleId);
  return {
    ...data,
    circles: (data.circles ?? [])
      .filter((c) => !removed.has(c.id))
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

// change one circle in the list
function updateCircle(circles: Circle[], id: string, change: (c: Circle) => Circle) {
  return circles.map((c) => (c.id === id ? change(c) : c));
}

// circles, nudges, gaps and amens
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
        if (get().circles.some((c) => c.id === found.id)) return found.id;

        const others = found.members.filter((m) => m.id !== ME);
        const me = { id: ME, name: "", color: "green", role, doneToday: false, detail: "" } as const;
        const circle: Circle = { ...found, members: [me, ...others] };
        set((s) => ({ circles: [...s.circles, circle] }));
        return circle.id;
      },

      leaveCircle: (id) => set((s) => ({ circles: s.circles.filter((c) => c.id !== id) })),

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
      version: 3,
      migrate: (saved, version) => {
        if (version < 1) return seed() as CirclesState;
        let data = saved as CirclesData;
        if (version < 2) data = { ...data, circles: data.circles.map(moveRequests) };
        if (version < 3) data = dropChurchCircles(data);
        return data as CirclesState;
      },
    },
  ),
);

// one circle by id
export function useCircle(id: string | undefined) {
  return useCircles((s) => s.circles.find((c) => c.id === id));
}

// members nudged today
export function useNudgedToday(circleId: string) {
  const nudges = useCircles((s) => s.nudges);
  const today = dayKey(new Date());
  return nudges.filter((n) => n.circleId === circleId && n.day === today).map((n) => n.memberId);
}

// gaps covered today and left this week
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
