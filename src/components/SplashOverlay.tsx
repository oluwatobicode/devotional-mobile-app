import { Book2Icon } from "@solar-icons/react-native/linear/book-2";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import { PlayCircleIcon } from "@solar-icons/react-native/linear/play-circle";
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import { Lamb } from "@/components/Lamb";
import { useThemeColor } from "@/hooks/useThemeColor";

/** How long the full splash stays on screen after the native one hides. */
const HOLD_MS = 1100;
/** Same size as the native splash image (app.json `imageWidth: 300`), so nothing jumps. */
const LAMB_HEIGHT = 300 / (357 / 291);

const TRACKS = [
  { label: "Bible", Icon: Book2Icon },
  { label: "Prayer", Icon: HandHeartIcon },
  { label: "Sermons", Icon: PlayCircleIcon },
];

/**
 * Figma 1.1 · Splash, the in-app half.
 *
 * The native splash (set in app.json) can only show one centred image: the lamb. When it
 * hides, this view is already showing the lamb in exactly the same spot, then fades in the
 * name and tagline underneath, waits a moment, and fades itself out to reveal the app.
 */
export function SplashOverlay({ onDone }: { onDone: () => void }) {
  const onDark = useThemeColor("text-on-dark");

  useEffect(() => {
    const id = setTimeout(onDone, HOLD_MS);
    return () => clearTimeout(id);
  }, [onDone]);

  return (
    <Animated.View
      exiting={FadeOut.duration(350)}
      style={StyleSheet.absoluteFill}
      className="items-center justify-center bg-brand-green-fill"
      accessibilityLabel="Lamba. Grow in the Word, one day at a time"
    >
      {/* The lamb sits dead centre, like the native splash. The text hangs below it. */}
      <View>
        <Lamb pose="at-the-cross" height={LAMB_HEIGHT} decorative />

        <Animated.View
          entering={FadeIn.duration(400)}
          className="absolute -left-xl -right-xl top-full items-center pt-[18px]"
        >
          <Text className="font-display text-[46px] leading-[56px] tracking-[-1px] text-text-on-dark">
            Lamba
          </Text>
          <Text className="mt-[6px] font-sans text-[15px] text-text-on-dark">
            Grow in the Word, one day at a time
          </Text>
          <View className="mt-[18px] flex-row gap-lg">
            {TRACKS.map(({ label, Icon }) => (
              <View key={label} className="flex-row items-center gap-xs">
                <Icon size={18} color={onDark} />
                <Text className="font-sans text-[14px] text-text-on-dark">{label}</Text>
              </View>
            ))}
          </View>
        </Animated.View>
      </View>
    </Animated.View>
  );
}
