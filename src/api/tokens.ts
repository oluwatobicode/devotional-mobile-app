type SecureStoreModule = typeof import("expo-secure-store");

let SecureStore: SecureStoreModule | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- lazy: older builds lack it
  SecureStore = require("expo-secure-store") as SecureStoreModule;
} catch {
  console.warn(
    "expo-secure-store isn't in this build. Rebuild the dev client to keep sign-in.",
  );
}

const ACCESS = "lamba.accessToken";
const REFRESH = "lamba.refreshToken";

export type Tokens = { accessToken: string; refreshToken: string };

let cache: Tokens | null = null;
let loaded = false;

// read the saved tokens
export async function getTokens(): Promise<Tokens | null> {
  if (loaded) return cache;
  try {
    const [accessToken, refreshToken] = await Promise.all([
      SecureStore?.getItemAsync(ACCESS),
      SecureStore?.getItemAsync(REFRESH),
    ]);
    cache = accessToken && refreshToken ? { accessToken, refreshToken } : null;
  } catch {
    cache = null;
  }
  loaded = true;
  return cache;
}

// save a new token pair
export async function saveTokens(tokens: Tokens) {
  cache = tokens;
  loaded = true;
  await Promise.all([
    SecureStore?.setItemAsync(ACCESS, tokens.accessToken),
    SecureStore?.setItemAsync(REFRESH, tokens.refreshToken),
  ]);
}

// forget the tokens
export async function clearTokens() {
  cache = null;
  loaded = true;
  await Promise.all([
    SecureStore?.deleteItemAsync(ACCESS),
    SecureStore?.deleteItemAsync(REFRESH),
  ]).catch(() => {});
}
