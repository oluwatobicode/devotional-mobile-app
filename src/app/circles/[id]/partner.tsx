import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { FireIcon } from "@solar-icons/react-native/bold/fire";
import { BellIcon } from "@solar-icons/react-native/linear/bell";
import { LetterIcon } from "@solar-icons/react-native/linear/letter";
import { ShieldCheckIcon } from "@solar-icons/react-native/linear/shield-check";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { Alert, Pressable, Share, Text, View } from "react-native";

import { CenterHeader } from "@/components/CenterHeader";
import { Chip } from "@/components/circles/Chip";
import { CircleMissing } from "@/components/circles/CircleMissing";
import { MemberAvatar } from "@/components/circles/MemberAvatar";
import { useMe } from "@/components/circles/useMe";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { Avatar } from "@/components/you/Avatar";
import { SectionLabel } from "@/components/you/SectionLabel";
import today from "@/data/today.json";
import { useCircleDetail, useNudge } from "@/hooks/circles/useCircles";
import { usePrayForRequest } from "@/hooks/circles/useCircleWall";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiMessage } from "@/lib/apiMessage";
import { partnerOf, prayedTimes, prayedToday, sortRequests } from "@/lib/circles";
import { dayKey } from "@/lib/dates";
import { useCircles, useGaps, useNudgedToday } from "@/stores/circles";
import { newId } from "@/stores/prayer";

// prayer partner page
export default function PrayerPartnerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { circle } = useCircleDetail(id);
  const me = useMe();
  const nudge = useNudge(id);
  const setPendingCover = useCircles((s) => s.setPendingCover);
  const prayForRequest = usePrayForRequest(id);
  const nudgedToday = useNudgedToday(id);
  const { leftThisWeek, coveredToday } = useGaps(circle);

  const flame = useThemeColor("deco-flame");
  const green = useThemeColor("chip-green-text");
  const ink = useThemeColor("text-primary");
  const prayer = useThemeColor("track-prayer");

  const partner = circle ? partnerOf(circle) : undefined;
  if (!circle || !partner || !circle.partner) return <CircleMissing />;

  const info = circle.partner;
  const partnerRequests = sortRequests(circle.requests.filter((r) => r.memberId === partner.id));
  const nudged = nudgedToday.includes(partner.id) || partner.doneToday;
  const covered = coveredToday.includes(partner.id);
  const canCover = !partner.doneToday && !covered && leftThisWeek > 0;

  // send a verse to partner
  const sendVerse = () =>
    Share.share({ message: `“${today.fullDayVerse.text}” (${today.fullDayVerse.ref})\n\nPraying for you, ${partner.name}!` });

  return (
    <ScreenView>
      <CenterHeader title="Prayer partner" tone="soft" />

      <View className="flex-row items-center gap-md py-sm">
        <View className="flex-row">
          <Avatar name={me.name} size={64} />
          <View className="-ml-4">
            <MemberAvatar name={partner.name} color={partner.color} size={64} />
          </View>
        </View>
        <View className="flex-1 gap-1">
          <Text className="font-display text-[26px] leading-[30px] text-text-primary">You & {partner.name}</Text>
          <View className="flex-row items-center gap-1">
            <FireIcon size={16} color={flame} />
            <Text className="font-sans-semibold text-label-m text-text-primary">{info.streak}-day shared streak</Text>
          </View>
        </View>
      </View>

      <View className="gap-sm rounded-md bg-bg-card p-md">
        <Text className="font-sans text-[13px] text-text-secondary">{partner.name} today</Text>
        <View className="flex-row flex-wrap gap-xs">
          {info.todayTracks.length > 0 ? (
            info.todayTracks.map((t) => <Chip key={t} label={t} icon={<CheckCircleIcon size={14} color={green} />} />)
          ) : (
            <Chip label="Nothing yet" tone="muted" />
          )}
        </View>
        <View className="flex-row gap-sm">
          <Pressable
            onPress={() =>
              nudge.mutate(partner.id, {
                onSuccess: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
                onError: (error) => Alert.alert("Couldn't nudge", apiMessage(error)),
              })
            }
            disabled={nudged || nudge.isPending}
            accessibilityRole="button"
            className={`h-12 flex-1 flex-row items-center justify-center gap-xs rounded-full bg-tint-prayer ${
              nudged ? "opacity-60" : "active:opacity-70"
            }`}
          >
            <BellIcon size={18} color={ink} />
            <Text className="font-sans-semibold text-label-m text-text-primary">
              {partner.doneToday ? `${partner.name} is done today` : nudged ? "Nudged today" : `Nudge ${partner.name}`}
            </Text>
          </Pressable>
          <Pressable
            onPress={sendVerse}
            accessibilityRole="button"
            className="h-12 flex-1 flex-row items-center justify-center gap-xs rounded-full border-[1.5px] border-border-default bg-bg-card active:opacity-70"
          >
            <LetterIcon size={18} color={ink} />
            <Text className="font-sans-semibold text-label-m text-text-primary">Send a verse</Text>
          </Pressable>
        </View>
      </View>

      <Pressable
        onPress={() => {
          setPendingCover({ circleId: circle.id, memberId: partner.id, day: dayKey(new Date()), key: newId() });
          router.push("/prayer/session");
        }}
        disabled={!canCover}
        accessibilityRole="button"
        accessibilityHint={canCover ? `Pray for ${partner.name} today` : undefined}
        className="flex-row gap-3 rounded-md bg-brand-ink p-md active:opacity-90"
      >
        <ShieldCheckIcon size={30} color={prayer} />
        <View className="flex-1 gap-1">
          <Text className="font-sans-bold text-heading-s text-text-on-dark">Stand in the gap</Text>
          <Text className="font-sans text-[13px] leading-[18px] text-alpha-white-85">
            If one of you misses a day, the other can pray for them and keep your shared streak alive.
          </Text>
          <Text className="font-sans-semibold text-caption text-track-prayer">
            {covered ? `You stood in the gap for ${partner.name} today` : `${leftThisWeek} left this week`}
          </Text>
        </View>
      </Pressable>

      <SectionLabel>{`${partner.name}'s prayer requests`}</SectionLabel>
      {partnerRequests.length === 0 ? (
        <Text className="font-sans text-body-m text-text-secondary">No requests from {partner.name} yet.</Text>
      ) : null}
      {partnerRequests.map((r) => {
        const done = prayedToday(r);
        return (
          <View key={r.id} className="flex-row items-center gap-3 rounded-md bg-bg-card p-md">
            <View className="flex-1 gap-0.5">
              <Text className="font-sans text-[15px] text-text-primary">{r.text}</Text>
              {r.answeredAt ? (
                <View className="flex-row items-center gap-1">
                  <CheckCircleIcon size={12} color={green} />
                  <Text className="font-sans-semibold text-caption text-chip-green-text">Answered!</Text>
                </View>
              ) : (
                <Text className="font-sans text-caption text-text-secondary">{prayedTimes(r.prayedCount)}</Text>
              )}
            </View>
            {r.answeredAt ? (
              <Lamb pose="happy" height={44} decorative />
            ) : (
              <Pressable
                onPress={() =>
                  prayForRequest.mutate(r.id, { onError: (error) => Alert.alert("Couldn't save that", apiMessage(error)) })
                }
                disabled={done || prayForRequest.isPending}
                accessibilityRole="button"
                accessibilityState={{ disabled: done }}
                accessibilityLabel={done ? `You prayed for ${r.text} today` : `Pray for ${r.text}`}
                className={`rounded-full bg-track-sermon px-lg py-2 ${done ? "opacity-60" : "active:opacity-80"}`}
              >
                <Text className="font-sans-semibold text-label-m text-text-on-fill">{done ? "Prayed" : "Pray"}</Text>
              </Pressable>
            )}
          </View>
        );
      })}
    </ScreenView>
  );
}
