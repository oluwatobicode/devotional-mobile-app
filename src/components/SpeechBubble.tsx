import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

type SpeechBubbleProps = {
  children: ReactNode;
  className?: string;
};

// speech bubble for lamb messages
export function SpeechBubble({ children, className }: SpeechBubbleProps) {
  const shadow = useThemeColor("shadow-bubble");

  return (
    <View
      style={{ boxShadow: `0px 4px 0px 0px ${shadow}` }}
      className={`rounded-[22px] bg-bg-card px-md py-3 ${className ?? ""}`}
    >
      <Text className="font-bubble text-[15px] leading-[20px] uppercase text-text-primary">
        {children}
      </Text>
    </View>
  );
}
