import type { AxiosRequestConfig, AxiosResponse } from "axios";

import { api, axiosInstance, unwrap } from "@/api/axiosinstance";
import { apiMessage, isApiError } from "@/lib/apiMessage";
import { type Circle, fromServer, ME } from "@/lib/circles";
import { dayKey } from "@/lib/dates";
import { useAuth } from "@/stores/auth";
import { useCircles } from "@/stores/circles";
import { useSync } from "@/stores/sync";
import type { ApiEnvelope } from "@/types/api";

const REFRESH_CODES = [
  "CIRCLE_OWNER_ONLY",
  "CIRCLE_ADMIN_ONLY",
  "CIRCLE_OWNER_PROTECTED",
  "MEMBER_NOT_FOUND",
  "MEMBER_NOT_DOER",
  "MEMBER_ALREADY_DONE",
  "MEMBER_ALREADY_COVERED",
  "NUDGE_ALREADY_SENT",
  "GAP_LIMIT_REACHED",
];

const DROP_COVER_CODES = [
  "SESSION_NOT_TODAY",
  "SESSION_NOT_FINISHED",
  "SESSION_ALREADY_USED",
  "MEMBER_ALREADY_COVERED",
  "MEMBER_ALREADY_DONE",
  "MEMBER_NOT_DOER",
  "MEMBER_NOT_FOUND",
  "GAP_LIMIT_REACHED",
  "NOT_FOR_YOURSELF",
  "CIRCLE_NOT_FOUND",
  "VALIDATION_FAILED",
];

// the signed-in user's id
export const myId = () => useAuth.getState().user?.id ?? "";

// a member id the api understands
export const memberPath = (memberId: string) => (memberId === ME ? "me" : memberId);

// request options with an idempotency key
export const withKey = (key: string): AxiosRequestConfig => ({ headers: { "Idempotency-Key": key } });

// true when a replay left out a big answer, so the caller refetches
export const bodyOmitted = (res: AxiosResponse) =>
  String(res.headers["idempotent-body"] ?? "").toLowerCase() === "omitted";

// post with an idempotency key and unwrap the answer, null on a replay without a body
export async function postKeyed<T>(url: string, body: unknown, key: string): Promise<T | null> {
  const res = await axiosInstance.post<ApiEnvelope<T>>(url, body, withKey(key));
  return bodyOmitted(res) ? null : unwrap(res);
}

// store a circle the api sent back
export function saveCircle(c: Circle) {
  const circle = fromServer(c, myId());
  useCircles.getState().putCircle(circle);
  return circle;
}

// load every circle you are in
export async function fetchCircles() {
  const list = await api.get<Circle[]>("/circles");
  const id = myId();
  useCircles.getState().setCircles(list.map((c) => fromServer(c, id)));
  return useCircles.getState().circles;
}

// load one circle, dropping it if you are no longer in it
export async function fetchCircle(id: string) {
  try {
    return saveCircle(await api.get<Circle>(`/circles/${id}`));
  } catch (error) {
    if (!isApiError(error, "CIRCLE_NOT_FOUND")) throw error;
    useCircles.getState().dropCircle(id);
    return null;
  }
}

// after a failed circle action, drop or refresh the circle
export function onCircleError(id: string, error: unknown) {
  if (isApiError(error, "CIRCLE_NOT_FOUND")) useCircles.getState().dropCircle(id);
  else if (isApiError(error, ...REFRESH_CODES)) void fetchCircle(id).catch(() => undefined);
}

let sending = false;

// send a finished prayer as the pending stand in the gap
export async function sendPendingCover() {
  const cover = useCircles.getState().pendingCover;
  if (!cover?.sessionId || sending) return;
  const { setPendingCover } = useCircles.getState();
  if (cover.day !== dayKey(new Date())) {
    setPendingCover(null);
    return;
  }
  sending = true;
  try {
    const sent = await postKeyed<Circle>(
      `/circles/${cover.circleId}/gaps`,
      { memberId: cover.memberId, sessionId: cover.sessionId },
      cover.key,
    );
    setPendingCover(null);
    const circle = sent ? saveCircle(sent) : await fetchCircle(cover.circleId).catch(() => null);
    const name = circle?.members.find((m) => m.id === cover.memberId)?.name ?? "them";
    useSync.getState().showToast({ message: `You stood in the gap for ${name}.` });
  } catch (error) {
    if (!isApiError(error, ...DROP_COVER_CODES)) return;
    setPendingCover(null);
    useSync.getState().showToast({ message: apiMessage(error) });
    onCircleError(cover.circleId, error);
  } finally {
    sending = false;
  }
}
