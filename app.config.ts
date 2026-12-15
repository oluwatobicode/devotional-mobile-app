import type { ConfigContext, ExpoConfig } from "expo/config";

// add the google sign-in plugin when an ios client id is set
export default ({ config }: ConfigContext): ExpoConfig => {
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  const iosUrlScheme = iosClientId
    ? `com.googleusercontent.apps.${iosClientId.replace(".apps.googleusercontent.com", "")}`
    : undefined;

  return {
    ...(config as ExpoConfig),
    plugins: [
      ...(config.plugins ?? []),
      ...(iosUrlScheme
        ? [
            ["@react-native-google-signin/google-signin", { iosUrlScheme }] as [
              string,
              object,
            ],
          ]
        : []),
    ],
  };
};
