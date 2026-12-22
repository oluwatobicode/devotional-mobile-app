import { api } from "@/api/axiosinstance";
import { fetchCircle, myId, onCircleError, postKeyed } from "@/api/circles";
import { useAction } from "@/hooks/useAction";
import { apiMessage, isApiError } from "@/lib/apiMessage";
import {
  type Circle,
  type CircleRequest,
  ME,
  requestFromServer,
  type Testimony,
  testimonyFromServer,
} from "@/lib/circles";
import { useCircles } from "@/stores/circles";
import { useSync } from "@/stores/sync";

type Page<T> = { items: T[]; nextCursor: string | null };
type NewTestimony = { circleId: string; answered: string; text: string; pointId?: string };
type NewRequest = { circleIds: string[]; text: string; pointId?: string };
export type ReportTarget = "testimony" | "request" | "circle" | "user";
export type ReportReason = "spam" | "abuse" | "inappropriate" | "other";
type NewReport = { targetType: ReportTarget; targetId: string; reason: ReportReason; note?: string };

// change one circle in the store
const patch = (id: string, change: (c: Circle) => Circle) => useCircles.getState().patchCircle(id, change);

// put a testimony on the wall, replacing one with the same id
function putTestimony(circleId: string, t: Testimony) {
  const testimony = testimonyFromServer(t, myId());
  patch(circleId, (c) => {
    const known = c.testimonies.some((x) => x.id === testimony.id);
    return {
      ...c,
      testimonies: known ? c.testimonies.map((x) => (x.id === testimony.id ? testimony : x)) : [testimony, ...c.testimonies],
      testimonyCount: (c.testimonyCount ?? c.testimonies.length) + (known ? 0 : 1),
    };
  });
  return testimony;
}

// put a request on the board, replacing one with the same id
function putRequest(circleId: string, r: CircleRequest) {
  const request = requestFromServer(r, myId());
  patch(circleId, (c) => {
    const known = c.requests.some((x) => x.id === request.id);
    return { ...c, requests: known ? c.requests.map((x) => (x.id === request.id ? request : x)) : [request, ...c.requests] };
  });
  return request;
}

// take a testimony off the wall
function dropTestimony(circleId: string, testimonyId: string) {
  patch(circleId, (c) => ({
    ...c,
    testimonies: c.testimonies.filter((t) => t.id !== testimonyId),
    testimonyCount: Math.max(0, (c.testimonyCount ?? c.testimonies.length) - 1),
  }));
}

// take a request off the board
function dropRequest(circleId: string, requestId: string) {
  patch(circleId, (c) => ({ ...c, requests: c.requests.filter((r) => r.id !== requestId) }));
}

// drop an item the server says is gone, or refresh the circle
function onWallError(circleId: string, error: unknown, itemId?: string) {
  if (itemId && isApiError(error, "TESTIMONY_NOT_FOUND")) dropTestimony(circleId, itemId);
  else if (itemId && isApiError(error, "REQUEST_NOT_FOUND")) dropRequest(circleId, itemId);
  else onCircleError(circleId, error);
}

// reload a circle after a replay without a body
const refetch = (circleId: string) => fetchCircle(circleId).catch(() => null);

// share an answered prayer on a circle's wall
export function useAddTestimony() {
  return useAction(
    async ({ circleId, ...body }: NewTestimony, key) => {
      const t = await postKeyed<Testimony>(`/circles/${circleId}/testimonies`, body, key);
      return t ? putTestimony(circleId, t) : void (await refetch(circleId));
    },
    {
      onError: (error) => {
        if (isApiError(error, "TESTIMONY_LOCKED")) useSync.getState().showToast({ message: apiMessage(error) });
      },
    },
  );
}

// say amen to a testimony, or take it back
export function useToggleAmen(circleId: string) {
  return useAction(
    async ({ testimonyId, said }: { testimonyId: string; said: boolean }, key) => {
      const url = `/circles/${circleId}/testimonies/${testimonyId}/amen`;
      const t = said ? await api.delete<Testimony>(url) : await postKeyed<Testimony>(url, undefined, key);
      return t ? putTestimony(circleId, t) : void (await refetch(circleId));
    },
    { onError: (error, { testimonyId }) => onWallError(circleId, error, testimonyId) },
  );
}

// remove a testimony
export function useRemoveTestimony(circleId: string) {
  return useAction(
    async (testimonyId: string) => {
      try {
        await api.delete(`/circles/${circleId}/testimonies/${testimonyId}`);
      } catch (error) {
        if (!isApiError(error, "TESTIMONY_NOT_FOUND")) throw error;
      }
      dropTestimony(circleId, testimonyId);
    },
    { onError: (error, testimonyId) => onWallError(circleId, error, testimonyId) },
  );
}

// ask one or more circles to pray, one request each
export function useAskForPrayer() {
  return useAction(({ circleIds, text, pointId }: NewRequest, key) =>
    Promise.all(
      circleIds.map(async (circleId, i) => {
        const r = await postKeyed<CircleRequest>(`/circles/${circleId}/requests`, { text, pointId }, `${key}-${i}`);
        return r ? putRequest(circleId, r) : void (await refetch(circleId));
      }),
    ),
  );
}

// say you prayed for a request today
export function usePrayForRequest(circleId: string) {
  return useAction(
    async (requestId: string, key) => {
      const r = await postKeyed<CircleRequest>(`/circles/${circleId}/requests/${requestId}/prayers`, undefined, key);
      return r ? putRequest(circleId, r) : void (await refetch(circleId));
    },
    { onError: (error, requestId) => onWallError(circleId, error, requestId) },
  );
}

// mark your own request answered
export function useMarkRequestAnswered(circleId: string) {
  return useAction(
    (requestId: string) =>
      api.post<CircleRequest>(`/circles/${circleId}/requests/${requestId}/answer`).then((r) => putRequest(circleId, r)),
    { onError: (error, requestId) => onWallError(circleId, error, requestId) },
  );
}

// mark every request you shared from a prayer point answered
export function useMarkPointRequestsAnswered() {
  return useAction(async (pointId: string) => {
    const mine = useCircles
      .getState()
      .circles.flatMap((c) =>
        c.requests.filter((r) => r.pointId === pointId && r.memberId === ME && !r.answeredAt).map((r) => ({ c, r })),
      );
    await Promise.allSettled(
      mine.map(({ c, r }) =>
        api.post<CircleRequest>(`/circles/${c.id}/requests/${r.id}/answer`).then((x) => putRequest(c.id, x)),
      ),
    );
  });
}

// remove a request
export function useRemoveRequest(circleId: string) {
  return useAction(
    async (requestId: string) => {
      try {
        await api.delete(`/circles/${circleId}/requests/${requestId}`);
      } catch (error) {
        if (!isApiError(error, "REQUEST_NOT_FOUND")) throw error;
      }
      dropRequest(circleId, requestId);
    },
    { onError: (error, requestId) => onWallError(circleId, error, requestId) },
  );
}

// load the next page of older testimonies
export function useOlderTestimonies(circleId: string) {
  return useAction(async (_: void) => {
    const cursor = useCircles.getState().circles.find((c) => c.id === circleId)?.testimoniesNextCursor;
    if (!cursor) return;
    const page = await api.get<Page<Testimony>>(`/circles/${circleId}/testimonies`, { cursor });
    const id = myId();
    patch(circleId, (c) => {
      const have = new Set(c.testimonies.map((t) => t.id));
      const more = page.items.filter((t) => !have.has(t.id)).map((t) => testimonyFromServer(t, id));
      return { ...c, testimonies: [...c.testimonies, ...more], testimoniesNextCursor: page.nextCursor };
    });
  });
}

// load the next page of older requests
export function useOlderRequests(circleId: string) {
  return useAction(async (_: void) => {
    const cursor = useCircles.getState().circles.find((c) => c.id === circleId)?.requestsNextCursor;
    if (!cursor) return;
    const page = await api.get<Page<CircleRequest>>(`/circles/${circleId}/requests`, { cursor });
    const id = myId();
    patch(circleId, (c) => {
      const have = new Set(c.requests.map((r) => r.id));
      const more = page.items.filter((r) => !have.has(r.id)).map((r) => requestFromServer(r, id));
      return { ...c, requests: [...c.requests, ...more], requestsNextCursor: page.nextCursor };
    });
  });
}

// hide a reported testimony or request for the person who reported it
function hideReported(circleId: string, { targetType, targetId }: NewReport) {
  if (targetType === "testimony") dropTestimony(circleId, targetId);
  if (targetType === "request") dropRequest(circleId, targetId);
}

// report a testimony, request, circle or person to the lamba team
export function useReport(circleId: string) {
  return useAction(
    async (input: NewReport, key) => {
      await postKeyed("/reports", input, key);
      hideReported(circleId, input);
    },
    {
      onError: (error, input) => {
        if (isApiError(error, "TESTIMONY_NOT_FOUND", "REQUEST_NOT_FOUND")) hideReported(circleId, input);
        else onCircleError(circleId, error);
      },
    },
  );
}
