import { UsersGroupRoundedIcon } from "@solar-icons/react-native/linear/users-group-rounded";
import { router, useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { CenterHeader } from "@/components/CenterHeader";
import { Chip } from "@/components/circles/Chip";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { useThemeColor } from "@/hooks/useThemeColor";
import { findCircleByCode, owner } from "@/lib/circles";

// Figma 11.13 · Circle is full
export default function CircleFullScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const circle = code ? findCircleByCode(code) : undefined;
  const grey = useThemeColor("text-secondary");

  const name = circle?.name ?? "This circle";
  const max = circle?.maxMembers ?? 12;
  const ownerName = circle ? (owner(circle)?.name ?? "the owner") : "the owner";

  return (
    <ScreenView
      footer={
        <>
          <Button
            label="Start my own circle"
            onPress={() => {
              router.dismissTo("/circles");
              router.push("/circles/new");
            }}
          />
          <Button label="Back to Circles" variant="secondary" onPress={() => router.dismissTo("/circles")} />
        </>
      }
    >
      <CenterHeader title="Invitation" tone="soft" />
      <View className="items-center gap-md pt-md">
        {/* Figma uses a crying Lamb; the closest pose we have is "oops". */}
        <Lamb pose="oops" height={170} decorative />
        <Text accessibilityRole="header" className="text-center font-display text-display-l text-text-primary">
          {name} is full
        </Text>
        <Text className="text-center font-sans text-body-m text-text-secondary">
          Circles can have up to {max} members, and this one has {max}. Ask {ownerName} to make room, or start your own
          circle.
        </Text>
        <View className="flex-row justify-center">
          <Chip
            label={`${max} of ${max} members`}
            tone="muted"
            icon={<UsersGroupRoundedIcon size={14} color={grey} />}
          />
        </View>
      </View>
    </ScreenView>
  );
}
