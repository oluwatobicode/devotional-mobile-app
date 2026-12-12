import { AddCircleIcon } from "@solar-icons/react-native/linear/add-circle";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { LibraryHeader } from "@/components/bible/LibraryHeader";
import { TabScreen } from "@/components/TabScreen";
import { parseRef, refText } from "@/components/prayer/helpers";
import { JournalNote } from "@/components/prayer/JournalNote";
import { PrayerCard } from "@/components/prayer/PrayerCard";
import { PrayerEmptyState } from "@/components/prayer/PrayerEmptyState";
import { useThemeColor } from "@/hooks/useThemeColor";
import { isAnswered, usePrayer } from "@/stores/prayer";

type Tab = "active" | "answered";

/** Shown on the empty Answered tab (Figma 11.11). */
const ENCOURAGEMENT = parseRef("Philippians 4:6");

// Figma 5.1 · Library · My prayers (empty states: 11.10 and 11.11)
export default function LibraryPrayersScreen() {
  const points = usePrayer((s) => s.points);
  const sessions = usePrayer((s) => s.sessions);
  const [tab, setTab] = useState<Tab>("active");
  const ink = useThemeColor("text-primary");

  const active = points.filter((p) => !isAnswered(p));
  // Most recently answered first.
  const answered = points
    .filter(isAnswered)
    .sort((a, b) => (b.answeredAt ?? "").localeCompare(a.answeredAt ?? ""));
  // The two latest sessions where the user wrote down what God said.
  const notes = sessions.filter((s) => s.note).slice(-2).reverse();

  const addPoint = () => router.push("/prayer/add");
  const showList = tab === "active" ? active.length > 0 : answered.length > 0;

  return (
    <TabScreen>
      <LibraryHeader active="prayers" />

      <View accessibilityRole="tablist" className="flex-row items-center gap-2">
        <Pill
          label={active.length > 0 ? `Active · ${active.length}` : "Active"}
          selected={tab === "active"}
          onPress={() => setTab("active")}
        />
        <Pill
          label={answered.length > 0 ? `Answered · ${answered.length}` : "Answered"}
          selected={tab === "answered"}
          onPress={() => setTab("answered")}
        />
        <View className="flex-1" />
        {showList ? (
          <Pressable
            onPress={addPoint}
            accessibilityRole="button"
            accessibilityLabel="Add a prayer point"
            className="flex-row items-center gap-1 rounded-full bg-track-prayer px-3 py-2 active:opacity-80"
          >
            <AddCircleIcon size={16} color={ink} />
            <Text className="font-sans-semibold text-[13px] text-text-on-accent">Add</Text>
          </Pressable>
        ) : null}
      </View>

      {tab === "active" ? (
        active.length > 0 ? (
          active.map((p) => <PrayerCard key={p.id} point={p} />)
        ) : (
          <>
            <PrayerEmptyState
              pose="praying"
              lambHeight={190}
              title="No prayer points yet"
              body="Write down what's on your heart. Lamb will remind you to pray, and you can look back when God answers."
            />
            <Button label="Add a prayer point" variant="prayer" onPress={addPoint} />
          </>
        )
      ) : answered.length > 0 ? (
        answered.map((p) => <PrayerCard key={p.id} point={p} />)
      ) : (
        <>
          <PrayerEmptyState
            pose="hello"
            lambHeight={180}
            title="No answered prayers yet"
            body="When God answers, open a prayer point and mark it answered. It will show up here so you can look back on His faithfulness."
          />
          {ENCOURAGEMENT ? (
            <View className="gap-1 rounded-[16px] bg-chip-green-bg px-4 py-3">
              <Text className="font-scripture text-[14px] leading-[24px] text-text-primary">
                &ldquo;{refText(ENCOURAGEMENT)}&rdquo;
              </Text>
              <Text className="font-sans-semibold text-caption text-chip-green-text">Philippians 4:6 (KJV)</Text>
            </View>
          ) : null}
        </>
      )}

      {/* What God said in recent prayer times, with a link to the full journal (Figma 5.2). */}
      {tab === "active" && sessions.length > 0 ? (
        <>
          <View className="mt-1 flex-row items-center justify-between">
            <Text className="font-sans-semibold text-overline uppercase text-text-secondary">What God said</Text>
            <Pressable
              onPress={() => router.push("/prayer/journal")}
              hitSlop={10}
              accessibilityRole="link"
              className="active:opacity-60"
            >
              <Text className="font-sans-semibold text-[13px] text-brand-green">Journal</Text>
            </Pressable>
          </View>
          {notes.length > 0 ? (
            notes.map((s, i) => <JournalNote key={`${s.date}-${i}`} session={s} />)
          ) : (
            <Text className="font-sans text-caption text-text-secondary">
              Write down what God says after you pray. It will show up here.
            </Text>
          )}
        </>
      ) : null}
    </TabScreen>
  );
}

function Pill({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      className={`rounded-full px-4 py-2 ${
        selected ? "bg-brand-ink" : "border-[1.5px] border-border-default bg-bg-card"
      }`}
    >
      <Text className={`font-sans-semibold text-[13px] ${selected ? "text-text-on-dark" : "text-text-primary"}`}>
        {label}
      </Text>
    </Pressable>
  );
}
