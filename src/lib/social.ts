import { Platform } from "react-native";

type GoogleModule = typeof import("@react-native-google-signin/google-signin");
type AppleModule = typeof import("expo-apple-authentication");

// require a module, or null if missing
const load = <T>(name: () => T): T | null => {
  try {
    return name();
  } catch {
    return null;
  }
};

/* eslint-disable @typescript-eslint/no-require-imports -- lazy: older builds lack these */
const google = load(
  () => require("@react-native-google-signin/google-signin") as GoogleModule,
);
const apple =
  Platform.OS === "ios"
    ? load(() => require("expo-apple-authentication") as AppleModule)
    : null;
/* eslint-enable @typescript-eslint/no-require-imports */

const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

export class SocialUnavailableError extends Error {}

let configured = false;

// google sign-in, returns an id token
export async function getGoogleIdToken(): Promise<string | null> {
  if (!google)
    throw new SocialUnavailableError(
      "Google sign-in needs the newest version of the app.",
    );
  if (!WEB_CLIENT_ID || (Platform.OS === "ios" && !IOS_CLIENT_ID)) {
    throw new SocialUnavailableError(
      "Signing in with Google isn't set up yet. Please use your email for now.",
    );
  }
  const { GoogleSignin, isSuccessResponse, isErrorWithCode, statusCodes } =
    google;
  if (!configured) {
    GoogleSignin.configure({
      webClientId: WEB_CLIENT_ID,
      iosClientId: IOS_CLIENT_ID,
    });
    configured = true;
  }
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    await GoogleSignin.signOut().catch(() => null);
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return null;
    if (!response.data.idToken)
      throw new Error(
        "Google didn't give us a sign-in token. Please try again.",
      );
    return response.data.idToken;
  } catch (e) {
    if (
      isErrorWithCode(e) &&
      e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE
    ) {
      throw new SocialUnavailableError(
        "Google sign-in needs Google Play services on this phone.",
      );
    }
    if (isErrorWithCode(e) && e.code === statusCodes.IN_PROGRESS) return null;
    throw e;
  }
}

export const appleSignInSupported = apple !== null;

export type AppleCredential = {
  identityToken: string;
  authorizationCode: string | null;
  name: { givenName: string | null; familyName: string | null } | null;
};

// sign-in with apple
export async function getAppleCredential(): Promise<AppleCredential | null> {
  if (!apple || !(await apple.isAvailableAsync())) {
    throw new SocialUnavailableError(
      "Sign in with Apple isn't available on this phone.",
    );
  }
  try {
    const credential = await apple.signInAsync({
      requestedScopes: [
        apple.AppleAuthenticationScope.FULL_NAME,
        apple.AppleAuthenticationScope.EMAIL,
      ],
    });
    if (!credential.identityToken)
      throw new Error(
        "Apple didn't give us a sign-in token. Please try again.",
      );
    const { givenName = null, familyName = null } = credential.fullName ?? {};
    return {
      identityToken: credential.identityToken,
      authorizationCode: credential.authorizationCode,
      name: givenName || familyName ? { givenName, familyName } : null,
    };
  } catch (e) {
    if (
      e &&
      typeof e === "object" &&
      "code" in e &&
      e.code === "ERR_REQUEST_CANCELED"
    )
      return null;
    throw e;
  }
}

// provider to confirm it's you with
export function confirmProvider(
  methods: readonly string[],
): "google" | "apple" | null {
  if (methods.includes("apple") && appleSignInSupported) return "apple";
  if (methods.includes("google")) return "google";
  if (methods.includes("apple")) return "apple";
  return null;
}

// fresh provider sign-in to confirm it's you
export async function confirmWithProvider(
  provider: "google" | "apple",
): Promise<
  | { provider: "google"; idToken: string }
  | { provider: "apple"; identityToken: string }
  | null
> {
  if (provider === "google") {
    const idToken = await getGoogleIdToken();
    return idToken ? { provider, idToken } : null;
  }
  const credential = await getAppleCredential();
  return credential
    ? { provider, identityToken: credential.identityToken }
    : null;
}
