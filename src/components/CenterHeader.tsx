import { AltArrowLeftIcon } from "@solar-icons/react-native/linear/alt-arrow-left";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

type CenterHeaderProps = {
  title: string;
  /** "strong" = 16px dark (screen title), "soft" = 13px grey (context, e.g. "Praying about…"). */
  tone?: "strong" | "soft";
  /** Optional button on the right. */
  right?: React.ReactNode;
};

/** Back arrow on the left, title in the middle, optional button on the right. */
export function CenterHeader({ title, tone = "strong", right }: CenterHeaderProps) {
  const ink = useThemeColor("text-primary");

  return (
    <View className="h-7 flex-row items-center justify-center">
      <Pressable
        onPress={() => router.canGoBack() && router.back()}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        className="absolute left-0 active:opacity-60"
      >
        <AltArrowLeftIcon size={24} color={ink} />
      </Pressable>
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        className={`max-w-[70%] ${
          tone === "strong"
            ? "font-sans-semibold text-[16px] text-text-primary"
            : "font-sans text-[13px] text-text-secondary"
        }`}
      >
        {title}
      </Text>
      {right ? <View className="absolute right-0">{right}</View> : null}
    </View>
  );
}
