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
import { useAddTestimony, useMarkRequestAnswered, useRemoveRequest } from "@/hooks/circles/useCircleWall";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiMessage } from "@/lib/apiMessage";
import { ME, testimonyTitle } from "@/lib/circles";
import { useCircle } from "@/stores/circles";
import { usePrayer } from "@/stores/prayer";

// my request page
export default function MyRequestSheet() {
  const { id, requestId } = useLocalSearchParams<{ id: string; requestId: string }>();
  const circle = useCircle(id);
  const markRequestAnswered = useMarkRequestAnswered(id);
  const removeRequest = useRemoveRequest(id);
  const addTestimony = useAddTestimony();
  const request = circle?.requests.find((r) => r.id === requestId);
  const point = usePrayer((s) => s.points.find((p) => p.id === request?.pointId));

  const green = useThemeColor("chip-green-text");
  const rose = useThemeColor("accent-rose");

  const [answering, setAnswering] = useState(false);
  const [testimony, setTestimony] = useState("");

  if (!circle || !request || request.memberId !== ME) return null;

  const hasWall = circle.type !== "partner";
  const people = request.prayedCount;

  // start marking answered
  const startAnswer = () => {
    if (point) {
      router.back();
      router.push(`/prayer/answered/${point.id}`);
    } else {
      setAnswering(true);
    }
  };

  // save the answer
  const saveAnswer = () => {
    markRequestAnswered.mutate(request.id, {
      onSuccess: () => {
        if (hasWall && testimony.trim()) {
          addTestimony.mutate({ circleId: circle.id, answered: testimonyTitle(request.text), text: testimony.trim() });
        }
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.back();
      },
      onError: (error) => Alert.alert("Couldn't mark it answered", apiMessage(error)),
    });
  };

  // confirm removing the request
  const confirmRemove = () =>
    Alert.alert("Remove this request?", "It disappears from the board for everyone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () =>
          removeRequest.mutate(request.id, {
            onSuccess: () => router.back(),
            onError: (error) => Alert.alert("Couldn't remove it", apiMessage(error)),
          }),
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
          <Button label="Mark answered" onPress={saveAnswer} loading={markRequestAnswered.isPending} />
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
