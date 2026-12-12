import { CheckCircleIcon as CheckCircleBoldIcon } from "@solar-icons/react-native/bold/check-circle";
import { AddCircleIcon } from "@solar-icons/react-native/linear/add-circle";
import { AltArrowLeftIcon } from "@solar-icons/react-native/linear/alt-arrow-left";
import { CheckCircleIcon } from "@solar-icons/react-native/linear/check-circle";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import { LockIcon } from "@solar-icons/react-native/linear/lock";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { ScreenView } from "@/components/Screen";
import { dayDate, sessionDate } from "@/components/prayer/helpers";
import { useThemeColor } from "@/hooks/useThemeColor";
import { dayKey } from "@/lib/dates";
import { type PrayerPoint, type PrayerSession, isAnswered, usePrayer } from "@/stores/prayer";

type Filter = "all" | "answered" | "waiting";

// Figma 5.2 · Prayer journal: every prayer session, newest first, with the points prayed
// and what God said.
export default function PrayerJournalScreen() {
  const points = usePrayer((s) => s.points);
  const sessions = usePrayer((s) => s.sessions);
  const [filter, setFilter] = useState<Filter>("all");

  const ink = useThemeColor("text-primary");
  const secondary = useThemeColor("text-secondary");

  const answeredCount = points.filter(isAnswered).length;
  const keep = (p: PrayerPoint) =>
    filter === "all" || (filter === "answered" ? isAnswered(p) : !isAnswered(p));

  // Newest first. For each session, look up the points that were prayed (some may be removed since).
  const entries = [...sessions]
    .reverse()
    .map((session) => ({
      session,
      points: (session.pointIds ?? [])
        .map((pid) => points.find((p) => p.id === pid))
        .filter((p): p is PrayerPoint => p !== undefined && keep(p)),
    }))
    // With a filter on, only show sessions that still have a matching point.
    .filter((e) => filter === "all" || e.points.length > 0);

  return (
    <ScreenView>
      <Pressable
        onPress={() => router.back()}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        className="self-start active:opacity-60"
      >
        <AltArrowLeftIcon size={24} color={ink} />
      </Pressable>

      <View className="flex-row items-center gap-md">
        <View className="flex-1 gap-1">
          <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
            Prayer journal
          </Text>
          <View className="flex-row items-center gap-1">
            <LockIcon size={14} color={secondary} />
            <Text className="font-sans text-caption text-text-secondary">Private · only you can see this</Text>
          </View>
        </View>
        <Pressable
          onPress={() => router.push("/prayer/add")}
          accessibilityRole="button"
          accessibilityLabel="Add a prayer point"
          className="size-12 items-center justify-center rounded-full bg-track-prayer active:opacity-80"
        >
          <AddCircleIcon size={26} color={ink} />
        </Pressable>
      </View>

      <View className="flex-row gap-2">
        <FilterPill label="All" selected={filter === "all"} onPress={() => setFilter("all")} />
        <FilterPill
          label={answeredCount > 0 ? `Answered · ${answeredCount}` : "Answered"}
          selected={filter === "answered"}
          onPress={() => setFilter("answered")}
        />
        <FilterPill label="Waiting" selected={filter === "waiting"} onPress={() => setFilter("waiting")} />
      </View>

      {sessions.length === 0 ? (
        <View className="items-center gap-md rounded-[20px] bg-bg-card px-lg py-xl">
          <Text className="text-center font-sans text-body-m text-text-secondary">
            After each prayer time, the points you prayed and what God said will show up here.
          </Text>
          <Button label="Start praying" variant="prayer" onPress={() => router.push("/prayer/session")} />
        </View>
      ) : entries.length === 0 ? (
        <Text className="py-lg text-center font-sans text-body-m text-text-secondary">
          {filter === "answered" ? "No answered prayers in your journal yet." : "Nothing waiting. Praise God!"}
        </Text>
      ) : (
        entries.map(({ session, points: prayed }, i) => (
          <SessionEntry key={`${session.date}-${i}`} session={session} points={prayed} showNote={filter === "all"} />
        ))
      )}

      <View className="flex-row items-center gap-3 rounded-md border border-dashed border-shadow-bubble px-[15px] py-md">
        <CheckCircleIcon size={22} color={ink} />
        <Text className="flex-1 font-sans text-[13px] leading-[18px] text-text-primary">
          Tap a prayer point in My prayers to mark it{" "}
          <Text className="font-sans-bold">answered</Text> and look back on God&apos;s faithfulness.
        </Text>
      </View>
    </ScreenView>
  );
}

function SessionEntry({
  session,
  points,
  showNote,
}: {
  session: PrayerSession;
  points: PrayerPoint[];
  showNote: boolean;
}) {
  const prayer = useThemeColor("chip-orange-text");
  const green = useThemeColor("brand-green");
  const day = session.date === dayKey(new Date()) ? "Today" : dayDate(sessionDate(session));

  return (
    <View className="gap-2">
      <Text className="mt-1 font-sans-semibold text-[13px] uppercase tracking-[0.78px] text-text-secondary">
        {day} · {session.minutes} min
      </Text>
      <View className="gap-sm rounded-[20px] bg-bg-card p-md">
        {points.map((p) => (
          <Pressable
            key={p.id}
            onPress={() => router.push(`/prayer/${p.id}`)}
            accessibilityRole="button"
            className="flex-row items-center gap-sm active:opacity-70"
          >
            {isAnswered(p) ? <CheckCircleBoldIcon size={20} color={green} /> : <HandHeartIcon size={20} color={prayer} />}
            <Text className="flex-1 font-sans text-[15px] text-text-primary">{p.text}</Text>
            {isAnswered(p) ? (
              <View className="rounded-[10px] bg-brand-green-fill px-2 py-0.5">
                <Text className="font-sans-semibold text-[11px] text-text-on-dark">Answered</Text>
              </View>
            ) : null}
          </Pressable>
        ))}

        {/* Sessions saved before the journal existed only know how many points there were. */}
        {points.length === 0 ? (
          <Text className="font-sans text-[15px] text-text-secondary">
            {session.pointIds
              ? "Open prayer time"
              : `${session.points} prayer ${session.points === 1 ? "point" : "points"}`}
          </Text>
        ) : null}

        {showNote && session.note ? (
          <View className="rounded-[14px] bg-bg-app px-3 py-sm">
            <Text className="font-sans text-[13px] leading-[19.5px] text-text-primary">
              <Text className="font-sans-bold">God said:</Text> {session.note}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function FilterPill({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      className={`rounded-[18px] px-[14px] py-2 ${
        selected ? "bg-brand-ink" : "border border-border-default bg-bg-card"
      }`}
    >
      <Text
        className={`text-[13px] ${selected ? "font-sans-semibold text-text-on-dark" : "font-sans text-text-primary"}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
