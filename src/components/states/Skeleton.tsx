import type { ReactNode } from "react";
import { Text, View, type DimensionValue } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TAB_BAR_HEIGHT, useTabBarBottom } from "@/components/TabScreen";

type SkeletonProps = {
  width?: DimensionValue;
  height: number;
  radius?: number;
  tone?: "soft" | "strong";
  grow?: boolean;
};

// grey placeholder shape
export function Skeleton({ width, height, radius, tone = "strong", grow = false }: SkeletonProps) {
  return (
    <View
      className={`${tone === "soft" ? "bg-bg-muted" : "bg-border-default"} ${grow ? "flex-1" : ""}`}
      style={{ width, height, borderRadius: radius ?? height / 2 }}
    />
  );
}

// soft card holding skeleton lines
export function SkeletonCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <View className={`overflow-hidden bg-bg-muted ${className}`}>{children}</View>;
}

const pulse = {
  animationName: { from: { opacity: 1 }, to: { opacity: 0.55 } },
  animationDuration: "900ms",
  animationIterationCount: "infinite",
  animationDirection: "alternate",
  animationTimingFunction: "ease-in-out",
} as const;

type SkeletonScreenProps = {
  children: ReactNode;
  caption: string;
  tab?: boolean;
  gap?: number;
};

// loading screen layout
export function SkeletonScreen({ children, caption, tab = true, gap = 16 }: SkeletonScreenProps) {
  const insets = useSafeAreaInsets();
  const barBottom = useTabBarBottom();
  const reduceMotion = useReducedMotion();
  const top = insets.top + (tab ? 8 : 14);
  const bottom = tab ? barBottom + TAB_BAR_HEIGHT + 24 : Math.max(insets.bottom, 24);

  return (
    <View
      className={`flex-1 justify-between bg-bg-app ${tab ? "px-[22px]" : "px-xl"}`}
      style={{ paddingTop: top, paddingBottom: bottom }}
      accessible
      accessibilityLabel={caption}
      accessibilityState={{ busy: true }}
    >
      <Animated.View style={[{ gap }, reduceMotion ? undefined : pulse]}>
        {children}
      </Animated.View>
      <Text className="text-center font-sans text-caption text-text-secondary">{caption}</Text>
    </View>
  );
}
