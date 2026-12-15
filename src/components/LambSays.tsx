import type { ReactNode } from "react";
import { View } from "react-native";

import { Lamb, type LambPose } from "./Lamb";
import { SpeechBubble } from "./SpeechBubble";

type LambSaysProps = {
  pose: LambPose;
  children: ReactNode;
};

// lamb with a speech bubble
export function LambSays({ pose, children }: LambSaysProps) {
  return (
    <View className="flex-row items-center gap-xs">
      <Lamb pose={pose} height={105} decorative />
      <SpeechBubble className="flex-1">{children}</SpeechBubble>
    </View>
  );
}
