import { UserPlusIcon } from "@solar-icons/react-native/linear/user-plus";
import { UsersGroupRoundedIcon } from "@solar-icons/react-native/linear/users-group-rounded";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import {
  CHALLENGE_COLORS,
  CHALLENGE_ICONS,
} from "@/components/circles/challengeStyle";
import { Notice } from "@/components/circles/Notice";
import { useMe } from "@/components/circles/useMe";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { SectionLabel } from "@/components/you/SectionLabel";
import { useChallenges } from "@/hooks/catalog/useCatalog";
import { useThemeColor } from "@/hooks/useThemeColor";
import { type Circle, challengeDay, partnerOf } from "@/lib/circles";
import { useCircles } from "@/stores/circles";

// challenges page
export default function ChallengesScreen() {
  const circles = useCircles((s) => s.circles);
  const challenges = useChallenges();
  const ink = useThemeColor("text-primary");
  const [gridWidth, setGridWidth] = useState(0);
  const tileWidth = gridWidth ? Math.floor((gridWidth - 2 * TILE_GAP) / 3) : 0;
  const partnerCircle = circles.find(
    (c) => c.type === "partner" && c.challenge && partnerOf(c),
  );

  return (
    <ScreenView>
      <View className="flex-row items-center justify-between">
        <Text
          accessibilityRole="header"
          className="font-display text-display-l text-text-primary"
        >
          Challenges
        </Text>
        <Pressable
          onPress={() => router.push("/circles/new")}
          accessibilityRole="button"
          className="flex-row items-center gap-xs rounded-full bg-bg-card px-md py-2.5 active:opacity-70"
        >
          <UserPlusIcon size={18} color={ink} />
          <Text className="font-sans-semibold text-label-m text-text-primary">
            Invite
          </Text>
        </Pressable>
      </View>

      {partnerCircle ? <PartnerChallengeCard circle={partnerCircle} /> : null}

      <SectionLabel>Start a challenge</SectionLabel>
      <View
        className="flex-row flex-wrap gap-sm"
        onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}
      >
        {challenges.filter((c) => c.id !== "prayer-21").map((c) => {
          const style = CHALLENGE_COLORS[c.color] ?? CHALLENGE_COLORS.prayer;
          return (
            <ChallengeTile
              width={tileWidth}
              key={c.id}
              title={c.title}
              meta={`${c.days} days · ${c.kind}`}
              icon={c.icon}
              tile={style.tile}
              text={style.tileText}
              onPress={() =>
                router.push({
                  pathname: "/circles/new",
                  params: { challenge: c.id },
                })
              }
            />
          );
        })}
      </View>

      <Notice tone="muted" icon={UsersGroupRoundedIcon}>
        Every challenge can be done{" "}
        <Text className="font-sans-bold">alone, with a partner</Text>, or with
        your family or cell group.
      </Notice>
    </ScreenView>
  );
}

// partner challenge card
function PartnerChallengeCard({ circle }: { circle: Circle }) {
  const me = useMe();
  const partner = partnerOf(circle)!;
  const ch = circle.challenge!;
  const day = challengeDay(ch);
  const mine = (day - 1 + (me.isDone(circle) ? 1 : 0)) / ch.totalDays;
  const theirs = (day - 1 + (partner.doneToday ? 1 : 0)) / ch.totalDays;

  return (
    <Pressable
      onPress={() => router.push(`/circles/${circle.id}`)}
      accessibilityRole="button"
      className="flex-row items-center gap-xs rounded-lg bg-brand-ink py-md pl-lg pr-3 active:opacity-90"
    >
      <View className="flex-1 gap-1">
        <Text className="font-sans-semibold text-overline uppercase text-track-prayer">
          With your partner
        </Text>
        <Text className="font-display-bold text-heading-m text-text-on-dark">
          {ch.label}
        </Text>
        <Text className="font-sans text-caption text-alpha-white-85">
          Day {day} of {ch.totalDays} · You & {partner.name}
        </Text>
        <ProgressRow label="You" value={mine} fill="bg-track-prayer" />
        <ProgressRow
          label={partner.name}
          value={theirs}
          fill="bg-deco-partner-2"
        />
      </View>
      <Lamb pose="party" height={110} decorative />
    </Pressable>
  );
}

// progress bar row
function ProgressRow({
  label,
  value,
  fill,
}: {
  label: string;
  value: number;
  fill: string;
}) {
  return (
    <View className="flex-row items-center gap-sm">
      <Text className="w-[44px] font-sans text-caption text-text-on-dark">
        {label}
      </Text>
      <View className="h-1.5 flex-1 overflow-hidden rounded-[3px] bg-bg-night">
        <View
          className={`h-full rounded-[3px] ${fill}`}
          style={{ width: `${Math.round(value * 100)}%` }}
        />
      </View>
    </View>
  );
}

const TILE_GAP = 10;

type TileProps = {
  width: number;
  title: string;
  meta: string;
  icon: string;
  tile: string;
  text: string;
  onPress: () => void;
};

// challenge tile on the grid
function ChallengeTile({
  width,
  title,
  meta,
  icon,
  tile,
  text,
  onPress,
}: TileProps) {
  const ink = useThemeColor("brand-ink");
  const white = useThemeColor("text-on-fill");
  const dark = useThemeColor("text-on-accent");
  const Icon = CHALLENGE_ICONS[icon] ?? CHALLENGE_ICONS.star;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${meta}`}
      style={{ width: width || "30%", boxShadow: `0px 4px 0px 0px ${ink}` }}
      className={`min-h-[118px] justify-between gap-sm rounded-md p-3 active:opacity-90 ${tile}`}
    >
      <Icon size={24} color={text === "text-text-on-fill" ? white : dark} />
      <View className="gap-0.5">
        <Text className={`font-sans-bold text-[14px] leading-[18px] ${text}`}>
          {title}
        </Text>
        <Text className={`font-sans text-[11px] ${text}`}>{meta}</Text>
      </View>
    </Pressable>
  );
}
