import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

type ButtonVariant = "primary" | "secondary" | "prayer";

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  /** Optional icon before the label, e.g. Book2Icon. Takes the label's colour. */
  icon?: React.ComponentType<{ size?: number; color?: string }>;
};

const boxStyles: Record<ButtonVariant, string> = {
  primary: "bg-brand-green-fill",
  secondary: "bg-bg-card border-[1.5px] border-border-default",
  prayer: "bg-track-prayer",
};

const labelStyles: Record<ButtonVariant, string> = {
  primary: "text-text-on-dark",
  secondary: "text-text-primary",
  prayer: "text-text-on-accent",
};

// The spinner and icon use the same colour as the label, so they follow dark mode too.
const spinnerTokens = {
  primary: "text-on-dark",
  secondary: "text-primary",
  prayer: "text-on-accent",
} as const;

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  icon: Icon,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const spinnerColor = useThemeColor(spinnerTokens[variant]);

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      className={`h-14 w-full items-center justify-center rounded-full px-xl ${
        boxStyles[variant]
      } ${isDisabled ? "opacity-50" : "active:opacity-80"}`}
    >
      {loading ? (
        <ActivityIndicator color={spinnerColor} />
      ) : (
        <View className="flex-row items-center gap-sm">
          {Icon ? <Icon size={22} color={spinnerColor} /> : null}
          <Text
            className={`font-sans-semibold text-[17px] leading-[22px] ${labelStyles[variant]}`}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
