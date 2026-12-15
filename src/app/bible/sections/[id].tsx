import { AltArrowDownIcon } from "@solar-icons/react-native/linear/alt-arrow-down";
import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { SectionIcon } from "@/components/bible/SectionIcon";
import { CenterHeader } from "@/components/CenterHeader";
import { ScreenView } from "@/components/Screen";
import type { Book } from "@/data/bible-books";
import { TESTAMENT_NAMES } from "@/data/bible-sections";
import { useThemeColor } from "@/hooks/useThemeColor";
import {
  booksIn,
  chapterHref,
  countChapters,
  countRead,
  getSection,
} from "@/lib/bible";
import { useBible } from "@/stores/bible";

const COLUMNS = 10;
const GAP = 6;

// bible section page
export default function SectionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const section = getSection(id);
  const read = useBible((s) => s.read);
  const current = useBible((s) => s.current);
  const fill = useThemeColor(section?.color ?? "track-bible");
  const onFill = useThemeColor(
    section?.darkText ? "text-on-accent" : "text-on-fill",
  );
  const ink = useThemeColor("brand-ink");

  const books = section ? booksIn(section.id) : [];
  const [open, setOpen] = useState(
    () => books.find((b) => b.id === current.book)?.id ?? null,
  );

  if (!section) {
    return (
      <ScreenView>
        <CenterHeader title="Bible" tone="soft" />
        <Text className="mt-xl text-center font-sans text-body-m text-text-secondary">
          Section not found.
        </Text>
      </ScreenView>
    );
  }

  return (
    <ScreenView>
      <View className="gap-3">
        <CenterHeader title={TESTAMENT_NAMES[section.testament]} tone="soft" />

        <View
          className="mt-4 flex-row items-center gap-md rounded-[24px] p-lg"
          style={{ backgroundColor: fill, boxShadow: `4px 5px 0px 0px ${ink}` }}
        >
          <View className="size-14 items-center justify-center rounded-[18px] bg-alpha-white-18">
            <SectionIcon id={section.id} size={30} color={onFill} />
          </View>
          <View className="flex-1">
            <Text
              accessibilityRole="header"
              className="font-display text-[28px]"
              style={{ color: onFill }}
            >
              {section.name}
            </Text>
            <Text className="font-sans text-[13px]" style={{ color: onFill }}>
              {books.length} {books.length === 1 ? "book" : "books"} ·{" "}
              {countRead(read, books)} of {countChapters(books)} chapters
            </Text>
          </View>
        </View>

        {books.map((book) =>
          book.id === open ? (
            <OpenBook key={book.id} book={book} onClose={() => setOpen(null)} />
          ) : (
            <ClosedBook
              key={book.id}
              book={book}
              onOpen={() => setOpen(book.id)}
            />
          ),
        )}
      </View>
    </ScreenView>
  );
}

// closed book row
function ClosedBook({ book, onOpen }: { book: Book; onOpen: () => void }) {
  const done = useBible((s) => s.read[book.id]?.length ?? 0);
  const secondary = useThemeColor("text-secondary");

  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`${book.name}, ${done} of ${book.chapters} chapters read. Show chapters`}
      className="h-[60px] flex-row items-center rounded-[16px] bg-bg-card px-[14px] active:opacity-80"
    >
      <View className="flex-1 gap-0.5">
        <Text className="font-sans-semibold text-[15px] text-text-primary">
          {book.name}
        </Text>
        <Text className="font-sans text-caption text-text-secondary">
          {done} of {book.chapters} chapters
        </Text>
      </View>
      <AltArrowRightIcon size={20} color={secondary} />
    </Pressable>
  );
}

// open book with chapter grid
function OpenBook({ book, onClose }: { book: Book; onClose: () => void }) {
  const read = useBible((s) => s.read[book.id]);
  const current = useBible((s) => s.current);
  const secondary = useThemeColor("text-secondary");
  const [width, setWidth] = useState(0);
  const chip = Math.floor((width - GAP * (COLUMNS - 1)) / COLUMNS);
  const done = read?.length ?? 0;

  return (
    <View className="gap-sm rounded-[20px] bg-bg-card p-[14px]">
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={`${book.name}. Hide chapters`}
        className="flex-row items-center active:opacity-70"
      >
        <View className="flex-1 gap-0.5">
          <Text className="font-sans-bold text-heading-s text-text-primary">
            {book.name}
          </Text>
          <Text className="font-sans text-caption text-text-secondary">
            {done} of {book.chapters} chapters · tap a chapter to read
          </Text>
        </View>
        <AltArrowDownIcon size={20} color={secondary} />
      </Pressable>

      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        className="flex-row flex-wrap"
        style={{ gap: GAP }}
      >
        {width > 0 &&
          Array.from({ length: book.chapters }, (_, i) => {
            const chapter = i + 1;
            const isRead = read?.includes(chapter);
            const isCurrent =
              current.book === book.id && current.chapter === chapter;
            return (
              <Pressable
                key={chapter}
                onPress={() =>
                  router.push(chapterHref({ book: book.id, chapter }))
                }
                accessibilityRole="button"
                accessibilityLabel={`${book.name} ${chapter}${isRead ? ", read" : ""}`}
                className={`h-7 items-center justify-center rounded-[8px] active:opacity-70 ${
                  isRead
                    ? "bg-brand-green-fill"
                    : isCurrent
                      ? "border-2 border-text-primary bg-bg-card"
                      : "bg-bg-app"
                }`}
                style={{ width: chip }}
              >
                <Text
                  className={`font-sans-semibold text-caption ${
                    isRead
                      ? "text-text-on-dark"
                      : isCurrent
                        ? "text-text-primary"
                        : "text-text-secondary"
                  }`}
                >
                  {chapter}
                </Text>
              </Pressable>
            );
          })}
      </View>
    </View>
  );
}
