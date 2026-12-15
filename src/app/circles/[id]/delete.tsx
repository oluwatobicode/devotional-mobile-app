import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Text } from "react-native";

import { Button } from "@/components/Button";
import { SheetView } from "@/components/circles/SheetView";
import { TextField } from "@/components/TextField";
import { DangerButton } from "@/components/you/DangerButton";
import { useDeleteCircle } from "@/hooks/circles/useCircles";
import { apiMessage } from "@/lib/apiMessage";
import { useCircle } from "@/stores/circles";

// delete circle page
export default function DeleteCircleSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circle = useCircle(id);
  const deleteCircle = useDeleteCircle(id);
  const [typed, setTyped] = useState("");

  if (!circle) return null;

  const matches = typed.trim().toLowerCase() === circle.name.trim().toLowerCase();
  const count = circle.members.length;

  // delete the circle
  const remove = () => {
    deleteCircle.mutate(undefined, {
      onSuccess: () => router.dismissTo("/circles"),
      onError: (error) => Alert.alert("Couldn't delete it", apiMessage(error)),
    });
  };

  return (
    <SheetView>
      <Text accessibilityRole="header" className="font-display-bold text-heading-m text-text-primary">
        Delete {circle.name}?
      </Text>
      <Text className="font-sans text-body-m text-text-secondary">
        This removes the board, testimonies and the challenge for all {count} {count === 1 ? "member" : "members"}. It
        cannot be undone.
      </Text>
      <TextField
        label="Type the circle name to confirm"
        value={typed}
        onChangeText={setTyped}
        placeholder={circle.name}
        autoCapitalize="words"
        autoCorrect={false}
        returnKeyType="done"
      />
      <DangerButton label="Delete circle" onPress={remove} disabled={!matches} loading={deleteCircle.isPending} />
      <Button label="Cancel" variant="secondary" onPress={() => router.back()} />
    </SheetView>
  );
}
