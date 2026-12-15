import type { ReactNode } from "react";
import { Text } from "react-native";

type TextLinkProps = {
  children: ReactNode;
  onPress?: () => void;
  tone?: "green" | "ink";
  size?: 13 | 14;
  className?: string;
};

const tones = { green: "text-brand-green", ink: "text-text-primary" };
const sizes = {
  13: "text-[13px] leading-[17px]",
  14: "text-[14px] leading-[18px]",
};

// tappable text link
export function TextLink({
  children,
  onPress,
  tone = "green",
  size = 13,
  className,
}: TextLinkProps) {
  return (
    <Text
      onPress={onPress}
      accessibilityRole="link"
      suppressHighlighting
      className={`font-sans-semibold underline ${tones[tone]} ${sizes[size]} ${className ?? ""}`}
    >
      {children}
    </Text>
  );
}
