import { router, useLocalSearchParams } from "expo-router";
import { Text } from "react-native";

import { Button } from "@/components/Button";
import { SheetView } from "@/components/circles/SheetView";
import { DangerButton } from "@/components/you/DangerButton";
import { isOwner, nextOwner } from "@/lib/circles";
import { useCircle, useCircles } from "@/stores/circles";

// Figma 6.11 · Leave circle
export default function LeaveCircleSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circle = useCircle(id);
  const leaveCircle = useCircles((s) => s.leaveCircle);

  if (!circle) return null;

  const heir = isOwner(circle) ? nextOwner(circle) : undefined;
  const message =
    circle.type === "church"
      ? "You will stop getting updates from this church-wide circle. You can join again any time."
      : `Your past ticks stay on the board, but you will stop getting nudges and testimonies.${
          heir ? ` Owner role passes to ${heir.name}.` : ""
        }`;

  const leave = () => {
    // Go back to the Circles tab first, so the circle screens don't flash "not found".
    router.dismissTo("/circles");
    leaveCircle(circle.id);
  };

  return (
    <SheetView>
      <Text accessibilityRole="header" className="font-display-bold text-heading-m text-text-primary">
        Leave {circle.name}?
      </Text>
      <Text className="font-sans text-body-m text-text-secondary">{message}</Text>
      <DangerButton label="Leave circle" onPress={leave} />
      <Button label="Stay in circle" variant="secondary" onPress={() => router.back()} />
    </SheetView>
  );
}
