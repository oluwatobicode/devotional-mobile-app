import { AltArrowLeftIcon } from "@solar-icons/react-native/linear/alt-arrow-left";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

type CenterHeaderProps = {
  title: string;
  tone?: "strong" | "soft";
  right?: React.ReactNode;
};

// header with back arrow, centered title and optional right button
export function CenterHeader({ title, tone = "strong", right }: CenterHeaderProps) {
  const ink = useThemeColor("text-primary");

  return (
    <View className="-my-2 h-11 flex-row items-center justify-center">
      <Pressable
        onPress={() => router.canGoBack() && router.back()}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        className="absolute left-0 size-11 justify-center active:opacity-60"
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
