import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { CenterHeader } from "@/components/CenterHeader";
import { PlanIcon, TONE_STYLE } from "@/components/plans/PlanIcon";
import { ScreenView } from "@/components/Screen";
import { useActivePlan } from "@/hooks/useActivePlan";
import { useThemeColor } from "@/hooks/useThemeColor";
import { currentDay, PLANS, type ReadingPlan } from "@/lib/plans";
import { useBible } from "@/stores/bible";
import { usePlans } from "@/stores/plans";

const openPlan = (id: string) => router.push({ pathname: "/bible/plans/[id]", params: { id } });

// Figma 3.12 · Reading plans
export default function ReadingPlansScreen() {
  const active = useActivePlan();
  // Featured: the plan in progress, or the first plan when none is started.
  const featured = active?.plan ?? PLANS[0];
  const others = PLANS.filter((p) => p.id !== featured.id);

  return (
    <ScreenView>
      <CenterHeader title="Library" tone="soft" />
      <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
        Reading plans
      </Text>

      <FeaturedCard plan={featured} day={active && !active.finished ? active.day : null} done={active?.done ?? 0} />

      <Text className="mt-1 font-sans-semibold text-overline uppercase text-text-secondary">Popular at CCI</Text>
      {others.map((plan) => (
        <PlanRow key={plan.id} plan={plan} />
      ))}
    </ScreenView>
  );
}

/** Big coloured card at the top. `day` is null when the plan isn't in progress. */
function FeaturedCard({ plan, day, done }: { plan: ReadingPlan; day: number | null; done: number }) {
  const fill = useThemeColor(plan.color);
  const onFill = useThemeColor(plan.darkText ? "text-on-accent" : "text-on-fill");
  const inProgress = day !== null;

  return (
    <Pressable
      onPress={() => openPlan(plan.id)}
      accessibilityRole="button"
      accessibilityLabel={`${plan.title}${inProgress ? `, day ${day} of ${plan.days.length}` : ""}`}
      className="gap-xs rounded-lg p-lg active:opacity-90"
      style={{ backgroundColor: fill }}
    >
      <Text className="font-sans-semibold text-overline uppercase" style={{ color: onFill }}>
        {inProgress ? "Featured · in progress" : "Featured"}
      </Text>
      <Text className="font-display-bold text-heading-m" style={{ color: onFill }}>
        {plan.title}
      </Text>
      <Text className="font-sans text-body-m" style={{ color: onFill }}>
        {plan.summary}
        {inProgress ? ` You are on day ${day}.` : ` ${plan.days.length} days.`}
      </Text>
      {inProgress ? (
        <View className="h-1.5 overflow-hidden rounded-[3px] bg-alpha-white-30">
          <View
            className="h-full rounded-[3px]"
            style={{ width: `${(done / plan.days.length) * 100}%`, backgroundColor: onFill }}
          />
        </View>
      ) : null}
    </Pressable>
  );
}

function PlanRow({ plan }: { plan: ReadingPlan }) {
  const tone = TONE_STYLE[plan.tone];
  const iconColor = useThemeColor(tone.token);
  const secondary = useThemeColor("text-secondary");
  const progress = usePlans((s) => s.started[plan.id]);
  const read = useBible((s) => s.read);

  // The chip: your progress if you started it, else people reading it, else its tag.
  const day = progress ? currentDay(plan, progress, read) : null;
  const chip =
    day !== null
      ? day > plan.days.length
        ? "Finished"
        : `Day ${day} of ${plan.days.length}`
      : plan.readers
        ? `${plan.readers.toLocaleString("en-GB")} reading`
        : plan.tag;

  return (
    <Pressable
      onPress={() => openPlan(plan.id)}
      accessibilityRole="button"
      accessibilityLabel={`${plan.title}, ${plan.days.length} days${chip ? `, ${chip}` : ""}`}
      className="flex-row items-center gap-3 rounded-md bg-bg-card px-md py-3 active:opacity-80"
    >
      <View className={`size-11 items-center justify-center rounded-sm ${tone.bg}`}>
        <PlanIcon name={plan.icon} color={iconColor} />
      </View>
      <View className="flex-1 items-start gap-[3px]">
        <Text className="font-sans-semibold text-[15px] leading-[20px] text-text-primary">{plan.title}</Text>
        <Text className="font-sans text-caption text-text-secondary">
          {plan.days.length} days · {plan.meta ?? `${plan.minutes} min a day`}
        </Text>
        {chip ? (
          <View className={`rounded-full px-2 py-[3px] ${tone.bg}`}>
            <Text className={`font-sans-semibold text-[11px] leading-[15px] ${tone.text}`}>{chip}</Text>
          </View>
        ) : null}
      </View>
      <AltArrowRightIcon size={18} color={secondary} />
    </Pressable>
  );
}
