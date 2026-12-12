import { ActivityIndicator, Pressable, Text } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

type DangerButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
};

/** Rose pill button for actions that can't be undone (Figma Button · Danger). */
export function DangerButton({ label, onPress, disabled = false, loading = false }: DangerButtonProps) {
  const isDisabled = disabled || loading;
  const white = useThemeColor("text-on-fill");

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      className={`h-14 w-full items-center justify-center rounded-full bg-accent-rose px-xl ${
        isDisabled ? "opacity-50" : "active:opacity-80"
      }`}
    >
      {loading ? (
        <ActivityIndicator color={white} />
      ) : (
        <Text className="font-sans-semibold text-[17px] leading-[22px] text-text-on-fill">{label}</Text>
      )}
    </Pressable>
  );
}
