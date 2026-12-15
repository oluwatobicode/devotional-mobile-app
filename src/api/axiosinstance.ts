import { create, type AxiosResponse } from "axios";
import Constants from "expo-constants";
import { Platform } from "react-native";

import { getTokens, saveTokens } from "@/api/tokens";
import { useAuth } from "@/stores/auth";
import type { ApiEnvelope, AuthResult } from "@/types/api";

declare module "axios" {
  interface InternalAxiosRequestConfig {
    _retried?: boolean;
  }
}

export const APP_VERSION = Constants.expoConfig?.version ?? "0.0.0";

const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000"
).replace(/\/$/, "");

// shared axios instance for the api
export const axiosInstance = create({
  baseURL: `${API_URL}/v1`,
  timeout: 15_000,
  headers: {
    "X-App-Version": APP_VERSION,
    ...(Platform.OS === "ios" || Platform.OS === "android"
      ? { "X-App-Platform": Platform.OS }
      : {}),
  },
});

// strip the { data } envelope
export function unwrap<T>(res: AxiosResponse<ApiEnvelope<T>>): T {
  return res.data.data;
}

// add the access token to every request
axiosInstance.interceptors.request.use(async (config) => {
  const tokens = await getTokens();
  if (tokens) config.headers.Authorization = `Bearer ${tokens.accessToken}`;
  return config;
});

const SIGNED_IN_AUTH = ["/auth/sign-out", "/auth/verify-email/resend"];
// auth routes that must not trigger a refresh
const skipsRefresh = (url: string) =>
  url.startsWith("/auth/") && !SIGNED_IN_AUTH.includes(url);

let refreshing: Promise<string> | null = null;

// refresh tokens, one at a time
async function refresh(): Promise<string> {
  const tokens = await getTokens();
  if (!tokens) throw new Error("No refresh token");
  const result = unwrap(
    await axiosInstance.post<ApiEnvelope<AuthResult>>("/auth/refresh", {
      refreshToken: tokens.refreshToken,
    }),
  );
  await saveTokens(result);
  if (useAuth.getState().user) useAuth.getState().setUser(result.user);
  return result.accessToken;
}

// refresh and retry on an expired session
axiosInstance.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const url: string = original?.url ?? "";
    const code: string | undefined = error.response?.data?.error?.code;
    const retryable =
      error.response?.status === 401 &&
      (code === "SESSION_EXPIRED" || code === "UNAUTHORIZED") &&
      original &&
      !original._retried &&
      !skipsRefresh(url);
    if (!retryable) return Promise.reject(error);

    original._retried = true;
    const current = await getTokens();
    if (!current) return Promise.reject(error);
    const sentWith = String(original.headers?.Authorization ?? "");
    if (sentWith !== `Bearer ${current.accessToken}`)
      return axiosInstance(original);

    refreshing ??= refresh().finally(() => (refreshing = null));
    try {
      await refreshing;
    } catch (refreshError) {
      return Promise.reject(refreshError);
    }
    return axiosInstance(original);
  },
);

// shorthand get, post, patch and delete
export const api = {
  get: async <T>(url: string, params?: Record<string, string>) =>
    unwrap(await axiosInstance.get<ApiEnvelope<T>>(url, { params })),
  post: async <T>(url: string, body?: unknown) =>
    unwrap(await axiosInstance.post<ApiEnvelope<T>>(url, body)),
  patch: async <T>(url: string, body: unknown) =>
    unwrap(await axiosInstance.patch<ApiEnvelope<T>>(url, body)),
  delete: async <T>(url: string, body?: unknown) =>
    unwrap(
      await axiosInstance.delete<ApiEnvelope<T>>(
        url,
        body === undefined ? undefined : { data: body },
      ),
    ),
};
