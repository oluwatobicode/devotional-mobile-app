import { BellIcon } from "@solar-icons/react-native/linear/bell";
import { ListCheckIcon } from "@solar-icons/react-native/linear/list-check";
import { SunIcon } from "@solar-icons/react-native/linear/sun";
import Slider from "@react-native-community/slider";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { CenterHeader } from "@/components/CenterHeader";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { SettingRow } from "@/components/SettingRow";
import { useThemeColor } from "@/hooks/useThemeColor";
import { formatMinutes } from "@/lib/duration";
import { usePrayer } from "@/stores/prayer";

const MIN = 5;
const MAX = 360;
const PRESETS = [15, 30, 60, 120, 180, 360];

// Figma 2.8 · Prayer timer settings
export default function PrayerSettingsScreen() {
  const saved = usePrayer((s) => s.settings);
  const saveSettings = usePrayer((s) => s.saveSettings);
  // Edit a copy; only Save writes it to the store.
  const [draft, setDraft] = useState(saved);
  const update = (changes: Partial<typeof draft>) => setDraft({ ...draft, ...changes });

  const ink = useThemeColor("text-primary");
  const prayer = useThemeColor("track-prayer");
  const track = useThemeColor("border-default");

  const save = () => {
    saveSettings(draft);
    router.back();
  };

  return (
    <ScreenView footer={<Button label="Save" onPress={save} />}>
      <CenterHeader title="Prayer timer" />

      <View
        className="h-[92px] flex-row items-center gap-3 rounded-[22px] bg-track-prayer px-2"
        style={{ boxShadow: `4px 5px 0px 0px ${ink}` }}
      >
        <Lamb pose="praying" height={76} decorative />
        <View>
          <Text className="font-sans text-[13px] text-text-on-accent">Each prayer session</Text>
          <Text className="font-display text-[34px] leading-[36px] text-text-on-accent">
            {formatMinutes(draft.minutes)}
          </Text>
        </View>
      </View>

      <View className="rounded-[20px] bg-bg-card px-[14px] py-3">
        <SettingRow
          icon={ListCheckIcon}
          title="Split into rounds"
          description="Worship, thanks, requests, listening"
          value={draft.splitRounds}
          onValueChange={(splitRounds) => update({ splitRounds })}
        />
      </View>

      <View className="gap-3 rounded-[20px] bg-bg-card px-[14px] py-[14px]">
        <View className="flex-row items-center justify-between">
          <Text className="font-sans-semibold text-[15px] text-text-primary">Prayer length</Text>
          <Text className="font-sans text-[13px] text-text-secondary">5 min – 6 hours</Text>
        </View>
        <Slider
          minimumValue={MIN}
          maximumValue={MAX}
          step={5}
          value={draft.minutes}
          onValueChange={(minutes) => update({ minutes })}
          minimumTrackTintColor={prayer}
          maximumTrackTintColor={track}
          accessibilityLabel="Prayer length"
        />
        <View className="flex-row flex-wrap gap-2">
          {PRESETS.map((minutes) => {
            const selected = draft.minutes === minutes;
            return (
              <Pressable
                key={minutes}
                onPress={() => update({ minutes })}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                className={`h-[34px] justify-center rounded-full border px-3.5 ${
                  selected ? "border-text-primary bg-brand-ink" : "border-border-default bg-bg-card"
                }`}
              >
                <Text
                  className={`font-sans-semibold text-[13px] ${
                    selected ? "text-text-on-dark" : "text-text-primary"
                  }`}
                >
                  {formatMinutes(minutes)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View className="gap-[22px] rounded-[20px] bg-bg-card px-[14px] py-[14px]">
        <SettingRow
          icon={BellIcon}
          title="Gentle bell"
          description="A soft buzz every 15 min, so you know where you are"
          value={draft.gentleBell}
          onValueChange={(gentleBell) => update({ gentleBell })}
        />
        <SettingRow
          icon={SunIcon}
          title="Keep screen on"
          description="Turn off to save battery on long prayers"
          value={draft.keepScreenOn}
          onValueChange={(keepScreenOn) => update({ keepScreenOn })}
        />
      </View>
    </ScreenView>
  );
}
