import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Text } from "react-native";

import { Button } from "@/components/Button";
import { SheetView } from "@/components/circles/SheetView";
import { TextField } from "@/components/TextField";
import { useAskForPrayer } from "@/hooks/circles/useCircleWall";
import { apiMessage } from "@/lib/apiMessage";
import { useCircle } from "@/stores/circles";

const MAX_LENGTH = 200;

// ask for prayer page
export default function AskForPrayerSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circle = useCircle(id);
  const askForPrayer = useAskForPrayer();
  const [text, setText] = useState("");

  if (!circle) return null;

  const ready = text.trim() !== "";

  // post the request
  const post = () => {
    if (!ready) return;
    askForPrayer.mutate(
      { circleIds: [circle.id], text: text.trim() },
      {
        onSuccess: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          router.back();
        },
        onError: (error) => Alert.alert("Couldn't post it", apiMessage(error)),
      },
    );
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
      <Button label="Post" onPress={post} disabled={!ready} loading={askForPrayer.isPending} />
      <Button label="Cancel" variant="secondary" onPress={() => router.back()} />
    </SheetView>
  );
}
