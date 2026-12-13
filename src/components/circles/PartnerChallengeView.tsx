import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { FireIcon } from "@solar-icons/react-native/bold/fire";
import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { CalendarIcon } from "@solar-icons/react-native/linear/calendar";
import { HeartIcon } from "@solar-icons/react-native/linear/heart";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { Avatar } from "@/components/you/Avatar";
import { useThemeColor } from "@/hooks/useThemeColor";
import { type Circle, challengeDay, partnerOf } from "@/lib/circles";
import { useCircles } from "@/stores/circles";
import { CircleRequests } from "./CircleRequests";
import { MemberAvatar } from "./MemberAvatar";
import { useMe } from "./useMe";

// Figma 6.6 · Partner circle · challenge
export function PartnerChallengeView({ circle }: { circle: Circle }) {
  const me = useMe();
  const partner = partnerOf(circle);
  const info = circle.partner;
  const thanked = useCircles((s) => s.gapThanked.includes(circle.id));
  const ink = useThemeColor("brand-ink");
  const flame = useThemeColor("deco-flame");
  const warn = useThemeColor("text-warn");
  const secondary = useThemeColor("text-secondary");
  const onFill = useThemeColor("text-on-fill");

  // A partner circle you just made has nobody else in it yet.
  if (!partner || !info) {
    return (
      <View className="items-center gap-sm rounded-md bg-bg-card p-lg">
        <Lamb pose="waiting" height={110} decorative />
        <Text className="font-display-bold text-heading-m text-text-primary">Waiting for your partner</Text>
        <Text className="text-center font-sans text-body-m text-text-secondary">
          Send them your invite code. Once they join you can pray together every day.
        </Text>
        <Button label="Invite your partner" onPress={() => router.push(`/circles/${circle.id}/invite`)} />
      </View>
    );
  }

  const challenge = circle.challenge;
  const day = challenge ? challengeDay(challenge) : 0;
  const meDone = me.isDone(circle);

  return (
    <>
      {/* Tobi covered a day you missed: show it until you say thank you. */}
      {info.stoodInGap && !thanked ? (
        <Pressable
          onPress={() => router.push(`/circles/${circle.id}/gap`)}
          accessibilityRole="button"
          className="flex-row items-center gap-3 rounded-md bg-track-sermon p-[14px] active:opacity-80"
        >
          <HeartIcon size={22} color={onFill} />
          <Text className="flex-1 font-sans-semibold text-[15px] text-text-on-fill">
            {partner.name} stood in the gap for you
          </Text>
          <AltArrowRightIcon size={20} color={onFill} />
        </Pressable>
      ) : null}

      {challenge ? (
        <View
          className="flex-row items-center gap-xs rounded-lg bg-track-prayer py-4 pl-lg pr-3"
          style={{ boxShadow: `0px 5px 0px 0px ${ink}` }}
        >
          <View className="flex-1 items-start gap-xs">
            <Text className="font-display text-[26px] leading-[30px] text-text-on-accent">{challenge.label}</Text>
            <Text className="font-sans text-caption text-text-on-accent">
              Day {day}
              {challenge.minutes ? ` · ${challenge.minutes} min a day` : ""}
            </Text>
            <View className="flex-row items-center gap-xs rounded-full bg-brand-ink px-3 py-1.5">
              <FireIcon size={14} color={flame} />
              <Text className="font-sans-semibold text-caption text-text-on-dark">{info.streak}-day team streak</Text>
            </View>
          </View>
          <Lamb pose="praying" height={100} decorative />
        </View>
      ) : null}

      {challenge ? (
        <View className="flex-row gap-lg rounded-md bg-bg-card p-md">
          <View className="flex-1 gap-sm">
            <View className="flex-row items-center gap-2">
              <Avatar name={me.name} size={34} />
              <View>
                <Text className="font-sans-bold text-label-m text-text-primary">You</Text>
                {meDone ? (
                  <PrayedToday />
                ) : (
                  <Text className="font-sans text-caption text-text-warn">Not yet today</Text>
                )}
              </View>
            </View>
            <DayGrid total={challenge.totalDays} today={day} doneToday={meDone} fill="bg-track-prayer" />
          </View>
          <View className="flex-1 gap-sm">
            <View className="flex-row items-center gap-2">
              <MemberAvatar name={partner.name} color={partner.color} size={34} />
              <View>
                <Text className="font-sans-bold text-label-m text-text-primary">{partner.name}</Text>
                {partner.doneToday ? (
                  <PrayedToday />
                ) : (
                  <Text className="font-sans text-caption text-text-warn">Not yet today</Text>
                )}
              </View>
            </View>
            <DayGrid total={challenge.totalDays} today={day} doneToday={partner.doneToday} fill="bg-deco-partner-3" />
          </View>
        </View>
      ) : null}

      {info.focus ? (
        <View className="flex-row items-center gap-3 rounded-md bg-bg-card p-md">
          <CalendarIcon size={22} color={warn} />
          <View className="flex-1 gap-0.5">
            <Text className="font-sans text-caption text-text-secondary">Day {day} focus</Text>
            <Text className="font-sans-bold text-[15px] text-text-primary">{info.focus}</Text>
          </View>
        </View>
      ) : null}

      <CircleRequests circle={circle} />

      <Pressable
        onPress={() => router.push(`/circles/${circle.id}/partner`)}
        accessibilityRole="button"
        className="flex-row items-center gap-3 rounded-md bg-bg-card p-md active:opacity-80"
      >
        <View className="flex-1 gap-0.5">
          <Text className="font-sans-semibold text-[15px] text-text-primary">Prayer partner</Text>
          <Text className="font-sans text-caption text-text-secondary">
            Nudge {partner.name}, send a verse, see requests
          </Text>
        </View>
        <AltArrowRightIcon size={20} color={secondary} />
      </Pressable>
    </>
  );
}

function PrayedToday() {
  const green = useThemeColor("brand-green");
  return (
    <View className="flex-row items-center gap-1">
      <CheckCircleIcon size={12} color={green} />
      <Text className="font-sans text-caption text-brand-green">Prayed today</Text>
    </View>
  );
}

/**
 * One square per challenge day, 7 to a row. Past days are filled (the fake history has no
 * misses), today is filled once done or outlined while waiting, future days are grey.
 */
function DayGrid({ total, today, doneToday, fill }: { total: number; today: number; doneToday: boolean; fill: string }) {
  const days = Array.from({ length: total }, (_, i) => i + 1);
  // Split into rows of 7: [[1..7], [8..14], ...]
  const rows = Array.from({ length: Math.ceil(total / 7) }, (_, r) => days.slice(r * 7, r * 7 + 7));

  return (
    <View className="gap-1" accessibilityLabel={`Day ${today} of ${total}`}>
      {rows.map((row) => (
        <View key={row[0]} className="flex-row gap-1">
          {Array.from({ length: 7 }, (_, i) => {
            const day = row[i];
            // Keep the last row lined up when it has fewer than 7 days.
            if (day === undefined) return <View key={`empty-${i}`} className="flex-1" />;
            const filled = day < today || (day === today && doneToday);
            const outlined = day === today && !doneToday;
            return (
              <View
                key={day}
                className={`h-4 flex-1 rounded-[4px] ${
                  filled ? fill : outlined ? "border-2 border-text-primary bg-bg-card" : "bg-bg-muted"
                }`}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}
