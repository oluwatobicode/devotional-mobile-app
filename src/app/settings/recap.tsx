import { FireIcon } from "@solar-icons/react-native/bold/fire";
import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { Book2Icon } from "@solar-icons/react-native/linear/book-2";
import { CloseCircleIcon } from "@solar-icons/react-native/linear/close-circle";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import { HomeSmileIcon } from "@solar-icons/react-native/linear/home-smile";
import { PlayCircleIcon } from "@solar-icons/react-native/linear/play-circle";
import { ShareIcon } from "@solar-icons/react-native/linear/share";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { TextLink } from "@/components/TextLink";
import { RecapStoryCard } from "@/components/you/RecapStoryCard";
import { hours, listNames, plural } from "@/components/you/recap";
import { useMonthRecap } from "@/components/you/useRecap";
import { useShareImage } from "@/hooks/useShareImage";
import { useThemeColor } from "@/hooks/useThemeColor";

type Icon = React.ComponentType<{ size?: number; color?: string }>;

// Figma 8.5 · Monthly recap · Your December (the share image is 8.6)
export default function MonthlyRecapScreen() {
  const recap = useMonthRecap();
  const ink = useThemeColor("text-primary");
  const { ref, sharing, share } = useShareImage({ dialogTitle: `Share my ${recap.month}` });

  const firstName = recap.user?.name.split(" ")[0];
  const greeting = recap.activeDays > 0 ? `What a month${firstName ? `, ${firstName}` : ""}.` : "A fresh month.";
  const footer = ["lamba.app", recap.user?.campus].filter(Boolean).join(" · ");
  const prayer = hours(recap.prayerMinutes);
  const top = recap.circle;

  return (
    <ScreenView
      footer={
        <>
          <Button label={`Share my ${recap.month}`} onPress={share} loading={sharing} />
          <Text className="text-center">
            <TextLink tone="ink" size={14} onPress={() => router.back()}>
              Close
            </TextLink>
          </Text>
        </>
      }
    >
      {/* Top bar: ✕, title, share */}
      <View className="-my-2 h-11 flex-row items-center justify-between">
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close" className="active:opacity-60">
          <CloseCircleIcon size={26} color={ink} />
        </Pressable>
        <Text className="font-sans-semibold text-[13px] text-text-secondary">Monthly recap</Text>
        <Pressable onPress={share} disabled={sharing} hitSlop={12} accessibilityRole="button" accessibilityLabel="Share" className="active:opacity-60">
          <ShareIcon size={22} color={ink} />
        </Pressable>
      </View>

      <View className="flex-row items-center gap-2">
        <View className="flex-1 gap-1">
          <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
            {`Your ${recap.month}`}
          </Text>
          <Text className="font-sans text-body-m text-text-secondary">
            {`${greeting} ${recap.activeDays} of ${recap.daysSoFar} days with God.`}
          </Text>
        </View>
        <Lamb pose="too-cool" height={100} decorative />
      </View>

      <View className="gap-sm">
        <View className="flex-row gap-sm">
          <Stat icon={Book2Icon} tint="track-bible" bg="bg-chip-blue-bg" value={String(recap.chapters)} label={recap.chapters === 1 ? "chapter read" : "chapters read"} />
          <Stat icon={HandHeartIcon} tint="track-prayer" bg="bg-chip-orange-bg" value={prayer} label="of prayer" />
          <Stat icon={PlayCircleIcon} tint="track-sermon" bg="bg-chip-purple-bg" value={String(recap.sermons)} label={recap.sermons === 1 ? "sermon" : "sermons"} />
        </View>
        <View className="flex-row gap-sm">
          <Stat icon={FireIcon} tint="deco-flame" bg="bg-chip-orange-bg" value={plural(recap.longestStreak, "day")} label="longest streak" />
          <Stat icon={CheckCircleIcon} tint="brand-green" bg="bg-chip-green-bg" value={String(recap.answered)} label={recap.answered === 1 ? "answered prayer" : "answered prayers"} />
        </View>
      </View>

      {recap.books.list.length > 0 ? (
        <View className="gap-2 rounded-md bg-bg-card p-md">
          <Text className="font-sans-semibold text-overline uppercase text-text-secondary">{recap.books.title}</Text>
          <View className="flex-row flex-wrap gap-xs">
            {recap.books.list.map((book) => (
              <View key={book.id} className="rounded-full bg-chip-blue-bg px-sm py-1">
                <Text className="font-sans-semibold text-caption text-chip-blue-text">{book.name}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {top ? (
        <Pressable
          onPress={() => router.push({ pathname: "/circles/[id]", params: { id: top.circle.id } })}
          accessibilityRole="button"
          accessibilityLabel={`Top circle, ${top.circle.name}, ${top.detail}`}
          className="flex-row items-center gap-3 rounded-md bg-bg-card px-md py-3 active:opacity-80"
        >
          <View className="size-[42px] items-center justify-center rounded-sm bg-chip-green-bg">
            <HomeSmileIcon size={22} color={ink} />
          </View>
          <View className="flex-1 gap-[2px]">
            <Text className="font-sans text-caption text-text-secondary">Top circle</Text>
            <Text numberOfLines={1} className="font-sans-semibold text-[15px] leading-[20px] text-text-primary">
              {top.circle.name}
            </Text>
            <Text className="font-sans-semibold text-caption text-brand-green">{top.detail}</Text>
          </View>
          <AltArrowRightIcon size={18} color={ink} />
        </Pressable>
      ) : null}

      {/* The 9:16 story card (Figma 8.6) lives off-screen: it only exists to be photographed by `share`. */}
      <View
        pointerEvents="none"
        style={{ position: "absolute", left: -10000, top: 0 }}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <RecapStoryCard
          ref={ref}
          month={recap.month}
          year={recap.year}
          stats={[
            { value: String(recap.chapters), label: "chapters read" },
            { value: prayer, label: "of prayer" },
            { value: String(recap.sermons), label: recap.sermons === 1 ? "sermon" : "sermons" },
            { value: plural(recap.longestStreak, "day"), label: "longest streak" },
          ]}
          answered={recap.answered}
          books={
            recap.books.list.length > 0
              ? `${recap.books.title === "Books finished" ? "Finished" : "Read"} ${listNames(recap.books.list.map((b) => b.name))}`
              : undefined
          }
          footer={footer}
        />
      </View>
    </ScreenView>
  );
}

type StatProps = {
  icon: Icon;
  tint: "track-bible" | "track-prayer" | "track-sermon" | "deco-flame" | "brand-green";
  bg: string;
  value: string;
  label: string;
};

/** Coloured tile: icon, big number, small label. */
function Stat({ icon: StatIcon, tint, bg, value, label }: StatProps) {
  const color = useThemeColor(tint);
  return (
    <View className={`flex-1 gap-1 rounded-md p-3 ${bg}`} accessible accessibilityLabel={`${value} ${label}`}>
      <StatIcon size={20} color={color} />
      <Text numberOfLines={1} className="font-display-bold text-heading-m text-text-primary">{value}</Text>
      <Text numberOfLines={1} className="font-sans text-[11px] leading-[15px] text-text-primary">{label}</Text>
    </View>
  );
}
