import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { AddCircleIcon } from "@solar-icons/react-native/linear/add-circle";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { CenterHeader } from "@/components/CenterHeader";
import { Chip } from "@/components/circles/Chip";
import { CircleMissing } from "@/components/circles/CircleMissing";
import { MemberAvatar } from "@/components/circles/MemberAvatar";
import { useMe } from "@/components/circles/useMe";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { useThemeColor } from "@/hooks/useThemeColor";
import { ME } from "@/lib/circles";
import { relativeDay } from "@/lib/dates";
import { useCircle, useCircles } from "@/stores/circles";

// Figma 6.13 · Testimony wall
export default function TestimoniesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circle = useCircle(id);
  const amens = useCircles((s) => s.amens);
  const toggleAmen = useCircles((s) => s.toggleAmen);
  const me = useMe();
  const white = useThemeColor("text-on-dark");
  const green = useThemeColor("chip-green-text");
  const ink = useThemeColor("text-primary");
  const orange = useThemeColor("chip-orange-text");

  if (!circle) return <CircleMissing />;

  return (
    <ScreenView>
      <CenterHeader
        title={circle.name}
        tone="soft"
        right={
          <Pressable
            onPress={() => router.push(`/circles/${circle.id}/new-testimony`)}
            accessibilityRole="button"
            accessibilityLabel="Share a testimony"
            className="size-11 items-center justify-center rounded-full bg-brand-green-fill active:opacity-80"
          >
            <AddCircleIcon size={24} color={white} />
          </Pressable>
        }
      />
      <Text accessibilityRole="header" className="mt-xs font-display text-display-l text-text-primary">
        Testimonies
      </Text>
      <Text className="font-sans text-body-m text-text-secondary">What God did for us this month</Text>

      {circle.testimonies.length === 0 ? (
        <View className="items-center gap-sm pt-lg">
          <Lamb pose="praying" height={120} decorative />
          <Text className="text-center font-sans text-body-m text-text-secondary">
            No testimonies yet. When a prayer is answered, tap + and tell your circle.
          </Text>
        </View>
      ) : null}

      {circle.testimonies.map((t) => {
        const author = circle.members.find((m) => m.id === t.memberId);
        const name = t.memberId === ME ? me.name : (author?.name ?? "Someone");
        const said = amens.includes(`${circle.id}:${t.id}`);
        return (
          <View key={t.id} className="gap-sm rounded-md bg-bg-card p-4">
            <View className="flex-row items-center gap-sm">
              <MemberAvatar name={name} color={author?.color ?? "green"} />
              <View>
                <Text className="font-sans-semibold text-label-m text-text-primary">{name}</Text>
                <Text className="font-sans text-caption text-text-secondary">{relativeDay(new Date(t.date))}</Text>
              </View>
            </View>
            <Chip label={`Answered · ${t.answered}`} icon={<CheckCircleIcon size={12} color={green} />} />
            <Text className="font-sans text-[15px] leading-[22px] text-text-primary">{t.text}</Text>
            <Pressable
              onPress={() => toggleAmen(circle.id, t.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: said }}
              accessibilityLabel={`Amen, ${t.amens}`}
              className={`flex-row items-center gap-xs self-start rounded-full px-md py-1.5 active:opacity-70 ${
                said ? "bg-chip-orange-bg" : "bg-bg-muted"
              }`}
            >
              <HandHeartIcon size={18} color={said ? orange : ink} />
              <Text
                className={`font-sans-semibold text-label-m ${said ? "text-chip-orange-text" : "text-text-primary"}`}
              >
                Amen · {t.amens}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </ScreenView>
  );
}
