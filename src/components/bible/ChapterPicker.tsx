import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { AltArrowLeftIcon } from "@solar-icons/react-native/linear/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { CloseCircleIcon } from "@solar-icons/react-native/linear/close-circle";
import { MagnifierIcon } from "@solar-icons/react-native/linear/magnifier";
import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { Book } from "@/data/bible-books";
import { TESTAMENT_NAMES, type Testament } from "@/data/bible-sections";
import { useThemeColor } from "@/hooks/useThemeColor";
import { booksInTestament, getBook, getSection, type Position, searchBooks } from "@/lib/bible";
import { useBible } from "@/stores/bible";
import { Segmented } from "./Segmented";

const COLUMNS = 6;

/**
 * Figma 3.6 / 3.7 · Chapter picker. A full-screen modal: choose a book, then a chapter.
 * `current` is the chapter open in the reader, shown in green.
 */
export function ChapterPicker({
  visible,
  current,
  onClose,
  onPick,
}: {
  visible: boolean;
  current: Position;
  onClose: () => void;
  onPick: (p: Position) => void;
}) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      {/* Rendering the content only while open resets it (back to the book list) each time. */}
      {visible ? <PickerContent current={current} onClose={onClose} onPick={onPick} /> : null}
    </Modal>
  );
}

function PickerContent({
  current,
  onClose,
  onPick,
}: {
  current: Position;
  onClose: () => void;
  onPick: (p: Position) => void;
}) {
  const insets = useSafeAreaInsets();
  // null = the book list (3.6); a book = its chapter grid (3.7).
  const [book, setBook] = useState<Book | null>(null);

  return (
    <View className="flex-1 bg-bg-app">
      <ScrollView
        contentContainerClassName="gap-md px-[22px]"
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
      >
        {book ? (
          <ChapterGrid book={book} current={current} onBack={() => setBook(null)} onPick={onPick} />
        ) : (
          <BookList current={current} onClose={onClose} onChoose={setBook} />
        )}
      </ScrollView>
    </View>
  );
}

function TopBar({ title, left }: { title: string; left: React.ReactNode }) {
  return (
    <View className="-my-2 h-11 flex-row items-center justify-between">
      {left}
      <Text accessibilityRole="header" className="font-sans-semibold text-[13px] text-text-secondary">
        {title}
      </Text>
      {/* Same width as the button on the left, so the title stays centred. */}
      <View className="size-6" />
    </View>
  );
}

// Figma 3.6 · Chapter picker · books
function BookList({
  current,
  onClose,
  onChoose,
}: {
  current: Position;
  onClose: () => void;
  onChoose: (b: Book) => void;
}) {
  const ink = useThemeColor("text-primary");
  const secondary = useThemeColor("text-secondary");
  const currentTestament = getSection(getBook(current.book)?.section ?? "law")?.testament ?? "old";
  const [testament, setTestament] = useState<Testament>(currentTestament);
  const [query, setQuery] = useState("");

  // While searching, look in both testaments.
  const books = query.trim() ? searchBooks(query) : booksInTestament(testament);

  return (
    <>
      <TopBar
        title="Choose a book"
        left={
          <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
            <CloseCircleIcon size={26} color={ink} />
          </Pressable>
        }
      />

      <View className="flex-row items-center gap-sm rounded-full border-[1.5px] border-border-default bg-bg-card px-4 py-[11px]">
        <MagnifierIcon size={20} color={secondary} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search books"
          placeholderTextColor={secondary}
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search books"
          className="flex-1 p-0 font-sans text-body-m text-text-primary"
        />
      </View>

      {query.trim() ? null : (
        <Segmented
          options={[
            { id: "old", label: TESTAMENT_NAMES.old },
            { id: "new", label: TESTAMENT_NAMES.new },
          ]}
          value={testament}
          onChange={setTestament}
        />
      )}

      <View className="rounded-md bg-bg-card px-md py-0.5">
        {books.length === 0 ? (
          <Text className="py-md font-sans text-body-m text-text-secondary">No book called “{query.trim()}”.</Text>
        ) : (
          books.map((b, i) => (
            <BookRow
              key={b.id}
              book={b}
              reading={b.id === current.book}
              last={i === books.length - 1}
              onPress={() => onChoose(b)}
            />
          ))
        )}
      </View>
    </>
  );
}

function BookRow({ book, reading, last, onPress }: { book: Book; reading: boolean; last: boolean; onPress: () => void }) {
  const done = useBible((s) => s.read[book.id]?.length ?? 0);
  const secondary = useThemeColor("text-secondary");
  const green = useThemeColor("brand-green");
  const finished = done >= book.chapters;

  const detail = finished
    ? `${book.chapters} chapters · finished`
    : done > 0
      ? `${done} of ${book.chapters} read`
      : `${book.chapters} chapters`;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${book.name}, ${detail}`}
      className={`flex-row items-center gap-sm py-[11px] active:opacity-70 ${last ? "" : "border-b border-border-default"}`}
    >
      <View className="flex-1 gap-px">
        <Text className="font-sans-semibold text-[15px] leading-[20px] text-text-primary">{book.name}</Text>
        <Text className={`font-sans text-caption ${finished ? "text-brand-green" : "text-text-secondary"}`}>{detail}</Text>
      </View>
      {reading ? (
        <View className="rounded-full bg-chip-green-bg px-2 py-[3px]">
          <Text className="font-sans-semibold text-caption text-chip-green-text">Reading</Text>
        </View>
      ) : null}
      {finished ? <CheckCircleIcon size={20} color={green} /> : null}
      <AltArrowRightIcon size={18} color={secondary} />
    </Pressable>
  );
}

// Figma 3.7 · Chapter picker · chapters
function ChapterGrid({
  book,
  current,
  onBack,
  onPick,
}: {
  book: Book;
  current: Position;
  onBack: () => void;
  onPick: (p: Position) => void;
}) {
  const ink = useThemeColor("text-primary");
  const read = useBible((s) => s.read[book.id]) ?? [];
  const testament = getSection(book.section)?.testament ?? "old";
  const onCurrentBook = current.book === book.id;

  const chapters = Array.from({ length: book.chapters }, (_, i) => i + 1);
  // Split into rows of 6, so every cell can be flex-1 and the grid fills the width.
  const rows: number[][] = [];
  for (let i = 0; i < chapters.length; i += COLUMNS) rows.push(chapters.slice(i, i + COLUMNS));

  const summary = [
    `${book.chapters} ${book.chapters === 1 ? "chapter" : "chapters"}`,
    `${read.length} read`,
    onCurrentBook ? `you are on chapter ${current.chapter}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <TopBar
        title={TESTAMENT_NAMES[testament]}
        left={
          <Pressable onPress={onBack} hitSlop={12} accessibilityRole="button" accessibilityLabel="Back to books">
            <AltArrowLeftIcon size={24} color={ink} />
          </Pressable>
        }
      />

      <View className="gap-0.5">
        <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
          {book.name}
        </Text>
        <Text className="font-sans text-body-m text-text-secondary">{summary}</Text>
      </View>

      <View className="gap-2">
        {rows.map((row) => (
          <View key={row[0]} className="flex-row gap-2">
            {row.map((chapter) => (
              <ChapterCell
                key={chapter}
                chapter={chapter}
                isRead={read.includes(chapter)}
                isCurrent={onCurrentBook && current.chapter === chapter}
                onPress={() => onPick({ book: book.id, chapter })}
              />
            ))}
            {/* Empty cells keep the last row's chapters the same width as the rest. */}
            {Array.from({ length: COLUMNS - row.length }, (_, i) => (
              <View key={`empty-${i}`} className="flex-1" />
            ))}
          </View>
        ))}
      </View>

      <View className="flex-row items-center gap-md">
        <Legend swatch="bg-chip-green-bg" label="Read" />
        <Legend swatch="bg-brand-green-fill" label="Current" />
        <Legend swatch="bg-bg-card" label="Not yet" />
      </View>
    </>
  );
}

function ChapterCell({
  chapter,
  isRead,
  isCurrent,
  onPress,
}: {
  chapter: number;
  isRead: boolean;
  isCurrent: boolean;
  onPress: () => void;
}) {
  const greenText = useThemeColor("chip-green-text");
  // "Current" wins over "read" when you reopen a chapter you have already read.
  const box = isCurrent ? "bg-brand-green-fill" : isRead ? "bg-chip-green-bg" : "border border-border-default bg-bg-card";
  const text = isCurrent ? "text-text-on-dark" : isRead ? "text-chip-green-text" : "text-text-primary";

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Chapter ${chapter}${isRead ? ", read" : ""}${isCurrent ? ", current" : ""}`}
      className={`h-[46px] flex-1 flex-row items-center justify-center gap-[3px] rounded-sm active:opacity-70 ${box}`}
    >
      {isRead && !isCurrent ? <CheckCircleIcon size={14} color={greenText} /> : null}
      <Text className={`font-sans-semibold text-label-m ${text}`}>{chapter}</Text>
    </Pressable>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <View className="flex-row items-center gap-xs">
      <View className={`size-3 rounded-[4px] border border-border-default ${swatch}`} />
      <Text className="font-sans text-caption text-text-secondary">{label}</Text>
    </View>
  );
}
