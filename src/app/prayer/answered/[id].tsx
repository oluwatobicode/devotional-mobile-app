import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import { UsersGroupRoundedIcon } from "@solar-icons/react-native/linear/users-group-rounded";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Switch, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { ModalHeader } from "@/components/ModalHeader";
import { ScreenView } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { createdDate, daysBetween } from "@/components/prayer/helpers";
import { useThemeColor } from "@/hooks/useThemeColor";
import { type Circle, testimonyTitle } from "@/lib/circles";
import { useCircles } from "@/stores/circles";
import { useInbox } from "@/stores/inbox";
import { usePrayer } from "@/stores/prayer";

// Figma 5.6 · Prayer answered · celebration
// Opened from a prayer point ("Mark answered"). Nothing is saved until the user taps Save,
// so closing with ✕ leaves the point active.
export default function PrayerAnsweredScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const point = usePrayer((s) => s.points.find((p) => p.id === id));
  const markAnswered = usePrayer((s) => s.markAnswered);
  const circles = useCircles((s) => s.circles);
  const addTestimony = useCircles((s) => s.addTestimony);
  const markPointRequestsAnswered = useCircles((s) => s.markPointRequestsAnswered);
  const prayer = useThemeColor("chip-orange-text");
  const purple = useThemeColor("chip-purple-text");
  const off = useThemeColor("border-default");
  const on = useThemeColor("brand-green-fill");
  const thumb = useThemeColor("bg-card");

  const [testimony, setTestimony] = useState(point?.testimony ?? "");

  // "Share with <circle>": the circle this point was shared with, otherwise your first family circle.
  const circle = id ? shareCircle(circles, id) : undefined;
  const request = circle?.requests.find((r) => r.pointId === id);
  // On by default the first time; when editing an answered point, on only if it was shared before.
  const [share, setShare] = useState(
    () => !point?.answeredAt || Boolean(circle?.testimonies.some((t) => t.pointId === id)),
  );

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
    if (circle && share) {
      // Put it on the circle's testimony wall and mark the point's circle requests answered.
      addTestimony(
        circle.id,
        testimonyTitle(point.text),
        testimony.trim() || "God answered this prayer. Thank you for praying with me!",
        point.id,
      );
      markPointRequestsAnswered(point.id);
    }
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
        helper={circle ? "It helps your circle remember what God did." : "It helps you remember what God did."}
        value={testimony}
        onChangeText={setTestimony}
        placeholder="e.g. Visa approved on Tuesday. Thank You, Lord!"
        returnKeyType="done"
        onSubmitEditing={save}
      />

      {/* Figma 5.6: hidden when you're not in any circle you can post in. */}
      {circle ? (
        <View className="flex-row items-center gap-3 rounded-md bg-bg-card px-md py-3">
          <UsersGroupRoundedIcon size={22} color={purple} />
          <View className="flex-1 gap-0.5">
            <Text className="font-sans-semibold text-label-m text-text-primary">Share with {circle.name}</Text>
            <Text className="font-sans text-caption text-text-secondary">
              {request && request.prayedCount > 0
                ? `They prayed with you ${request.prayedCount} ${request.prayedCount === 1 ? "time" : "times"}`
                : "Adds it to their testimony wall"}
            </Text>
          </View>
          <Switch
            value={share}
            onValueChange={setShare}
            trackColor={{ false: off, true: on }}
            ios_backgroundColor={off}
            thumbColor={thumb}
            accessibilityLabel={`Share with ${circle.name}`}
          />
        </View>
      ) : null}
    </ScreenView>
  );
}

/** Where to share an answered point: a circle it was posted in, else the first family circle, else any. */
function shareCircle(circles: Circle[], pointId: string) {
  return (
    circles.find((c) => c.requests.some((r) => r.pointId === pointId)) ??
    circles.find((c) => c.type === "family") ??
    circles[0]
  );
}
