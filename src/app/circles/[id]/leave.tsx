import { router, useLocalSearchParams } from "expo-router";
import { Alert, Text } from "react-native";

import { Button } from "@/components/Button";
import { SheetView } from "@/components/circles/SheetView";
import { DangerButton } from "@/components/you/DangerButton";
import { useLeaveCircle } from "@/hooks/circles/useCircles";
import { apiMessage } from "@/lib/apiMessage";
import { isOwner, nextOwner } from "@/lib/circles";
import { useCircle } from "@/stores/circles";

// leave circle page
export default function LeaveCircleSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circle = useCircle(id);
  const leaveCircle = useLeaveCircle(id);

  if (!circle) return null;

  const heir = isOwner(circle) ? nextOwner(circle) : undefined;
  const message = `Your past ticks stay on the board, but you will stop getting nudges and testimonies.${
    heir ? ` Owner role passes to ${heir.name}.` : ""
  }`;

  // leave the circle
  const leave = () => {
    leaveCircle.mutate(undefined, {
      onSuccess: () => router.dismissTo("/circles"),
      onError: (error) => Alert.alert("Couldn't leave", apiMessage(error)),
    });
  };

  return (
    <SheetView>
      <Text accessibilityRole="header" className="font-display-bold text-heading-m text-text-primary">
        Leave {circle.name}?
      </Text>
      <Text className="font-sans text-body-m text-text-secondary">{message}</Text>
      <DangerButton label="Leave circle" onPress={leave} loading={leaveCircle.isPending} />
      <Button label="Stay in circle" variant="secondary" onPress={() => router.back()} />
    </SheetView>
  );
}
