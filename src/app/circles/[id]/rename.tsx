import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Text } from "react-native";

import { Button } from "@/components/Button";
import { SheetView } from "@/components/circles/SheetView";
import { TextField } from "@/components/TextField";
import { useUpdateCircle } from "@/hooks/circles/useCircles";
import { apiMessage } from "@/lib/apiMessage";
import { useCircle } from "@/stores/circles";

// rename circle page
export default function RenameCircleSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circle = useCircle(id);
  const update = useUpdateCircle(id);
  const [name, setName] = useState(circle?.name ?? "");

  if (!circle) return null;

  // save the new name
  const save = () => {
    update.mutate(
      { name: name.trim() },
      {
        onSuccess: () => router.back(),
        onError: (error) => Alert.alert("Couldn't rename it", apiMessage(error)),
      },
    );
  };

  return (
    <SheetView>
      <Text accessibilityRole="header" className="font-display-bold text-heading-m text-text-primary">
        Rename circle
      </Text>
      <TextField
        label="Circle name"
        value={name}
        onChangeText={setName}
        autoFocus
        maxLength={40}
        returnKeyType="done"
        onSubmitEditing={() => name.trim() && save()}
      />
      <Button label="Save" onPress={save} disabled={!name.trim()} loading={update.isPending} />
      <Button label="Cancel" variant="secondary" onPress={() => router.back()} />
    </SheetView>
  );
}
