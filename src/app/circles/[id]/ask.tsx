import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";

import { Button } from "@/components/Button";
import { SheetView } from "@/components/circles/SheetView";
import { TextField } from "@/components/TextField";
import { useCircle, useCircles } from "@/stores/circles";

/** Short enough to read at a glance on the board. */
const MAX_LENGTH = 200;

// "Ask for prayer" on a circle board (no Figma frame: same sheet style as New testimony).
export default function AskForPrayerSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circle = useCircle(id);
  const askForPrayer = useCircles((s) => s.askForPrayer);
  const [text, setText] = useState("");

  if (!circle) return null;

  const ready = text.trim() !== "";

  const post = () => {
    if (!ready) return;
    askForPrayer(circle.id, text);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  return (
    <SheetView>
      <Text accessibilityRole="header" className="font-display-bold text-heading-m text-text-primary">
        Ask for prayer
      </Text>
      <Text className="font-sans text-body-m text-text-secondary">Everyone in {circle.name} will see it.</Text>
      <TextField
        label="What should we pray for?"
        helper={`${text.length}/${MAX_LENGTH}`}
        value={text}
        onChangeText={setText}
        placeholder="e.g. Please pray for my exams on Friday."
        multiline
        maxLength={MAX_LENGTH}
        autoFocus
      />
      <Button label="Post" onPress={post} disabled={!ready} />
      <Button label="Cancel" variant="secondary" onPress={() => router.back()} />
    </SheetView>
  );
}
