import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { MegaphoneIcon } from "@solar-icons/react-native/linear/megaphone";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { CircleCard } from "@/components/circles/CircleCard";
import { Notice } from "@/components/circles/Notice";
import { Lamb } from "@/components/Lamb";
import { CirclesSkeleton } from "@/components/states/skeletons";
import { SyncingIndicator } from "@/components/states/Sync";
import { TabScreen } from "@/components/TabScreen";
import { TextLink } from "@/components/TextLink";
import { SectionLabel } from "@/components/you/SectionLabel";
import { useCircleList } from "@/hooks/circles/useCircles";
import { useHydrated } from "@/hooks/useHydrated";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useCircles } from "@/stores/circles";

// circles page
export default function CirclesScreen() {
  const { circles, isLoading } = useCircleList();
  const ready = useHydrated(useCircles);

  if (!ready || isLoading) return <CirclesSkeleton />;
  if (circles.length === 0) return <EmptyCircles />;

  return (
    <TabScreen>
      <View className="gap-1">
        <View className="flex-row items-center justify-between">
          <Text
            accessibilityRole="header"
            className="font-display text-display-l text-text-primary"
          >
            Circles
          </Text>
          <SyncingIndicator />
        </View>
        <Text className="font-sans text-body-m text-text-secondary">
          Pray and read together. Cheer each other on.
        </Text>
      </View>

      <SectionLabel
        right={
          <TextLink onPress={() => router.push("/circles/challenges")}>
            Challenges
          </TextLink>
        }
      >
        {`My circles · ${circles.length}`}
      </SectionLabel>

      {circles.map((circle) => (
        <CircleCard
          key={circle.id}
          circle={circle}
          onPress={() => router.push(`/circles/${circle.id}`)}
        />
      ))}

      <View className="flex-row gap-sm">
        <View className="flex-1">
          <Button
            label="Create circle"
            onPress={() => router.push("/circles/new")}
          />
        </View>
        <View className="flex-1">
          <Button
            label="Join with code"
            variant="secondary"
            onPress={() => router.push("/circles/join")}
          />
        </View>
      </View>

      <Notice>
        Circles see your ticks, not your journal. Your prayers stay private.
      </Notice>
    </TabScreen>
  );
}

// empty circles state
function EmptyCircles() {
  const ink = useThemeColor("text-on-accent");
  const onDark = useThemeColor("text-on-dark");

  return (
    <TabScreen>
      <Text
        accessibilityRole="header"
        className="font-display text-display-l text-text-primary"
      >
        Circles
      </Text>
      <View className="items-center gap-sm pt-md">
        <Lamb pose="waiting" height={190} decorative />
        <Text className="font-display-bold text-heading-m text-text-primary">
          No circles yet
        </Text>
        <Text className="text-center font-sans text-body-m text-text-secondary">
          Lamb is waiting for company. Start a circle with family, your cell
          group or a prayer partner, or join with a code.
        </Text>
      </View>
      <Button
        label="Create circle"
        onPress={() => router.push("/circles/new")}
      />
      <Button
        label="Join with code"
        variant="secondary"
        onPress={() => router.push("/circles/join")}
      />

      <Pressable
        onPress={() => router.push("/circles/challenges")}
        accessibilityRole="button"
        className="flex-row items-center gap-3 rounded-md bg-brand-ink p-[14px] active:opacity-80"
      >
        <View className="size-10 items-center justify-center rounded-sm bg-track-prayer">
          <MegaphoneIcon size={22} color={ink} />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="font-sans-semibold text-[15px] text-text-on-dark">
            Start a challenge together
          </Text>
          <Text className="font-sans text-caption text-alpha-white-85">
            21 Days of Prayer, Gospels in 30 days and more
          </Text>
        </View>
        <AltArrowRightIcon size={20} color={onDark} />
      </Pressable>
    </TabScreen>
  );
}
