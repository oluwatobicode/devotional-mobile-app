import { PauseIcon } from "@solar-icons/react-native/bold/pause";
import { PlayIcon } from "@solar-icons/react-native/bold/play";
import { NotebookIcon } from "@solar-icons/react-native/linear/notebook";
import { PenNewSquareIcon } from "@solar-icons/react-native/linear/pen-new-square";
import { RestartIcon } from "@solar-icons/react-native/linear/restart";
import { SkipNextIcon } from "@solar-icons/react-native/linear/skip-next";
import { Tuning2Icon } from "@solar-icons/react-native/linear/tuning-2";
import * as Haptics from "expo-haptics";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { CenterHeader } from "@/components/CenterHeader";
import { Lamb } from "@/components/Lamb";
import { AddPrayerPoint } from "@/components/prayer/AddPrayerPoint";
import { PrayerPointRow } from "@/components/prayer/PrayerPointRow";
import today from "@/data/today.json";
import { useCompleteTask } from "@/hooks/useCompleteTask";
import { useThemeColor } from "@/hooks/useThemeColor";
import { dayKey } from "@/lib/dates";
import { formatClock, formatMinutes } from "@/lib/duration";
import { usePrayer } from "@/stores/prayer";

const ROUNDS = ["Worship", "Thanks", "Requests", "Listening"];
const BELL_EVERY = 15 * 60; // seconds
const KEEP_AWAKE_TAG = "prayer-timer";

// Figma 2.7 · Prayer timer
export default function PrayerSessionScreen() {
  const insets = useSafeAreaInsets();
  const settings = usePrayer((s) => s.settings);
  const allPoints = usePrayer((s) => s.points);
  const points = allPoints.filter((p) => !p.answeredAt);
  const addSession = usePrayer((s) => s.addSession);
  const completeTask = useCompleteTask();

  const ink = useThemeColor("text-primary");
  const onDark = useThemeColor("text-on-dark");
  const placeholder = useThemeColor("text-secondary");

  // ── Timer ────────────────────────────────────────────────────────────────
  // While running we store the moment it ends (`endsAt`), not a counter. A counter drifts
  // and stops when the app is in the background; a timestamp is always right.
  const total = settings.minutes * 60;
  const [remaining, setRemaining] = useState(total); // seconds left while paused
  const [endsAt, setEndsAt] = useState<number | null>(null); // null = paused
  const [now, setNow] = useState(() => Date.now());
  const running = endsAt !== null;
  const left = running ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : remaining;
  const elapsed = total - left;

  // Length changed in settings? Start over. (Adjusting state during render is React's
  // recommended way to reset state when an input changes, instead of an effect.)
  const [timerFor, setTimerFor] = useState(total);
  if (timerFor !== total) {
    setTimerFor(total);
    setRemaining(total);
    setEndsAt(null);
  }

  // Tick 4 times a second while running so the clock never skips a number.
  // When a tick finds the time is up, it stops the timer and buzzes. (Doing that here, in
  // the interval's callback, rather than in a separate effect that watches `left`, avoids
  // setting state straight from an effect body.)
  useEffect(() => {
    if (endsAt === null) return;
    const id = setInterval(() => {
      const t = Date.now();
      if (t >= endsAt) {
        setEndsAt(null);
        setRemaining(0);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        setNow(t);
      }
    }, 250);
    return () => clearInterval(id);
  }, [endsAt]);

  // Gentle bell: a soft buzz every 15 minutes.
  const bellCount = Math.floor(elapsed / BELL_EVERY);
  const lastBell = useRef(0);
  useEffect(() => {
    if (bellCount > lastBell.current) {
      lastBell.current = bellCount;
      if (settings.gentleBell && left > 0) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, [bellCount, settings.gentleBell, left]);

  // Keep the screen on while praying, if that setting is on.
  useEffect(() => {
    if (!running || !settings.keepScreenOn) return;
    activateKeepAwakeAsync(KEEP_AWAKE_TAG);
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG);
    };
  }, [running, settings.keepScreenOn]);

  const setLeft = (seconds: number) => {
    if (running) {
      setEndsAt(Date.now() + seconds * 1000);
      setNow(Date.now());
    } else {
      setRemaining(seconds);
    }
  };

  const playPause = () => {
    if (running) {
      setRemaining(left);
      setEndsAt(null);
      return;
    }
    const start = left === 0 ? total : left; // finished? play again from the top
    if (left === 0) lastBell.current = 0;
    setNow(Date.now());
    setEndsAt(Date.now() + start * 1000);
  };

  const restart = () => {
    lastBell.current = 0;
    setEndsAt(null);
    setRemaining(total);
  };

  // With rounds: jump to the next round. Without: jump to the end.
  const roundLength = total / ROUNDS.length;
  const round = Math.min(ROUNDS.length - 1, Math.floor(elapsed / roundLength));
  const skip = () => {
    const isLastRound = round === ROUNDS.length - 1;
    setLeft(settings.splitRounds && !isLastRound ? Math.round(total - (round + 1) * roundLength) : 0);
  };

  // ── Notes + finish ───────────────────────────────────────────────────────
  const [note, setNote] = useState("");

  const amen = () => {
    addSession({
      date: dayKey(new Date()),
      minutes: Math.max(1, Math.round(elapsed / 60)),
      points: points.length,
      note: note.trim(),
    });
    const finishedDay = completeTask("prayer");
    if (finishedDay) router.replace("/full-day");
    else router.back();
  };

  const sessionLabel = settings.splitRounds
    ? `${ROUNDS[round]} · round ${round + 1} of ${ROUNDS.length} · Edit`
    : `${formatMinutes(settings.minutes)} session · Edit`;

  return (
    <KeyboardAvoidingView
      behavior="padding"
      className="flex-1 bg-bg-app"
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 10 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="px-[28px]">
          <CenterHeader
            title={`Praying about ${today.prayerTopic}`}
            tone="soft"
            right={
              <Pressable
                onPress={() => router.push("/library/prayers")}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel="Prayer journal"
                className="active:opacity-60"
              >
                <NotebookIcon size={22} color={ink} />
              </Pressable>
            }
          />
        </View>

        {/* ── Timer ── */}
        <View className="items-center pt-3">
          <Lamb pose="praying" height={105} />
          <Text
            accessibilityRole="timer"
            accessibilityLabel={`${formatClock(left)} left`}
            className="font-display text-[76px] leading-[80px] tracking-[-2px] text-text-primary"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {formatClock(left)}
          </Text>

          <View className="mt-2.5 h-1.5 w-[220px] overflow-hidden rounded-[3px] bg-border-default">
            <View
              className="h-full rounded-[3px] bg-track-prayer"
              style={{ width: `${(elapsed / total) * 100}%` }}
            />
          </View>

          <Pressable
            onPress={() => router.push("/prayer/settings")}
            accessibilityRole="button"
            accessibilityLabel="Edit prayer timer"
            className="mt-1.5 h-7 flex-row items-center gap-1.5 rounded-full bg-bg-card px-3 active:opacity-70"
          >
            <Tuning2Icon size={16} color={ink} />
            <Text className="font-sans-semibold text-[12px] text-text-primary">{sessionLabel}</Text>
          </Pressable>

          <View className="mt-1.5 flex-row items-center gap-[37px]">
            <Pressable onPress={restart} hitSlop={12} accessibilityRole="button" accessibilityLabel="Restart">
              <RestartIcon size={26} color={ink} />
            </Pressable>
            <Pressable
              onPress={playPause}
              accessibilityRole="button"
              accessibilityLabel={running ? "Pause" : "Start"}
              className="size-[62px] items-center justify-center rounded-full bg-brand-ink active:opacity-80"
            >
              {running ? <PauseIcon size={26} color={onDark} /> : <PlayIcon size={26} color={onDark} />}
            </Pressable>
            <Pressable
              onPress={skip}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={settings.splitRounds ? "Next round" : "Skip to end"}
            >
              <SkipNextIcon size={26} color={ink} />
            </Pressable>
          </View>
        </View>

        {/* ── Sheet: prayer points, note, Amen ── */}
        <View
          className="mt-[21px] flex-1 gap-2.5 rounded-t-[28px] bg-bg-card px-[18px] pt-3"
          style={{
            boxShadow: "0px -6px 24px 0px rgba(29, 29, 27, 0.08)",
            paddingBottom: Math.max(insets.bottom, 18),
          }}
        >
          <View className="h-[5px] w-10 self-center rounded-[3px] bg-border-default" />
          <Text accessibilityRole="header" className="mt-0.5 font-display-bold text-[20px] text-text-primary">
            Prayer points
          </Text>

          {points.map((point) => (
            <PrayerPointRow key={point.id} point={point} />
          ))}
          <AddPrayerPoint />

          <View className="flex-row items-center gap-1.5 pt-0.5">
            <PenNewSquareIcon size={18} color={ink} />
            <Text className="font-sans-semibold text-[13px] text-text-primary">What God said to me</Text>
          </View>
          <TextInput
            value={note}
            onChangeText={setNote}
            multiline
            placeholder="Write what you sensed, heard or read…"
            placeholderTextColor={placeholder}
            accessibilityLabel="What God said to me"
            className="min-h-[45px] rounded-[14px] border border-border-default bg-bg-card px-3.5 py-3 font-sans text-[15px] text-text-primary"
          />

          <View className="mt-auto pt-1">
            <Button label="Amen — mark as done" onPress={amen} />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
