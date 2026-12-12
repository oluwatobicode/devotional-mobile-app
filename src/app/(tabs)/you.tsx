import { FireIcon } from "@solar-icons/react-native/bold/fire";
import { CalendarMarkIcon } from "@solar-icons/react-native/linear/calendar-mark";
import { SettingsIcon } from "@solar-icons/react-native/linear/settings";
import { StarsIcon } from "@solar-icons/react-native/linear/stars";
import { TShirtIcon } from "@solar-icons/react-native/linear/t-shirt";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { YouSkeleton } from "@/components/states/skeletons";
import { TabScreen } from "@/components/TabScreen";
import { BellButton } from "@/components/today/BellButton";
import { Avatar } from "@/components/you/Avatar";
import { BadgeIcon } from "@/components/you/BadgeIcon";
import { LinkRow, RowGroup } from "@/components/you/LinkRow";
import { MonthCalendar } from "@/components/you/MonthCalendar";
import { SectionLabel } from "@/components/you/SectionLabel";
import { shortHours } from "@/components/you/stats";
import { useStats } from "@/components/you/useStats";
import { useHydrated } from "@/hooks/useHydrated";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useAuth } from "@/stores/auth";
import { useMilestones } from "@/stores/milestones";
import { useProgress } from "@/stores/progress";

// Figma 8.1 · You
export default function YouScreen() {
  const user = useAuth((s) => s.user);
  const { progress, stats, badges, earned } = useStats();
  const ink = useThemeColor("text-primary");
  const flame = useThemeColor("deco-flame");

  const name = user?.name ?? "";
  const today = new Date();
  const month = today.toLocaleDateString("en-GB", { month: "long" });
  const joined = user?.joinedAt
    ? `joined ${new Date(user.joinedAt).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}`
    : undefined;
  const subtitle = [user?.campus, joined].filter(Boolean).join(" · ") || user?.email;

  // Earned badges first, then fill the row of 5 with locked ones.
  const row = [...badges.filter((b) => b.earned), ...badges.filter((b) => !b.earned)].slice(0, 5);
  // Skeleton (Figma 11.7) until profile, progress and badges have loaded.
  const ready = useHydrated(useAuth, useProgress, useMilestones);

  if (!ready) return <YouSkeleton />;

  return (
    <TabScreen>
      <View className="flex-row items-center justify-between">
        <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
          You
        </Text>
        <View className="flex-row gap-sm">
          <BellButton unread />
          <Pressable
            onPress={() => router.push("/settings")}
            accessibilityRole="button"
            accessibilityLabel="Settings"
            className="size-10 items-center justify-center rounded-full bg-bg-card active:opacity-80"
          >
            <SettingsIcon size={22} color={ink} />
          </Pressable>
        </View>
      </View>

      {/* Profile: tap to edit */}
      <Pressable
        onPress={() => router.push("/settings/profile")}
        accessibilityRole="button"
        accessibilityLabel={`${name}, edit profile`}
        className="flex-row items-center gap-md active:opacity-80"
      >
        <Avatar name={name} size={68} />
        <View className="flex-1 items-start gap-1">
          <Text numberOfLines={1} className="font-display-bold text-heading-m text-text-primary">
            {name}
          </Text>
          {subtitle ? (
            <Text numberOfLines={1} className="font-sans text-caption text-text-secondary">
              {subtitle}
            </Text>
          ) : null}
          <View className="flex-row items-center gap-1 rounded-full bg-brand-ink px-2 py-[3px]">
            <FireIcon size={14} color={flame} />
            <Text className="font-sans-semibold text-[11px] text-text-on-dark">
              {stats.streak}-day streak
            </Text>
          </View>
        </View>
      </Pressable>

      <MonthCalendar progress={progress} />

      {/* Stats: tap for the full "Your walk" page */}
      <Pressable
        onPress={() => router.push("/settings/walk")}
        accessibilityRole="button"
        accessibilityLabel="Your walk"
        className="flex-row gap-sm active:opacity-80"
      >
        <Stat value={String(stats.chaptersRead)} label="chapters read" bg="bg-tint-bible" />
        <Stat value={shortHours(stats.prayerMinutes)} label="prayed" bg="bg-tint-prayer" />
        <Stat value={String(stats.sermonsWatched)} label="sermons" bg="bg-tint-sermon" />
      </Pressable>

      <SectionLabel
        right={
          <Text
            onPress={() => router.push("/settings/badges")}
            accessibilityRole="link"
            suppressHighlighting
            className="font-sans-semibold text-[13px] text-brand-green"
          >
            See all
          </Text>
        }
      >
        {`Badges · ${earned} of ${badges.length}`}
      </SectionLabel>

      <Pressable
        onPress={() => router.push("/settings/badges")}
        accessibilityRole="button"
        accessibilityLabel={`${earned} of ${badges.length} badges earned`}
        className="flex-row gap-sm"
      >
        {row.map((badge) => (
          <BadgeIcon key={badge.id} badge={badge} shape="tile" />
        ))}
      </Pressable>

      {/* Recaps and Lamb's wardrobe (Figma 8.5, 8.13, 8.14). */}
      <RowGroup>
        <LinkRow
          icon={CalendarMarkIcon}
          title={`Your ${month}`}
          description="Monthly recap"
          onPress={() => router.push("/settings/recap")}
          divider
        />
        <LinkRow
          icon={StarsIcon}
          title={`${today.getFullYear()} with God`}
          description="Year in review"
          onPress={() => router.push("/settings/year")}
          divider
        />
        <LinkRow
          icon={TShirtIcon}
          title="Dress up Lamb"
          description="Wardrobe"
          onPress={() => router.push("/settings/wardrobe")}
        />
      </RowGroup>
    </TabScreen>
  );
}

function Stat({ value, label, bg }: { value: string; label: string; bg: string }) {
  return (
    <View className={`flex-1 items-center gap-0.5 rounded-md p-3 ${bg}`}>
      <Text className="font-display-bold text-heading-m text-text-primary">{value}</Text>
      <Text className="font-sans text-[11px] text-text-primary">{label}</Text>
    </View>
  );
}
