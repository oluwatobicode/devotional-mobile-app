import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import { HomeSmileIcon } from "@solar-icons/react-native/linear/home-smile";
import { LeafIcon } from "@solar-icons/react-native/linear/leaf";
import { StarIcon } from "@solar-icons/react-native/linear/star";
import { TargetIcon } from "@solar-icons/react-native/linear/target";
import { WalletMoneyIcon } from "@solar-icons/react-native/linear/wallet-money";
import { router } from "expo-router";
import { Pressable, Text } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";
import { collectionHref, sermonsInTopic, type TopicId } from "@/lib/sermons";

/** Colours and icon for each topic (Figma "Topic tile"). Light text on dark tiles, dark on light ones. */
export const TOPIC_STYLE = {
  faith: { Icon: StarIcon, bg: "bg-track-bible", ink: "text-on-fill" },
  prayer: { Icon: HandHeartIcon, bg: "bg-track-prayer", ink: "text-on-accent" },
  purpose: { Icon: TargetIcon, bg: "bg-track-sermon", ink: "text-on-fill" },
  family: { Icon: HomeSmileIcon, bg: "bg-accent-teal", ink: "text-on-accent" },
  finance: { Icon: WalletMoneyIcon, bg: "bg-accent-rose", ink: "text-on-fill" },
  purity: { Icon: LeafIcon, bg: "bg-accent-moss", ink: "text-on-fill" },
} as const;

// Tailwind needs full class names written out, so map each ink token to its text class.
const TEXT_CLASS = { "text-on-fill": "text-text-on-fill", "text-on-accent": "text-text-on-accent" } as const;

/** One coloured tile in the Topics grid. Opens the list of sermons on that topic. */
export function TopicTile({ topic, label }: { topic: TopicId; label: string }) {
  const { Icon, bg, ink } = TOPIC_STYLE[topic];
  const color = useThemeColor(ink);
  const count = sermonsInTopic(topic).length;

  return (
    <Pressable
      onPress={() => router.push(collectionHref(`topic-${topic}`))}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${count} sermons`}
      className={`h-[92px] flex-1 justify-between rounded-[20px] p-3 active:opacity-80 ${bg}`}
      style={{ boxShadow: "3px 4px 0px 0px rgba(29, 29, 27, 0.15)" }}
    >
      <Icon size={26} color={color} />
      <Text className={`font-sans-bold text-[14px] leading-[17px] ${TEXT_CLASS[ink]}`}>
        {label}
        {"\n"}
        <Text className="font-sans text-[11px]">{count} sermons</Text>
      </Text>
    </Pressable>
  );
}
