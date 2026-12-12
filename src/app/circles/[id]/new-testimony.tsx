import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";

import { Button } from "@/components/Button";
import { SheetView } from "@/components/circles/SheetView";
import { TextField } from "@/components/TextField";
import { useCircles } from "@/stores/circles";

// "+" on the Testimony wall (no Figma frame; uses the sheet style of 6.11).
export default function NewTestimonySheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const addTestimony = useCircles((s) => s.addTestimony);
  const [answered, setAnswered] = useState("");
  const [text, setText] = useState("");

  const ready = answered.trim() !== "" && text.trim() !== "";

  const share = () => {
    addTestimony(id, answered.trim(), text.trim());
    router.back();
  };

  return (
    <SheetView>
      <Text accessibilityRole="header" className="font-display-bold text-heading-m text-text-primary">
        Share a testimony
      </Text>
      <Text className="font-sans text-body-m text-text-secondary">Tell your circle what God did.</Text>
      <TextField
        label="What prayer was answered?"
        value={answered}
        onChangeText={setAnswered}
        placeholder="e.g. Healing for Grandma"
        maxLength={60}
      />
      <TextField
        label="What happened"
        value={text}
        onChangeText={setText}
        placeholder="Grandma came home today…"
        multiline
        maxLength={400}
      />
      <Button label="Share with circle" onPress={share} disabled={!ready} />
      <Button label="Cancel" variant="secondary" onPress={() => router.back()} />
    </SheetView>
  );
}
