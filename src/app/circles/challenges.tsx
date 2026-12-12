import { UserPlusIcon } from "@solar-icons/react-native/linear/user-plus";
import { UsersGroupRoundedIcon } from "@solar-icons/react-native/linear/users-group-rounded";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { CHALLENGE_COLORS, CHALLENGE_ICONS } from "@/components/circles/challengeStyle";
import { Notice } from "@/components/circles/Notice";
import { useMe } from "@/components/circles/useMe";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { SectionLabel } from "@/components/you/SectionLabel";
import { useThemeColor } from "@/hooks/useThemeColor";
import { type Circle, CHALLENGES, challengeDay, FEATURED_CHURCH, formatCount, partnerOf } from "@/lib/circles";
import { useCircles } from "@/stores/circles";

// Figma 6.5 · Challenges
export default function ChallengesScreen() {
  const circles = useCircles((s) => s.circles);
  const ink = useThemeColor("text-primary");
  // Your partner challenge, if you have one (the dark card at the top).
  const partnerCircle = circles.find((c) => c.type === "partner" && c.challenge && partnerOf(c));
  const church = circles.find((c) => c.type === "church") ?? FEATURED_CHURCH;

  return (
    <ScreenView>
      <View className="flex-row items-center justify-between">
        <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
          Challenges
        </Text>
        <Pressable
          onPress={() => router.push("/circles/new")}
          accessibilityRole="button"
          className="flex-row items-center gap-xs rounded-full bg-bg-card px-md py-2.5 active:opacity-70"
        >
          <UserPlusIcon size={18} color={ink} />
          <Text className="font-sans-semibold text-label-m text-text-primary">Invite</Text>
        </Pressable>
      </View>

      {partnerCircle ? <PartnerChallengeCard circle={partnerCircle} /> : null}

      <SectionLabel>Start a challenge</SectionLabel>
      <View className="flex-row flex-wrap gap-sm">
        {CHALLENGES.filter((c) => c.id !== "prayer-21").map((c) => {
          const style = CHALLENGE_COLORS[c.color];
          return (
            <ChallengeTile
              key={c.id}
              title={c.title}
              meta={`${c.days} days · ${c.kind}`}
              icon={c.icon}
              tile={style.tile}
              text={style.tileText}
              onPress={() => router.push({ pathname: "/circles/new", params: { challenge: c.id } })}
            />
          );
        })}
        <ChallengeTile
          title={church.name}
          meta={`${formatCount(church.church?.joined ?? 0)} joined`}
          icon="users"
          tile="bg-accent-moss"
          text="text-text-on-fill"
          onPress={() =>
            circles.some((c) => c.id === church.id)
              ? router.push(`/circles/${church.id}`)
              : router.push({ pathname: "/circles/join/accept", params: { code: church.inviteCode } })
          }
        />
      </View>

      <Notice tone="muted" icon={UsersGroupRoundedIcon}>
        Every challenge can be done <Text className="font-sans-bold">alone, with a partner</Text>, or with your church
        small group.
      </Notice>
    </ScreenView>
  );
}

/** Dark card: "With your partner · 21 Days of Prayer", two progress bars, party Lamb. */
function PartnerChallengeCard({ circle }: { circle: Circle }) {
  const me = useMe();
  const partner = partnerOf(circle)!;
  const ch = circle.challenge!;
  const day = challengeDay(ch);
  // Past days count as done; today counts once ticked.
  const mine = (day - 1 + (me.isDone(circle) ? 1 : 0)) / ch.totalDays;
  const theirs = (day - 1 + (partner.doneToday ? 1 : 0)) / ch.totalDays;

  return (
    <Pressable
      onPress={() => router.push(`/circles/${circle.id}`)}
      accessibilityRole="button"
      className="flex-row items-center gap-xs rounded-lg bg-brand-ink py-md pl-lg pr-3 active:opacity-90"
    >
      <View className="flex-1 gap-1">
        <Text className="font-sans-semibold text-overline uppercase text-track-prayer">With your partner</Text>
        <Text className="font-display-bold text-heading-m text-text-on-dark">{ch.label}</Text>
        <Text className="font-sans text-caption text-alpha-white-85">
          Day {day} of {ch.totalDays} · You & {partner.name}
        </Text>
        <ProgressRow label="You" value={mine} fill="bg-track-prayer" />
        <ProgressRow label={partner.name} value={theirs} fill="bg-deco-partner-2" />
      </View>
      <Lamb pose="party" height={110} decorative />
    </Pressable>
  );
}

function ProgressRow({ label, value, fill }: { label: string; value: number; fill: string }) {
  return (
    <View className="flex-row items-center gap-sm">
      <Text className="w-[44px] font-sans text-caption text-text-on-dark">{label}</Text>
      <View className="h-1.5 flex-1 overflow-hidden rounded-[3px] bg-bg-night">
        <View className={`h-full rounded-[3px] ${fill}`} style={{ width: `${Math.round(value * 100)}%` }} />
      </View>
    </View>
  );
}

type TileProps = { title: string; meta: string; icon: string; tile: string; text: string; onPress: () => void };

/** Bold coloured square on the "Start a challenge" grid, three to a row. */
function ChallengeTile({ title, meta, icon, tile, text, onPress }: TileProps) {
  const ink = useThemeColor("brand-ink");
  const white = useThemeColor("text-on-fill");
  const dark = useThemeColor("text-on-accent");
  const Icon = icon === "users" ? UsersGroupRoundedIcon : (CHALLENGE_ICONS[icon] ?? CHALLENGE_ICONS.star);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${meta}`}
      // Three per row: (100% - two 10px gaps) / 3.
      style={{ width: "31.5%", boxShadow: `0px 4px 0px 0px ${ink}` }}
      className={`min-h-[118px] justify-between gap-sm rounded-md p-3 active:opacity-90 ${tile}`}
    >
      <Icon size={24} color={text === "text-text-on-fill" ? white : dark} />
      <View className="gap-0.5">
        <Text className={`font-sans-bold text-[14px] leading-[18px] ${text}`}>{title}</Text>
        <Text className={`font-sans text-[11px] ${text}`}>{meta}</Text>
      </View>
    </Pressable>
  );
}
