import * as Sharing from "expo-sharing";
import { type ComponentRef, useRef, useState } from "react";
import { Alert, type View } from "react-native";
import { captureRef } from "react-native-view-shot";

type Options = {
  /** Title of the Android share sheet, e.g. "Share my December". */
  dialogTitle: string;
  /** Output size in pixels. Leave out to use the view's own size. */
  size?: { width: number; height: number };
};

/**
 * Takes a picture of a View and opens the phone's share sheet with it (same idea as the
 * streak milestone story card). Put `ref` on the View (with collapsable={false}), then call `share`.
 * The share sheet also has "Save Image", so this covers saving too.
 */
export function useShareImage({ dialogTitle, size }: Options) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [sharing, setSharing] = useState(false);

  const share = async () => {
    setSharing(true);
    try {
      const uri = await captureRef(ref, { format: "png", result: "tmpfile", ...size });
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert("Sharing isn't available on this device");
        return;
      }
      await Sharing.shareAsync(uri, { mimeType: "image/png", UTI: "public.png", dialogTitle });
    } catch {
      Alert.alert("Couldn't share right now", "Please try again in a moment.");
    } finally {
      setSharing(false);
    }
  };

  return { ref, sharing, share };
}
