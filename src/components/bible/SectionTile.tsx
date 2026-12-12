import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import type { Section } from "@/data/bible-sections";
import { useThemeColor } from "@/hooks/useThemeColor";
import { booksIn } from "@/lib/bible";
import { SectionIcon } from "./SectionIcon";

/** A coloured tile on the Bible screen (Figma 3.2). */
export function SectionTile({ section, width }: { section: Section; width: number }) {
  const fill = useThemeColor(section.color);
  const text = useThemeColor(section.darkText ? "text-on-accent" : "text-on-fill");
  const books = booksIn(section.id).length;

  return (
    <Pressable
      onPress={() => router.push(`/bible/sections/${section.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${section.name}, ${books} ${books === 1 ? "book" : "books"}`}
      className="h-[84px] justify-between rounded-[18px] p-[11px] active:opacity-80"
      style={{ width, backgroundColor: fill, boxShadow: "3px 4px 0px 0px rgba(29, 29, 27, 0.15)" }}
    >
      <View className="flex-row items-start justify-between">
        <SectionIcon id={section.id} size={24} color={text} />
        <Text className="font-sans text-[11px]" style={{ color: text }}>
          {books} {books === 1 ? "book" : "books"}
        </Text>
      </View>
      <Text className="font-sans-bold text-[13px] leading-[15px]" style={{ color: text }}>
        {section.name}
      </Text>
    </Pressable>
  );
}
