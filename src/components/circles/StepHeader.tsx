import { AltArrowLeftIcon } from "@solar-icons/react-native/linear/alt-arrow-left";
import { CloseCircleIcon } from "@solar-icons/react-native/linear/close-circle";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

/** "New circle · 2 of 3" with three progress bars. Step 1 has ✕, later steps a back arrow. */
export function StepHeader({ step }: { step: 1 | 2 | 3 }) {
  const ink = useThemeColor("text-primary");

  return (
    <View className="gap-3">
      <View className="-my-2 h-11 flex-row items-center justify-center">
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={step === 1 ? "Close" : "Go back"}
          className="absolute left-0 active:opacity-60"
        >
          {step === 1 ? <CloseCircleIcon size={24} color={ink} /> : <AltArrowLeftIcon size={24} color={ink} />}
        </Pressable>
        <Text accessibilityRole="header" className="font-sans-semibold text-[13px] text-text-secondary">
          New circle · {step} of 3
        </Text>
      </View>
      <View className="flex-row gap-xs" accessibilityRole="progressbar" accessibilityLabel={`Step ${step} of 3`}>
        {[1, 2, 3].map((n) => (
          <View
            key={n}
            className={`h-[5px] flex-1 rounded-[3px] ${n <= step ? "bg-brand-green-fill" : "bg-border-default"}`}
          />
        ))}
      </View>
    </View>
  );
}
