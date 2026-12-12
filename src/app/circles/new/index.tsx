import { HeartIcon } from "@solar-icons/react-native/linear/heart";
import { HomeSmileIcon } from "@solar-icons/react-native/linear/home-smile";
import { UsersGroupRoundedIcon } from "@solar-icons/react-native/linear/users-group-rounded";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { OptionCard } from "@/components/circles/OptionCard";
import { StepHeader } from "@/components/circles/StepHeader";
import { ScreenView } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { useThemeColor } from "@/hooks/useThemeColor";
import { CIRCLE_TYPES } from "@/lib/circles";

type NewType = (typeof CIRCLE_TYPES)[number]["id"];

// Figma 7.1 · Create circle · name & type
export default function NewCircleScreen() {
  // Set when started from a tile on Challenges (6.5), so step 2 has it picked already.
  const { challenge } = useLocalSearchParams<{ challenge?: string }>();
  const [name, setName] = useState("");
  const [type, setType] = useState<NewType>("family");
  const green = useThemeColor("chip-green-text");
  const purple = useThemeColor("chip-purple-text");
  const orange = useThemeColor("chip-orange-text");

  const icons: Record<NewType, { icon: React.ReactNode; box: string }> = {
    family: { icon: <HomeSmileIcon size={20} color={green} />, box: "bg-chip-green-bg" },
    group: { icon: <UsersGroupRoundedIcon size={20} color={purple} />, box: "bg-chip-purple-bg" },
    partner: { icon: <HeartIcon size={20} color={orange} />, box: "bg-chip-orange-bg" },
  };
  const max = CIRCLE_TYPES.find((t) => t.id === type)?.maxMembers ?? 12;

  return (
    <ScreenView
      footer={
        <Button
          label="Next"
          disabled={!name.trim()}
          onPress={() => router.push({ pathname: "/circles/new/challenge", params: { name: name.trim(), type, challenge: challenge ?? "prayer-21" } })}
        />
      }
    >
      <StepHeader step={1} />
      <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
        Name your circle
      </Text>
      <TextField
        label="Circle name"
        value={name}
        onChangeText={setName}
        placeholder="Adeyemi family"
        autoCapitalize="words"
        maxLength={40}
        returnKeyType="done"
      />
      <Text className="mt-xs font-sans-bold text-heading-s text-text-primary">What kind of circle?</Text>
      <View className="gap-sm">
        {CIRCLE_TYPES.map((t) => (
          <OptionCard
            key={t.id}
            title={t.title}
            description={t.description}
            selected={type === t.id}
            onPress={() => setType(t.id)}
            icon={icons[t.id].icon}
            iconBox={icons[t.id].box}
          />
        ))}
      </View>
      <Text className="font-sans text-caption text-text-secondary">
        {max === 2 ? "Just the two of you." : `Up to ${max} people.`} Only members can see the board.
      </Text>
    </ScreenView>
  );
}
