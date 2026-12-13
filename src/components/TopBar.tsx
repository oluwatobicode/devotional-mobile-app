import { AltArrowLeftIcon } from "@solar-icons/react-native/linear/alt-arrow-left";
import { CloseCircleIcon } from "@solar-icons/react-native/linear/close-circle";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";
import { OnboardingProgress, type OnboardingStep } from "./OnboardingProgress";

type TopBarProps = {
  /** Shows the onboarding progress bars. */
  step?: OnboardingStep;
  /** Shows a small grey title next to the back arrow, e.g. "Sign in". */
  title?: string;
  /** "close" shows a ✕ instead of the back arrow. */
  variant?: "back" | "close";
  /** Grey text on the far right (close variant only), e.g. "You can do this later". */
  right?: string;
  /** What the arrow / ✕ does. Defaults to going back. */
  onPress?: () => void;
};

export function TopBar({ step, title, variant = "back", right, onPress }: TopBarProps) {
  const ink = useThemeColor("text-primary");
  const goBack = onPress ?? (() => router.canGoBack() && router.back());
  const isClose = variant === "close";

  return (
    // 44px tall so the whole button is tappable on Android (taps outside a parent's bounds are
    // ignored there), with -8px margins so it still takes 28px of the page.
    <View className={`-my-2 h-11 flex-row items-center gap-md ${isClose ? "justify-between" : ""}`}>
      <Pressable
        onPress={goBack}
        accessibilityRole="button"
        accessibilityLabel={isClose ? "Close" : "Go back"}
        className="size-11 justify-center active:opacity-60"
      >
        {isClose ? (
          <CloseCircleIcon size={26} color={ink} />
        ) : (
          <AltArrowLeftIcon size={24} color={ink} />
        )}
      </Pressable>

      {step ? <OnboardingProgress step={step} /> : null}

      {title || right ? (
        <Text className="font-sans-semibold text-[13px] text-text-secondary">
          {title ?? right}
        </Text>
      ) : null}
    </View>
  );
}
