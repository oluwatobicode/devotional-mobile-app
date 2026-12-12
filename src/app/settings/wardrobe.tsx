import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { LockIcon } from "@solar-icons/react-native/linear/lock";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { CenterHeader } from "@/components/CenterHeader";
import { ScreenView } from "@/components/Screen";
import { DressedLamb } from "@/components/you/DressedLamb";
import { useStats } from "@/components/you/useStats";
import { toggleItem, WARDROBE, wardrobeItem, type WardrobeItem } from "@/components/you/wardrobe";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useWardrobe, type WardrobeItemId } from "@/stores/wardrobe";

// Figma 8.13 · Dress up Lamb · wardrobe
export default function WardrobeScreen() {
  const saved = useWardrobe((s) => s.wearing);
  const setWearing = useWardrobe((s) => s.setWearing);
  const { badges } = useStats();

  // Try things on here; nothing is kept until "Save".
  const [wearing, setDraft] = useState<WardrobeItemId[]>(saved);

  const isUnlocked = (item: WardrobeItem) =>
    !item.unlock || badges.some((b) => b.id === item.unlock?.badge && b.earned);

  const save = () => {
    setWearing(wearing);
    router.back();
  };

  // Two rows of three, like Figma.
  const rows = [WARDROBE.slice(0, 3), WARDROBE.slice(3, 6)];

  return (
    <ScreenView>
      <CenterHeader
        title="Wardrobe"
        tone="soft"
        right={
          <Text
            onPress={save}
            accessibilityRole="button"
            suppressHighlighting
            className="font-sans-semibold text-label-m text-brand-green"
          >
            Save
          </Text>
        }
      />

      <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
        Dress up Lamb
      </Text>

      <View className="h-[250px] items-center justify-end rounded-lg bg-chip-green-bg pb-sm pt-lg">
        <DressedLamb wearing={wearing} height={210} />
      </View>

      <View className="flex-row flex-wrap items-center gap-2">
        <Text className="font-sans-semibold text-[13px] leading-[17px] text-text-secondary">Wearing:</Text>
        {wearing.length === 0 ? (
          <Text className="font-sans text-[13px] text-text-secondary">nothing yet</Text>
        ) : (
          wearing.map((id) => (
            <View key={id} className="rounded-full bg-chip-green-bg px-sm py-1">
              <Text className="font-sans-semibold text-caption text-chip-green-text">{wardrobeItem(id)?.name}</Text>
            </View>
          ))
        )}
      </View>

      {rows.map((row, i) => (
        <View key={i} className="flex-row gap-sm">
          {row.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              wearing={wearing.includes(item.id)}
              unlocked={isUnlocked(item)}
              onPress={() => setDraft((w) => toggleItem(w, item.id))}
            />
          ))}
        </View>
      ))}

      <Text className="font-sans text-caption text-text-secondary">
        Earn badges to unlock more. Locked items show which badge opens them.
      </Text>
    </ScreenView>
  );
}

type ItemCardProps = { item: WardrobeItem; wearing: boolean; unlocked: boolean; onPress: () => void };

/** One item: picture, name, and "Wearing", "Owned" or the badge that unlocks it. */
function ItemCard({ item, wearing, unlocked, onPress }: ItemCardProps) {
  const green = useThemeColor("brand-green");
  const grey = useThemeColor("text-secondary");
  const status = wearing ? "Wearing" : unlocked ? "Owned" : `Locked, needs ${item.unlock?.label}`;

  return (
    <Pressable
      onPress={onPress}
      disabled={!unlocked}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${status}`}
      accessibilityState={{ selected: wearing, disabled: !unlocked }}
      className={`flex-1 items-center gap-1 rounded-md px-xs py-sm active:opacity-80 ${
        unlocked ? "bg-bg-card" : "bg-bg-muted"
      } ${wearing ? "border-2 border-brand-green" : "border-2 border-transparent"}`}
    >
      <View className="h-10 w-12 items-center justify-center">
        <Image source={item.thumb.source} contentFit="contain" style={{ width: item.thumb.width, height: item.thumb.height }} />
      </View>
      <Text
        numberOfLines={1}
        className={`text-center font-sans-semibold text-caption ${unlocked ? "text-text-primary" : "text-text-secondary"}`}
      >
        {item.name}
      </Text>
      {wearing ? (
        <View className="flex-row items-center gap-[3px]">
          <CheckCircleIcon size={12} color={green} />
          <Text className="font-sans text-[10px] leading-[14px] text-brand-green">Wearing</Text>
        </View>
      ) : unlocked ? (
        <Text className="font-sans text-[10px] leading-[14px] text-text-secondary">Owned</Text>
      ) : (
        <View className="flex-row items-center gap-[3px]">
          <LockIcon size={12} color={grey} />
          <Text numberOfLines={1} className="font-sans text-[10px] leading-[14px] text-text-secondary">
            {item.unlock?.label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
