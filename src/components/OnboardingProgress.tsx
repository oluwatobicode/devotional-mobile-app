import { View } from "react-native";

export type OnboardingStep = 1 | 2 | 3 | 4;

/** Four bars at the top of the onboarding screens; the first `step` bars are filled. */
export function OnboardingProgress({ step }: { step: OnboardingStep }) {
  return (
    <View
      className="flex-1 flex-row gap-xs"
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${step} of 4`}
    >
      {[1, 2, 3, 4].map((n) => (
        <View
          key={n}
          className={`h-[6px] flex-1 rounded-[3px] ${
            n <= step ? "bg-brand-green-fill" : "bg-border-default"
          }`}
        />
      ))}
    </View>
  );
}
