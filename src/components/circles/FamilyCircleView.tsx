import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { BellIcon } from "@solar-icons/react-native/linear/bell";
import { ChatRoundLikeIcon } from "@solar-icons/react-native/linear/chat-round-like";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import { HeartIcon } from "@solar-icons/react-native/linear/heart";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useIsOnline } from "@/hooks/useIsOnline";
import { useThemeColor } from "@/hooks/useThemeColor";
import { type Circle, doneCount, ME, type Member } from "@/lib/circles";
import { useCircles, useGaps, useNudgedToday } from "@/stores/circles";
import { ChallengeHeader } from "./ChallengeHeader";
import { RoleChip } from "./Chip";
import { CircleRequests } from "./CircleRequests";
import { MemberAvatar } from "./MemberAvatar";
import { useMe } from "./useMe";

// Figma 6.2 · Circle detail (family or friends circle)
export function FamilyCircleView({ circle }: { circle: Circle }) {
  const me = useMe();
  const { coveredToday } = useGaps(circle);
  const meDone = me.isDone(circle);
  const done = doneCount(circle, meDone, coveredToday);
  const secondary = useThemeColor("text-secondary");
  const orange = useThemeColor("chip-orange-text");

  return (
    <>
      {circle.challenge ? (
        <ChallengeHeader challenge={circle.challenge} />
      ) : (
        <Pressable
          onPress={() => router.push(`/circles/${circle.id}/challenge`)}
          accessibilityRole="button"
          className="gap-1 rounded-lg bg-brand-green-fill p-lg active:opacity-90"
        >
          <Text className="font-display-bold text-heading-m text-text-on-dark">No challenge yet</Text>
          <Text className="font-sans text-caption text-alpha-white-85">
            Pick one to pray or read together every day.
          </Text>
        </Pressable>
      )}

      <View className="flex-row items-center justify-between">
        <Text accessibilityRole="header" className="font-sans-semibold text-overline uppercase text-text-secondary">
          {"Today's board"}
        </Text>
        <Text className="font-sans-semibold text-[13px] text-brand-green">
          {done} of {circle.members.length} done
        </Text>
      </View>

      <View className="rounded-md bg-bg-card px-md py-1">
        {circle.members.map((m, i) => (
          <BoardRow
            key={m.id}
            circle={circle}
            member={m}
            name={m.id === ME ? `${me.name} (you)` : m.name}
            meDone={meDone}
            covered={coveredToday.includes(m.id)}
            last={i === circle.members.length - 1}
          />
        ))}
      </View>

      <CircleRequests circle={circle} />

      <Pressable
        onPress={() => router.push(`/circles/${circle.id}/testimonies`)}
        accessibilityRole="button"
        className="flex-row items-center gap-3 rounded-md bg-bg-card p-[14px] active:opacity-80"
      >
        <View className="size-10 items-center justify-center rounded-sm bg-chip-orange-bg">
          <ChatRoundLikeIcon size={21} color={orange} />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="font-sans-semibold text-[15px] text-text-primary">Testimony wall</Text>
          <Text className="font-sans text-caption text-text-secondary">
            {circle.testimonies.length === 0
              ? "Share what God has done"
              : `${circle.testimonies.length} answered ${circle.testimonies.length === 1 ? "prayer" : "prayers"}`}
          </Text>
        </View>
        <AltArrowRightIcon size={20} color={secondary} />
      </Pressable>
    </>
  );
}

type BoardRowProps = {
  circle: Circle;
  member: Member;
  name: string;
  meDone: boolean;
  covered: boolean;
  last: boolean;
};

/** One person on Today's board: avatar, name, role, and Done / Not yet. */
function BoardRow({ circle, member, name, meDone, covered, last }: BoardRowProps) {
  const isMe = member.id === ME;
  const done = isMe ? meDone : member.doneToday;
  const green = useThemeColor("brand-green");
  const rose = useThemeColor("accent-rose");

  // Your own line comes from your ticks on Today.
  const detail = isMe ? (meDone ? "Done today" : "Not yet today") : covered ? "You stood in the gap today" : member.detail;
  // Doers who haven't finished get Nudge / Stand in the gap buttons.
  const needsHelp = !isMe && member.role === "doer" && !done && !covered;

  const status =
    member.role === "supporter" ? (
      <HeartIcon size={20} color={rose} />
    ) : done || covered ? (
      <View className="flex-row items-center gap-1">
        <CheckCircleIcon size={18} color={green} />
        <Text className="font-sans-semibold text-[13px] text-brand-green">{covered ? "Covered" : "Done"}</Text>
      </View>
    ) : (
      <Text className="font-sans-semibold text-[13px] text-text-warn">Not yet</Text>
    );

  return (
    <View className={`gap-2 py-[11px] ${last ? "" : "border-b border-border-default"}`}>
      <Pressable
        onPress={isMe ? undefined : () => router.push(`/circles/${circle.id}/member/${member.id}`)}
        disabled={isMe}
        accessibilityRole={isMe ? undefined : "button"}
        accessibilityLabel={`${name}, ${member.role}. ${detail}`}
        className="flex-row items-center gap-sm active:opacity-70"
      >
        <MemberAvatar name={name} color={member.color} />
        <View className="flex-1 gap-0.5">
          <View className="flex-row items-center gap-xs">
            <Text numberOfLines={1} className="shrink font-sans-semibold text-label-m text-text-primary">
              {name}
            </Text>
            <RoleChip role={member.role} />
          </View>
          {detail ? <Text className="font-sans text-caption text-text-secondary">{detail}</Text> : null}
        </View>
        {status}
      </Pressable>
      {needsHelp ? <HelpButtons circle={circle} member={member} /> : null}
    </View>
  );
}

/** "Nudge" and "Stand in the gap" under someone who hasn't finished. */
export function HelpButtons({ circle, member }: { circle: Circle; member: Member }) {
  const nudge = useCircles((s) => s.nudge);
  const nudged = useNudgedToday(circle.id).includes(member.id);
  const { leftThisWeek } = useGaps(circle);
  const ink = useThemeColor("text-primary");
  const onAccent = useThemeColor("text-on-accent");
  // Offline (Figma 11.14): both buttons fade out, they need the server to reach the person.
  const offline = !useIsOnline();

  return (
    <View className={`flex-row gap-2 pl-[44px] ${offline ? "opacity-[0.45]" : ""}`}>
      <Pressable
        onPress={() => nudge(circle.id, member.id)}
        disabled={nudged || offline}
        accessibilityRole="button"
        accessibilityLabel={nudged ? `Nudged ${member.name}` : `Nudge ${member.name}`}
        className={`flex-row items-center gap-xs rounded-full border-[1.5px] border-border-default bg-bg-card px-3 py-[7px] ${
          nudged ? "opacity-50" : "active:opacity-70"
        }`}
      >
        <BellIcon size={16} color={ink} />
        <Text className="font-sans-semibold text-[13px] text-text-primary">{nudged ? "Nudged" : "Nudge"}</Text>
      </Pressable>
      {leftThisWeek > 0 ? (
        <Pressable
          onPress={() => router.push(`/circles/${circle.id}/member/${member.id}`)}
          disabled={offline}
          accessibilityRole="button"
          accessibilityState={{ disabled: offline }}
          accessibilityLabel={`Stand in the gap for ${member.name}`}
          className="flex-row items-center gap-xs rounded-full bg-track-prayer px-3 py-[7px] active:opacity-70"
        >
          <HandHeartIcon size={16} color={onAccent} />
          <Text className="font-sans-semibold text-[13px] text-text-on-accent">Stand in the gap</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
