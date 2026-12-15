import type { User } from "@/stores/auth";

export interface ApiEnvelope<T> {
  data: T;
}

export interface ApiErrorBody {
  error: { code: string; message: string };
}

export interface AuthResult {
  user: User;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export type SignInMethod = "password" | "google" | "apple";

export interface MeResponse {
  user: User;
  signInMethods: SignInMethod[];
}

export type Confirmation =
  | { password: string }
  | { provider: "google"; idToken: string }
  | { provider: "apple"; identityToken: string };

export type ProfileChanges = {
  name?: string;
  email?: string;
  campus?: string;
  timezone?: string;
};

export type AppleSignInInput = {
  identityToken: string;
  authorizationCode?: string | null;
  name?: string | { givenName?: string | null; familyName?: string | null };
};
