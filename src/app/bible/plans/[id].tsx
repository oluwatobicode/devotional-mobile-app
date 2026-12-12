import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { CenterHeader } from "@/components/CenterHeader";
import { TONE_STYLE } from "@/components/plans/PlanIcon";
import { ScreenView } from "@/components/Screen";
import { useThemeColor } from "@/hooks/useThemeColor";
import { chapterHref } from "@/lib/bible";
import { countDone, currentDay, dayChapters, dayMinutes, dayName, getPlan, isDayDone, type PlanDay, type ReadingPlan } from "@/lib/plans";
import { useBible } from "@/stores/bible";
import { usePlans } from "@/stores/plans";

/** How many days to show before "+ 25 more days". */
const PREVIEW = 6;

/** Open the reader at the first chapter of a day. Next chapter carries on from there. */
const openDay = (day: PlanDay) => router.push(chapterHref(dayChapters(day)[0]));

// Figma 3.13 · Plan detail · Proverbs in a month
export default function PlanDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const plan = getPlan(id);

  if (!plan) {
    return (
      <ScreenView>
        <CenterHeader title="Reading plans" tone="soft" />
        <Text className="mt-xl text-center font-sans text-body-m text-text-secondary">Plan not found.</Text>
      </ScreenView>
    );
  }
  return <PlanDetail plan={plan} />;
}

function PlanDetail({ plan }: { plan: ReadingPlan }) {
  const progress = usePlans((s) => s.started[plan.id]);
  const start = usePlans((s) => s.start);
  const toggleDay = usePlans((s) => s.toggleDay);
  const restart = usePlans((s) => s.restart);
  const leave = usePlans((s) => s.leave);
  const read = useBible((s) => s.read);
  const rose = useThemeColor("accent-rose");
  const [showAll, setShowAll] = useState(false);

  const total = plan.days.length;
  const today = progress ? currentDay(plan, progress, read) : 1;
  const finished = today > total;
  const todayDay = plan.days[today - 1];

  // Collapsed list: 6 days, starting just before today so today is always visible.
  const first = progress ? Math.max(0, Math.min(today - 2, total - PREVIEW)) : 0;
  const shown = showAll ? plan.days : plan.days.slice(first, first + PREVIEW);
  const hidden = total - shown.length;

  const onStart = () => {
    start(plan.id);
    openDay(plan.days[0]);
  };

  const onLeave = () =>
    Alert.alert("Leave this plan?", "Your progress in it will be cleared.", [
      { text: "Cancel", style: "cancel" },
      { text: "Leave plan", style: "destructive", onPress: () => leave(plan.id) },
    ]);

  // "Do it with a circle": the church circle for this plan, or start a new circle.
  const withCircle = () =>
    plan.circleId
      ? router.push({ pathname: "/circles/[id]", params: { id: plan.circleId } })
      : router.push({ pathname: "/circles/new", params: plan.challenge ? { challenge: plan.challenge } : {} });

  const footer = !progress ? (
    <>
      <Button label="Start plan" onPress={onStart} />
      <FooterLink label="Do it with a circle" onPress={withCircle} />
    </>
  ) : finished ? (
    <>
      <Button label="Start again" variant="secondary" onPress={() => restart(plan.id)} />
      <FooterLink label="Leave plan" onPress={onLeave} />
    </>
  ) : (
    <>
      <Button label={`Read day ${today}`} onPress={() => openDay(todayDay)} />
      <FooterLink label={`Mark day ${today} done`} onPress={() => toggleDay(plan.id, today)} />
    </>
  );

  return (
    <ScreenView footer={footer}>
      <CenterHeader title="Reading plans" tone="soft" />

      <Hero plan={plan} done={progress ? countDone(plan, progress, read) : null} finished={finished} />

      <Text className="font-sans-semibold text-overline uppercase text-text-secondary">Days</Text>
      <View className="rounded-md bg-bg-card px-md py-0.5">
        {shown.map((day, i) => {
          const number = (showAll ? 0 : first) + i + 1;
          return (
            <DayRow
              key={number}
              plan={plan}
              day={day}
              number={number}
              done={!!progress && isDayDone(plan, number, progress, read)}
              isToday={!!progress && number === today}
              // Long-press ticks a day off (or back on) once the plan is started.
              onLongPress={progress ? () => toggleDay(plan.id, number) : undefined}
              divider={i < shown.length - 1}
            />
          );
        })}
      </View>

      {hidden > 0 || showAll ? (
        <Pressable onPress={() => setShowAll(!showAll)} accessibilityRole="button" className="items-center py-1 active:opacity-60">
          <Text className="font-sans-semibold text-[13px] text-text-secondary">
            {showAll ? "Show fewer days" : first === 0 ? `+ ${hidden} more days` : `Show all ${total} days`}
          </Text>
        </Pressable>
      ) : null}

      {progress && !finished ? (
        <Pressable onPress={onLeave} accessibilityRole="button" className="items-center py-1 active:opacity-60">
          <Text className="font-sans-semibold text-[13px]" style={{ color: rose }}>
            Leave plan
          </Text>
        </Pressable>
      ) : null}
    </ScreenView>
  );
}

/** Coloured card with the plan's name and blurb. `done` is null when the plan isn't started. */
function Hero({ plan, done, finished }: { plan: ReadingPlan; done: number | null; finished: boolean }) {
  const fill = useThemeColor(plan.color);
  const onFill = useThemeColor(plan.darkText ? "text-on-accent" : "text-on-fill");
  const total = plan.days.length;
  const people = plan.readers ? ` · ${plan.readers.toLocaleString("en-GB")} people at CCI` : "";

  return (
    <View className="gap-xs rounded-lg p-lg" style={{ backgroundColor: fill }}>
      <Text accessibilityRole="header" className="font-display-bold text-heading-m" style={{ color: onFill }}>
        {plan.title}
      </Text>
      <Text className="font-sans-semibold text-[13px] leading-[17px]" style={{ color: onFill }}>
        {total} days · {plan.minutes} min a day{people}
      </Text>
      <Text className="font-sans text-body-m" style={{ color: onFill }}>
        {plan.description}
      </Text>
      {done !== null ? (
        <View className="mt-1 gap-xs">
          <View className="h-1.5 overflow-hidden rounded-[3px] bg-alpha-white-30">
            <View className="h-full rounded-[3px]" style={{ width: `${(done / total) * 100}%`, backgroundColor: onFill }} />
          </View>
          <Text className="font-sans text-caption" style={{ color: onFill }}>
            {finished ? "Finished! Well done." : `${done} of ${total} days done`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

type DayRowProps = {
  plan: ReadingPlan;
  day: PlanDay;
  number: number;
  done: boolean;
  isToday: boolean;
  onLongPress?: () => void;
  divider: boolean;
};

function DayRow({ plan, day, number, done, isToday, onLongPress, divider }: DayRowProps) {
  const tone = TONE_STYLE[plan.tone];
  const onDark = useThemeColor("text-on-dark");
  const name = dayName(day);

  // Number box: green tick when done, outlined for today, plan colour otherwise.
  const box = done ? "bg-brand-green-fill" : isToday ? "border-2 border-text-primary bg-bg-card" : tone.bg;

  return (
    <Pressable
      onPress={() => openDay(day)}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={`Day ${number}, ${name}${done ? ", done" : isToday ? ", today" : ""}`}
      accessibilityHint={onLongPress ? "Opens the reading. Long press to mark the day done or not done" : "Opens the reading"}
      className={`flex-row items-center gap-3 py-sm active:opacity-70 ${divider ? "border-b border-border-default" : ""}`}
    >
      <View className={`size-10 items-center justify-center rounded-sm ${box}`}>
        {done ? (
          <CheckCircleIcon size={22} color={onDark} />
        ) : (
          <Text className={`font-sans-semibold text-[14px] ${isToday ? "text-text-primary" : tone.text}`}>{number}</Text>
        )}
      </View>
      <View className="flex-1 gap-px">
        <Text className="font-sans-semibold text-label-m text-text-primary">{name}</Text>
        <Text numberOfLines={1} className="font-sans text-caption text-text-secondary">
          {day.title}
        </Text>
      </View>
      <Text className="font-sans text-caption text-text-secondary">{dayMinutes(day)} min</Text>
    </Pressable>
  );
}

/** Underlined green text link under the main button (Figma "Do it with a circle"). */
function FooterLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" className="items-center active:opacity-60">
      <Text className="font-sans-semibold text-[14px] text-brand-green underline">{label}</Text>
    </Pressable>
  );
}
