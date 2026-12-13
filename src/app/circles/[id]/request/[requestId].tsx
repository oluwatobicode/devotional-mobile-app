import { CheckCircleIcon } from "@solar-icons/react-native/linear/check-circle";
import { TrashBinMinimalisticIcon } from "@solar-icons/react-native/linear/trash-bin-minimalistic";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { ActionRow } from "@/components/circles/ActionRow";
import { AnsweredChip } from "@/components/circles/CircleRequests";
import { SheetView } from "@/components/circles/SheetView";
import { TextField } from "@/components/TextField";
import { useThemeColor } from "@/hooks/useThemeColor";
import { ME, testimonyTitle } from "@/lib/circles";
import { useCircle, useCircles } from "@/stores/circles";
import { usePrayer } from "@/stores/prayer";

// Tapping your own request on a circle board (no Figma frame: uses the 6.4 actions sheet style).
export default function MyRequestSheet() {
  const { id, requestId } = useLocalSearchParams<{ id: string; requestId: string }>();
  const circle = useCircle(id);
  const markRequestAnswered = useCircles((s) => s.markRequestAnswered);
  const removeRequest = useCircles((s) => s.removeRequest);
  const addTestimony = useCircles((s) => s.addTestimony);
  const request = circle?.requests.find((r) => r.id === requestId);
  // The prayer point this request came from, if it still exists.
  const point = usePrayer((s) => s.points.find((p) => p.id === request?.pointId));

  const green = useThemeColor("chip-green-text");
  const rose = useThemeColor("accent-rose");

  /** "Mark answered" without a prayer point opens a small testimony step in this sheet. */
  const [answering, setAnswering] = useState(false);
  const [testimony, setTestimony] = useState("");

  if (!circle || !request || request.memberId !== ME) return null;

  // Partner circles have no testimony wall on their board.
  const hasWall = circle.type !== "partner";
  const people = request.prayedCount;

  const startAnswer = () => {
    if (point) {
      // Linked to a prayer point: celebrate on "God answered!" (Figma 5.6), which also updates this request.
      router.back();
      router.push(`/prayer/answered/${point.id}`);
    } else {
      setAnswering(true);
    }
  };

  const saveAnswer = () => {
    markRequestAnswered(circle.id, request.id);
    if (hasWall && testimony.trim()) addTestimony(circle.id, testimonyTitle(request.text), testimony.trim());
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  const confirmRemove = () =>
    Alert.alert("Remove this request?", "It disappears from the board for everyone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          router.back();
          removeRequest(circle.id, request.id);
        },
      },
    ]);

  return (
    <SheetView>
      <View className="flex-row items-center justify-between">
        <Text accessibilityRole="header" className="font-sans-bold text-heading-s text-text-primary">
          Your prayer request
        </Text>
        {request.answeredAt ? <AnsweredChip /> : null}
      </View>
      <Text className="font-sans text-[16px] leading-[22px] text-text-primary">“{request.text}”</Text>
      <Text className="font-sans-semibold text-[13px] text-brand-green">
        {people === 0 ? "No one has prayed yet" : `${people} ${people === 1 ? "person" : "people"} prayed`}
      </Text>

      {answering ? (
        <>
          {hasWall ? (
            <TextField
              label="Your testimony (optional)"
              helper="It goes on the testimony wall so your circle can rejoice with you."
              value={testimony}
              onChangeText={setTestimony}
              placeholder="e.g. Passed my exams. Thank You, Lord!"
              multiline
              maxLength={400}
              autoFocus
            />
          ) : null}
          <Button label="Mark answered" onPress={saveAnswer} />
          <Button label="Back" variant="secondary" onPress={() => setAnswering(false)} />
        </>
      ) : (
        <>
          <View className="h-px bg-border-default" />
          {request.answeredAt ? null : (
            <ActionRow
              icon={<CheckCircleIcon size={20} color={green} />}
              box="bg-chip-green-bg"
              title="Mark answered"
              description={point ? "Celebrate on your prayer point." : "Tell your circle God answered."}
              onPress={startAnswer}
            />
          )}
          <ActionRow
            icon={<TrashBinMinimalisticIcon size={20} color={rose} />}
            box="bg-bg-muted"
            title="Remove"
            titleClass="text-accent-rose"
            description="Take it off the board."
            onPress={confirmRemove}
          />
          <View className="pt-xs">
            <Button label="Close" variant="secondary" onPress={() => router.back()} />
          </View>
        </>
      )}
    </SheetView>
  );
}
