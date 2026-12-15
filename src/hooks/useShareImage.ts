import * as Sharing from "expo-sharing";
import { type ComponentRef, useRef, useState } from "react";
import { Alert, type View } from "react-native";
import { captureRef } from "react-native-view-shot";

type Options = {
  dialogTitle: string;
  size?: { width: number; height: number };
};

// capture a view and open the share sheet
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
