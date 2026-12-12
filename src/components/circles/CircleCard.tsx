import { FireIcon } from "@solar-icons/react-native/bold/fire";
import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { HomeSmileIcon } from "@solar-icons/react-native/linear/home-smile";
import { MegaphoneIcon } from "@solar-icons/react-native/linear/megaphone";
import { UsersGroupRoundedIcon } from "@solar-icons/react-native/linear/users-group-rounded";
import { Pressable, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";
import { type Circle, challengeDay, doneCount, formatCount, ME, memberName, partnerOf } from "@/lib/circles";
import { Chip } from "./Chip";
import { AvatarStack } from "./MemberAvatar";
import { useMe } from "./useMe";

/** One circle in the Circles list (Figma "Circle card": Family, Church-wide, Partner). */
export function CircleCard({ circle, onPress }: { circle: Circle; onPress: () => void }) {
  if (circle.type === "church") return <ChurchCard circle={circle} onPress={onPress} />;
  if (circle.type === "partner") return <PartnerCard circle={circle} onPress={onPress} />;
  return <GroupCard circle={circle} onPress={onPress} />;
}

type CardProps = { circle: Circle; onPress: () => void };

function GroupCard({ circle, onPress }: CardProps) {
  const me = useMe();
  const secondary = useThemeColor("text-secondary");
  const green = useThemeColor("chip-green-text");
  const purple = useThemeColor("chip-purple-text");
  const isFamily = circle.type === "family";
  const done = doneCount(circle, me.isDone(circle));
  const count = circle.members.length;
  const subtitle = `${count} ${count === 1 ? "member" : "members"}${circle.challenge ? ` · ${circle.challenge.label}` : ""}`;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${circle.name}. ${subtitle}. ${done} of ${count} done today`}
      className="gap-3 rounded-md bg-bg-card p-4 active:opacity-80"
    >
      <View className="flex-row items-center gap-3">
        <View
          className={`size-11 items-center justify-center rounded-sm ${isFamily ? "bg-chip-green-bg" : "bg-chip-purple-bg"}`}
        >
          {isFamily ? <HomeSmileIcon size={23} color={green} /> : <UsersGroupRoundedIcon size={23} color={purple} />}
        </View>
        <View className="flex-1 gap-0.5">
          <Text numberOfLines={1} className="font-sans-bold text-heading-s text-text-primary">
            {circle.name}
          </Text>
          <Text numberOfLines={1} className="font-sans text-caption text-text-secondary">
            {subtitle}
          </Text>
        </View>
        <AltArrowRightIcon size={20} color={secondary} />
      </View>
      <View className="flex-row items-center gap-sm">
        <AvatarStack
          people={circle.members.slice(0, 5).map((m) => ({ ...m, name: memberName(m, me.name) }))}
        />
        <Text className="flex-1 font-sans-semibold text-caption text-text-secondary">
          {done} of {count} done today
        </Text>
        {circle.challenge ? (
          <Chip label={`Day ${challengeDay(circle.challenge)} of ${circle.challenge.totalDays}`} />
        ) : null}
      </View>
    </Pressable>
  );
}

function ChurchCard({ circle, onPress }: CardProps) {
  const ink = useThemeColor("text-on-accent");
  const onDark = useThemeColor("text-on-dark");
  const flame = useThemeColor("track-prayer");

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="gap-3 rounded-md bg-brand-ink p-4 active:opacity-80"
    >
      <View className="flex-row items-center gap-3">
        <View className="size-11 items-center justify-center rounded-sm bg-track-prayer">
          <MegaphoneIcon size={23} color={ink} />
        </View>
        <View className="flex-1 gap-0.5">
          <Text numberOfLines={1} className="font-sans-bold text-heading-s text-text-on-dark">
            {circle.name}
          </Text>
          <Text className="font-sans text-caption text-alpha-white-85">
            Church-wide · {circle.church?.reach.toLowerCase() ?? "all campuses"}
          </Text>
        </View>
        <AltArrowRightIcon size={20} color={onDark} />
      </View>
      <View className="flex-row items-center gap-2">
        <FireIcon size={16} color={flame} />
        <Text className="flex-1 font-sans-semibold text-[13px] text-text-on-dark">
          {formatCount(circle.church?.prayedToday ?? 0)} prayed today
        </Text>
        {circle.challenge ? (
          <Chip label={`Day ${challengeDay(circle.challenge)} of ${circle.challenge.totalDays}`} tone="prayer" />
        ) : null}
      </View>
    </Pressable>
  );
}

function PartnerCard({ circle, onPress }: CardProps) {
  const me = useMe();
  const secondary = useThemeColor("text-secondary");
  const partner = partnerOf(circle);
  const mine = circle.members.find((m) => m.id === ME);
  const people = [mine, partner].filter((m) => m !== undefined).map((m) => ({ ...m, name: memberName(m, me.name) }));
  const streak = circle.partner?.streak ?? 0;
  const subtitle = partner
    ? `${streak}-day streak · ${partner.name} ${partner.doneToday ? "prayed today" : "hasn't prayed yet"}`
    : "Waiting for your partner to join";

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${circle.name}. ${subtitle}`}
      className="flex-row items-center gap-3 rounded-md bg-bg-card p-4 active:opacity-80"
    >
      <AvatarStack people={people} size={36} />
      <View className="flex-1 gap-0.5">
        <View className="flex-row items-center gap-xs">
          <Text numberOfLines={1} className="shrink font-sans-bold text-heading-s text-text-primary">
            {circle.name}
          </Text>
          <Chip label="Partner" tone="purple" />
        </View>
        <Text className="font-sans text-caption text-text-secondary">{subtitle}</Text>
      </View>
      <AltArrowRightIcon size={20} color={secondary} />
    </Pressable>
  );
}
