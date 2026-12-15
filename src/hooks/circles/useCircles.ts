import { useQuery } from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";

import { api } from "@/api/axiosinstance";
import {
  fetchCircle,
  fetchCircles,
  memberPath,
  onCircleError,
  postKeyed,
  saveCircle,
} from "@/api/circles";
import { useAction } from "@/hooks/useAction";
import { isApiError } from "@/lib/apiMessage";
import {
  type Circle,
  type CircleChallenge,
  type CircleNotify,
  type CircleType,
  type InvitePreview,
  isCompleteCode,
  type Role,
} from "@/lib/circles";
import { useAuth } from "@/stores/auth";
import { useCircle, useCircles } from "@/stores/circles";

export const circleKeys = {
  all: ["circles"] as const,
  list: ["circles", "list"] as const,
  one: (id: string) => ["circles", "one", id] as const,
  invite: (code: string) => ["invites", code] as const,
};

type NewCircle = { name: string; type: CircleType; challenge: CircleChallenge | null };
type CircleChanges = { name?: string; challenge?: CircleChallenge | null };
type MemberChanges = { memberId: string; role?: Role; badge?: "admin" | null };

// every circle you are in, refreshed from the api
export function useCircleList() {
  const signedIn = useAuth((s) => !!s.user);
  const query = useQuery({ queryKey: circleKeys.list, queryFn: fetchCircles, enabled: signedIn });
  const circles = useCircles((s) => s.circles);
  return { circles, isLoading: query.isLoading && circles.length === 0, refetch: query.refetch };
}

// one circle, refreshed whenever its screen opens
export function useCircleDetail(id: string) {
  const signedIn = useAuth((s) => !!s.user);
  const query = useQuery({ queryKey: circleKeys.one(id), queryFn: () => fetchCircle(id), enabled: signedIn && !!id });
  const { refetch } = query;
  const seen = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!seen.current) {
        seen.current = true;
        return;
      }
      if (signedIn && id) void refetch();
    }, [signedIn, id, refetch]),
  );
  return { circle: useCircle(id), isLoading: query.isLoading, refetch };
}

// start a new circle
export function useCreateCircle() {
  return useAction((input: NewCircle, key) => postKeyed<Circle>("/circles", input, key).then(saveCircle));
}

// rename a circle or change its challenge
export function useUpdateCircle(id: string) {
  return useAction((changes: CircleChanges) => api.patch<Circle>(`/circles/${id}`, changes).then(saveCircle), {
    onError: (error) => onCircleError(id, error),
  });
}

// close a circle for everyone
export function useDeleteCircle(id: string) {
  return useAction(
    async (_: void) => {
      try {
        await api.delete(`/circles/${id}`);
      } catch (error) {
        if (!isApiError(error, "CIRCLE_NOT_FOUND")) throw error;
      }
      useCircles.getState().dropCircle(id);
    },
    { onError: (error) => onCircleError(id, error) },
  );
}

// turn one of your switches for a circle on or off
export function useCircleNotify(id: string) {
  return useAction(
    async ({ key, value }: { key: keyof CircleNotify; value: boolean }) => {
      const { patchCircle } = useCircles.getState();
      patchCircle(id, (c) => ({ ...c, notify: { ...c.notify, [key]: value } }));
      try {
        const notify = await api.patch<CircleNotify>(`/circles/${id}/me/notifications`, { [key]: value });
        patchCircle(id, (c) => ({ ...c, notify }));
      } catch (error) {
        patchCircle(id, (c) => ({ ...c, notify: { ...c.notify, [key]: !value } }));
        throw error;
      }
    },
    { onError: (error) => onCircleError(id, error) },
  );
}

// make a new invite code, stopping the old one
export function useNewInviteCode(id: string) {
  return useAction((_: void) => api.post<Circle>(`/circles/${id}/invite`).then(saveCircle), {
    onError: (error) => onCircleError(id, error),
  });
}

// look up a circle by its invite code
export function useInvitePreview(code: string | undefined) {
  return useQuery({
    queryKey: circleKeys.invite(code ?? ""),
    queryFn: () => api.get<InvitePreview>(`/invites/${encodeURIComponent(code!)}`),
    enabled: !!code && isCompleteCode(code),
    retry: false,
    staleTime: 60_000,
  });
}

// join a circle with an invite code
export function useAcceptInvite(code: string) {
  return useAction((role: Role, key) =>
    postKeyed<Circle>(`/invites/${encodeURIComponent(code)}/accept`, { role }, key).then(saveCircle),
  );
}

// change a member's role or admin badge
export function useUpdateMember(id: string) {
  return useAction(
    ({ memberId, ...changes }: MemberChanges) =>
      api.patch<Circle>(`/circles/${id}/members/${memberPath(memberId)}`, changes).then(saveCircle),
    { onError: (error) => onCircleError(id, error) },
  );
}

// remove someone from a circle, which also renews the code
export function useRemoveMember(id: string) {
  return useAction(
    async (memberId: string) => {
      await api.delete(`/circles/${id}/members/${memberPath(memberId)}`);
      await fetchCircle(id);
    },
    { onError: (error) => onCircleError(id, error) },
  );
}

// leave a circle
export function useLeaveCircle(id: string) {
  return useAction(async (_: void) => {
    try {
      await api.delete(`/circles/${id}/members/me`);
    } catch (error) {
      if (!isApiError(error, "CIRCLE_NOT_FOUND", "MEMBER_NOT_FOUND")) throw error;
    }
    useCircles.getState().dropCircle(id);
  });
}

// send a member a gentle reminder
export function useNudge(id: string) {
  return useAction(
    (memberId: string, key) => postKeyed<Circle>(`/circles/${id}/nudges`, { memberId }, key).then(saveCircle),
    { onError: (error) => onCircleError(id, error) },
  );
}
