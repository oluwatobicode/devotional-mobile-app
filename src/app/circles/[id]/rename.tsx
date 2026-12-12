import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";

import { Button } from "@/components/Button";
import { SheetView } from "@/components/circles/SheetView";
import { TextField } from "@/components/TextField";
import { useCircle, useCircles } from "@/stores/circles";

// Rename sheet, opened from "Name" on Circle settings (no Figma frame; uses the sheet style of 6.11).
export default function RenameCircleSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circle = useCircle(id);
  const renameCircle = useCircles((s) => s.renameCircle);
  const [name, setName] = useState(circle?.name ?? "");

  if (!circle) return null;

  const save = () => {
    renameCircle(circle.id, name.trim());
    router.back();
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
      <Button label="Save" onPress={save} disabled={!name.trim()} />
      <Button label="Cancel" variant="secondary" onPress={() => router.back()} />
    </SheetView>
  );
}
