import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { ChatRoundLineIcon } from "@solar-icons/react-native/linear/chat-round-line";
import { ChatRoundPlusIcon } from "@solar-icons/react-native/linear/chat-round-plus";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { Alert, Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/you/Avatar";
import { useOlderRequests, usePrayForRequest } from "@/hooks/circles/useCircleWall";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiMessage } from "@/lib/apiMessage";
import { type Circle, type CircleRequest, ME, prayedTimes, prayedToday, sortRequests } from "@/lib/circles";
import { relativeDay } from "@/lib/dates";
import { Chip } from "./Chip";
import { MemberAvatar } from "./MemberAvatar";
import { MoreButton } from "./MoreButton";
import { useMe } from "./useMe";

// prayer requests on a circle board
export function CircleRequests({ circle }: { circle: Circle }) {
  const onDark = useThemeColor("text-on-dark");
  const requests = sortRequests(circle.requests);
  const older = useOlderRequests(circle.id);

  return (
    <>
      <View className="flex-row items-center justify-between">
        <Text accessibilityRole="header" className="font-sans-semibold text-overline uppercase text-text-secondary">
          Prayer requests
        </Text>
        <Pressable
          onPress={() => router.push(`/circles/${circle.id}/ask`)}
          accessibilityRole="button"
          className="flex-row items-center gap-xs rounded-full bg-brand-green-fill px-3 py-[7px] active:opacity-80"
        >
          <ChatRoundPlusIcon size={16} color={onDark} />
          <Text className="font-sans-semibold text-[13px] text-text-on-dark">Ask for prayer</Text>
        </Pressable>
      </View>

      {requests.length === 0 ? (
        <View className="rounded-md bg-bg-card p-md">
          <Text className="font-sans text-body-m text-text-secondary">
            No requests yet. Ask your circle to pray with you.
          </Text>
        </View>
      ) : null}

      {requests.map((r) =>
        r.memberId === ME ? (
          <MyRequestCard key={r.id} circle={circle} request={r} />
        ) : (
          <TheirRequestCard key={r.id} circle={circle} request={r} />
        ),
      )}

      {circle.requestsNextCursor ? (
        <Text
          onPress={
            older.isPending
              ? undefined
              : () => older.mutate(undefined, { onError: (e) => Alert.alert("Couldn't load more", apiMessage(e)) })
          }
          accessibilityRole="button"
          suppressHighlighting
          className="text-center font-sans-semibold text-[13px] text-brand-green"
        >
          {older.isPending ? "Loading…" : "Show older requests"}
        </Text>
      ) : null}
    </>
  );
}

// someone else's prayer request
function TheirRequestCard({ circle, request }: { circle: Circle; request: CircleRequest }) {
  const prayForRequest = usePrayForRequest(circle.id);
  const purple = useThemeColor("chip-purple-text");
  const ink = useThemeColor("text-primary");
  const green = useThemeColor("brand-green");

  const member = circle.members.find((m) => m.id === request.memberId);
  const name = member?.name ?? "Someone";
  const done = prayedToday(request);

  return (
    <View className={`gap-sm rounded-md p-md ${request.answeredAt ? "bg-bg-card" : "bg-chip-purple-bg"}`}>
      <View className="flex-row items-center gap-xs">
        {member ? <MemberAvatar name={name} color={member.color} size={24} /> : null}
        <Text className="flex-1 font-sans-semibold text-[13px] text-chip-purple-text">
          {name} · {relativeDay(new Date(request.createdAt))}
        </Text>
        {request.answeredAt ? <AnsweredChip /> : <ChatRoundLineIcon size={16} color={purple} />}
        <MoreButton
          label={`More for ${name}'s request`}
          onPress={() => router.push(`/circles/${circle.id}/report?type=request&target=${request.id}`)}
        />
      </View>
      <Text className="font-sans text-[16px] leading-[22px] text-text-primary">“{request.text}”</Text>
      {request.answeredAt ? null : (
        <Pressable
          onPress={() =>
            prayForRequest.mutate(request.id, {
              onSuccess: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
              onError: (error) => Alert.alert("Couldn't save that", apiMessage(error)),
            })
          }
          disabled={done || prayForRequest.isPending}
          accessibilityRole="button"
          accessibilityState={{ disabled: done }}
          accessibilityLabel={done ? `You prayed for ${name}'s request today` : `I prayed for ${name}'s request`}
          className={`flex-row items-center gap-xs self-start rounded-full bg-bg-card px-md py-2 ${
            done ? "opacity-70" : "active:opacity-70"
          }`}
        >
          {done ? <CheckCircleIcon size={18} color={green} /> : <HandHeartIcon size={18} color={ink} />}
          <Text className="font-sans-semibold text-[13px] text-text-primary">
            {done ? "Prayed today" : "I prayed for this"}
          </Text>
        </Pressable>
      )}
      <Text className="font-sans text-caption text-text-secondary">{prayedTimes(request.prayedCount)}</Text>
    </View>
  );
}

// your own prayer request
function MyRequestCard({ circle, request }: { circle: Circle; request: CircleRequest }) {
  const me = useMe();
  const secondary = useThemeColor("text-secondary");

  return (
    <Pressable
      onPress={() => router.push(`/circles/${circle.id}/request/${request.id}`)}
      accessibilityRole="button"
      accessibilityHint="Mark answered or remove"
      className="gap-sm rounded-md bg-bg-card p-md active:opacity-80"
    >
      <View className="flex-row items-center gap-xs">
        <Avatar name={me.name} size={24} />
        <Text className="flex-1 font-sans-semibold text-[13px] text-text-primary">
          You · {relativeDay(new Date(request.createdAt))}
        </Text>
        {request.answeredAt ? <AnsweredChip /> : <AltArrowRightIcon size={18} color={secondary} />}
      </View>
      <Text className="font-sans text-[16px] leading-[22px] text-text-primary">“{request.text}”</Text>
      <Text className="font-sans text-caption text-text-secondary">{prayedTimes(request.prayedCount)}</Text>
    </Pressable>
  );
}

// answered label chip
export function AnsweredChip() {
  const green = useThemeColor("chip-green-text");
  return <Chip label="Answered" icon={<CheckCircleIcon size={12} color={green} />} />;
}
