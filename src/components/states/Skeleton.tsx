import type { ReactNode } from "react";
import { Text, View, type DimensionValue } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TAB_BAR_HEIGHT, useTabBarBottom } from "@/components/TabScreen";

type SkeletonProps = {
  width?: DimensionValue;
  height: number;
  /** Corner radius. Defaults to half the height (a pill). */
  radius?: number;
  /**
   * "soft" = bg-muted, for big blocks and blocks on the page.
   * "strong" = border-default, for lines inside a soft block (Figma uses both).
   */
  tone?: "soft" | "strong";
  /** Stretch to share a row with siblings (like flex-1). */
  grow?: boolean;
};

/** One grey placeholder shape (Figma "Skeleton"). */
export function Skeleton({ width, height, radius, tone = "strong", grow = false }: SkeletonProps) {
  return (
    <View
      className={`${tone === "soft" ? "bg-bg-muted" : "bg-border-default"} ${grow ? "flex-1" : ""}`}
      style={{ width, height, borderRadius: radius ?? height / 2 }}
    />
  );
}

/** A soft rounded box that holds strong skeleton lines (e.g. a card being loaded). */
export function SkeletonCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <View className={`overflow-hidden bg-bg-muted ${className}`}>{children}</View>;
}

// One gentle pulse for the whole page (cheaper than animating every shape).
// Reanimated 4 runs CSS-style animations on the UI thread: no effects or timers needed.
const pulse = {
  animationName: { from: { opacity: 1 }, to: { opacity: 0.55 } },
  animationDuration: "900ms",
  animationIterationCount: "infinite",
  animationDirection: "alternate",
  animationTimingFunction: "ease-in-out",
} as const;

type SkeletonScreenProps = {
  children: ReactNode;
  /** Small grey line near the bottom, e.g. "Getting your day ready…". */
  caption: string;
  /** Tab screens leave room for the floating tab bar; pushed screens don't. */
  tab?: boolean;
  /** Space between the shapes. */
  gap?: number;
};

/**
 * Page layout for a loading screen (Figma 11.3–11.7): skeleton shapes at the top and a
 * caption just above the tab bar. Screen readers hear the caption only.
 */
export function SkeletonScreen({ children, caption, tab = true, gap = 16 }: SkeletonScreenProps) {
  const insets = useSafeAreaInsets();
  const barBottom = useTabBarBottom();
  const reduceMotion = useReducedMotion();
  // Same padding as TabScreen (tabs) or ScreenView (pushed screens), so nothing jumps
  // when the real content replaces the skeleton.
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
