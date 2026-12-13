import { CloseCircleIcon } from "@solar-icons/react-native/linear/close-circle";
import * as Sharing from "expo-sharing";
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { Alert, Pressable, Text, useWindowDimensions, View } from "react-native";
import { captureRef } from "react-native-view-shot";

import { Segmented } from "@/components/bible/Segmented";
import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { useThemeColor } from "@/hooks/useThemeColor";
import { getVerse, type VerseRef, verseName } from "@/lib/bible";

// Card colours (Figma 3.9 "Backgrounds"). Full class names so Tailwind can find them.
const BACKGROUNDS = [
  { id: "green", className: "bg-brand-green-fill", label: "Green" },
  { id: "blue", className: "bg-track-bible", label: "Blue" },
  { id: "purple", className: "bg-track-sermon", label: "Purple" },
  { id: "ink", className: "bg-brand-ink", label: "Black" },
  { id: "rose", className: "bg-accent-rose", label: "Rose" },
] as const;

type Shape = "square" | "story";

/** Smaller text for longer verses, so the verse always fits on the card. */
function verseFontSize(text: string, shape: Shape) {
  const base = text.length <= 90 ? 24 : text.length <= 160 ? 21 : text.length <= 260 ? 18 : 15;
  return shape === "story" ? Math.round(base * 0.8) : base;
}

// Figma 3.9 · Share verse as image
export default function ShareVerseScreen() {
  const params = useLocalSearchParams<{ book: string; chapter: string; verse: string }>();
  const ref: VerseRef = { book: params.book, chapter: Number(params.chapter), verse: Number(params.verse) };
  const text = getVerse(ref);

  const ink = useThemeColor("text-primary");
  const { width: screenWidth } = useWindowDimensions();
  const [background, setBackground] = useState<(typeof BACKGROUNDS)[number]["id"]>("green");
  const [shape, setShape] = useState<Shape>("square");
  const [sharing, setSharing] = useState(false);
  // The card view that gets turned into a picture.
  const cardRef = useRef<React.ComponentRef<typeof View>>(null);

  // Square: the full width. Story (9:16): taller, so it is narrower to fit on screen.
  const fullWidth = screenWidth - 44;
  const card =
    shape === "square"
      ? { width: fullWidth, height: fullWidth }
      : { width: Math.round(fullWidth * 1.15 * (9 / 16)), height: Math.round(fullWidth * 1.15) };

  const share = async () => {
    if (!cardRef.current) return;
    setSharing(true);
    try {
      // Take a picture of the card at Instagram-friendly sizes.
      const uri = await captureRef(cardRef, {
        format: "png",
        result: "tmpfile",
        width: 1080,
        height: shape === "square" ? 1080 : 1920,
      });
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert("Sharing is not available on this device.");
        return;
      }
      await Sharing.shareAsync(uri, { mimeType: "image/png", UTI: "public.png", dialogTitle: verseName(ref) });
    } catch {
      Alert.alert("Could not create the image", "Please try again.");
    } finally {
      setSharing(false);
    }
  };

  const bgClass = BACKGROUNDS.find((b) => b.id === background)?.className ?? BACKGROUNDS[0].className;
  const fontSize = text ? verseFontSize(text, shape) : 24;

  return (
    <ScreenView
      footer={text ? <Button label="Share" onPress={share} loading={sharing} /> : null}
    >
      <View className="-my-2 h-11 flex-row items-center justify-between">
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
          <CloseCircleIcon size={26} color={ink} />
        </Pressable>
        <Text accessibilityRole="header" className="font-sans-semibold text-[13px] text-text-secondary">
          Share verse
        </Text>
        <View className="size-6" />
      </View>

      {!text ? (
        <Text className="mt-xl text-center font-sans text-body-m text-text-secondary">This verse could not be found.</Text>
      ) : (
        <>
          {/* The card. collapsable={false} keeps this View real on Android, so it can be captured. */}
          <View className="items-center">
            <View
              ref={cardRef}
              collapsable={false}
              className={`justify-center gap-md overflow-hidden rounded-lg px-xl py-7 ${bgClass}`}
              style={card}
            >
              <Text className="font-scripture text-text-on-dark" style={{ fontSize, lineHeight: fontSize * 1.7 }}>
                &quot;{text}&quot;
              </Text>
              <Text className="font-sans-semibold text-label-m text-text-on-dark">{verseName(ref)}</Text>
              {/* Small "Lamba" watermark in the corner */}
              <View className="absolute bottom-[22px] right-xl flex-row items-center gap-xs">
                <Lamb pose="happy" height={26} decorative />
                <Text className="font-sans-semibold text-[13px] text-text-on-dark">Lamba</Text>
              </View>
            </View>
          </View>

          <Text className="font-sans-semibold text-label-m text-text-primary">Background</Text>
          <View className="flex-row gap-3">
            {BACKGROUNDS.map((b) => {
              const selected = b.id === background;
              return (
                <Pressable
                  key={b.id}
                  onPress={() => setBackground(b.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`${b.label} background`}
                  accessibilityState={{ selected }}
                  className={`size-11 rounded-full active:opacity-80 ${b.className} ${
                    selected ? "border-[3px] border-text-primary" : ""
                  }`}
                />
              );
            })}
          </View>

          <Segmented
            options={[
              { id: "square", label: "Square" },
              { id: "story", label: "Story 9:16" },
            ]}
            value={shape}
            onChange={setShape}
          />
        </>
      )}
    </ScreenView>
  );
}
