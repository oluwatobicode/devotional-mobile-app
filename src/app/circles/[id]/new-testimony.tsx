import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Text } from "react-native";

import { Button } from "@/components/Button";
import { SheetView } from "@/components/circles/SheetView";
import { TextField } from "@/components/TextField";
import { useAddTestimony } from "@/hooks/circles/useCircleWall";
import { apiMessage } from "@/lib/apiMessage";

// new testimony page
export default function NewTestimonySheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const addTestimony = useAddTestimony();
  const [answered, setAnswered] = useState("");
  const [text, setText] = useState("");

  const ready = answered.trim() !== "" && text.trim() !== "";

  // share the testimony
  const share = () => {
    addTestimony.mutate(
      { circleId: id, answered: answered.trim(), text: text.trim() },
      {
        onSuccess: () => router.back(),
        onError: (error) => Alert.alert("Couldn't share it", apiMessage(error)),
      },
    );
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
      <Button label="Share with circle" onPress={share} disabled={!ready} loading={addTestimony.isPending} />
      <Button label="Cancel" variant="secondary" onPress={() => router.back()} />
    </SheetView>
  );
}
