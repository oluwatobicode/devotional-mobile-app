import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { ModalHeader } from "@/components/ModalHeader";
import { ScreenView } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { createdDate, daysBetween } from "@/components/prayer/helpers";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useInbox } from "@/stores/inbox";
import { usePrayer } from "@/stores/prayer";

// Figma 5.6 · Prayer answered · celebration
// Opened from a prayer point ("Mark answered"). Nothing is saved until the user taps Save,
// so closing with ✕ leaves the point active.
export default function PrayerAnsweredScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const point = usePrayer((s) => s.points.find((p) => p.id === id));
  const markAnswered = usePrayer((s) => s.markAnswered);
  const prayer = useThemeColor("chip-orange-text");

  const [testimony, setTestimony] = useState(point?.testimony ?? "");

  if (!point) {
    return (
      <ScreenView footer={<Button label="Close" variant="secondary" onPress={() => router.back()} />}>
        <ModalHeader />
        <Text className="text-center font-sans text-body-m text-text-secondary">
          This prayer point was removed.
        </Text>
      </ScreenView>
    );
  }

  const save = () => {
    // First time only (this screen also edits the testimony of an answered point).
    if (!point.answeredAt) {
      useInbox.getState().addItem({
        id: `answered-${point.id}`,
        title: `God answered! ${point.text}`,
        body: "You marked it answered. Look back on His faithfulness in your journal.",
        icon: "answered",
        href: `/prayer/${point.id}`,
      });
    }
    markAnswered(point.id, testimony);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  // "Prayed for 19 days · Proverbs 3:5–6"
  const created = createdDate(point);
  const details = [
    created ? `Prayed for ${daysBetween(created, new Date())} days` : null,
    point.verses[0]?.ref,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <ScreenView footer={<Button label="Save" onPress={save} />}>
      <ModalHeader />

      <View className="items-center">
        <Lamb pose="party" height={170} decorative />
      </View>
      <Text accessibilityRole="header" className="text-center font-display text-display-l text-text-primary">
        God answered!
      </Text>

      <View className="flex-row items-center gap-sm rounded-md bg-bg-card px-md py-3">
        <HandHeartIcon size={22} color={prayer} />
        <View className="flex-1 gap-[3px]">
          <Text className="font-sans-semibold text-[15px] leading-[20px] text-text-primary">{point.text}</Text>
          {details ? <Text className="font-sans text-caption text-text-secondary">{details}</Text> : null}
        </View>
      </View>

      <TextField
        label="Your testimony (optional)"
        helper="It helps you remember what God did."
        value={testimony}
        onChangeText={setTestimony}
        placeholder="e.g. Visa approved on Tuesday. Thank You, Lord!"
        returnKeyType="done"
        onSubmitEditing={save}
      />
    </ScreenView>
  );
}
