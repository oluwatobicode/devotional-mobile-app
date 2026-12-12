import { CloseCircleIcon } from "@solar-icons/react-native/linear/close-circle";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { type GestureResponderEvent, Pressable, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { TextLink } from "@/components/TextLink";
import { hours, plural } from "@/components/you/recap";
import { useYearRecap } from "@/components/you/useRecap";
import { useShareImage } from "@/hooks/useShareImage";
import { useThemeColor } from "@/hooks/useThemeColor";
import { getVerse, verseName } from "@/lib/bible";

type Recap = ReturnType<typeof useYearRecap>;

// Each page's background and text colour (Figma 8.14, 8.15, 8.16, 8.17).
const PAGES = [
  { bg: "bg-brand-green-fill", text: "text-on-dark", bar: "light" },
  { bg: "bg-brand-ink", text: "text-on-dark", bar: "light" },
  { bg: "bg-track-bible", text: "text-on-fill", bar: "light" },
  { bg: "bg-bg-app", text: "text-primary", bar: "auto" },
] as const;

// Full class names so Tailwind can find them.
const TEXT = { "text-on-dark": "text-text-on-dark", "text-on-fill": "text-text-on-fill", "text-primary": "text-text-primary" };
const SEGMENT = { "text-on-dark": "bg-text-on-dark", "text-on-fill": "bg-text-on-fill", "text-primary": "bg-text-primary" };

// Figma 8.14–8.17 · Year in review. Story-style pages: tap the right of the screen for the
// next page, the left third to go back.
export default function YearInReviewScreen() {
  const recap = useYearRecap();
  const [page, setPage] = useState(0);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const style = PAGES[page];
  const tint = useThemeColor(style.text);
  const text = TEXT[style.text];

  const last = PAGES.length - 1;
  const onTap = (e: GestureResponderEvent) => {
    if (e.nativeEvent.locationX < width / 3) setPage((p) => Math.max(0, p - 1));
    else setPage((p) => Math.min(last, p + 1));
  };

  return (
    <View className={`flex-1 ${style.bg}`} style={{ paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 24) }}>
      <StatusBar style={style.bar} />

      {/* Story progress: one segment per page. Each one is also a button, for screen readers. */}
      <View className="flex-row gap-1 px-[22px]">
        {PAGES.map((_, i) => (
          <Pressable
            key={i}
            onPress={() => setPage(i)}
            hitSlop={{ top: 12, bottom: 12 }}
            accessibilityRole="button"
            accessibilityLabel={`Page ${i + 1} of ${PAGES.length}`}
            accessibilityState={{ selected: i === page }}
            className={`h-1 flex-1 rounded-[2px] ${SEGMENT[style.text]} ${i <= page ? "" : "opacity-30"}`}
          />
        ))}
      </View>
      <View className="h-[42px] items-end justify-end px-[22px]">
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close" className="active:opacity-60">
          <CloseCircleIcon size={26} color={tint} />
        </Pressable>
      </View>

      {page === last ? (
        <SharePage recap={recap} />
      ) : (
        // accessible={false} keeps the words readable by screen readers inside the tap area.
        <Pressable onPress={onTap} accessible={false} className="flex-1 px-[22px]">
          {page === 0 ? <IntroPage recap={recap} text={text} /> : null}
          {page === 1 ? <NumbersPage recap={recap} text={text} /> : null}
          {page === 2 ? <BooksPage recap={recap} text={text} /> : null}
        </Pressable>
      )}
    </View>
  );
}

type PageProps = { recap: Recap; text: string };

/** 8.14 · "2026 with God" */
function IntroPage({ recap, text }: PageProps) {
  const firstName = recap.user?.name.split(" ")[0];
  return (
    <View className="items-center gap-3 pt-[40px]">
      <Text className={`font-sans-semibold text-overline uppercase ${text}`}>
        {firstName ? `${firstName}'s year on Lamba` : "Your year on Lamba"}
      </Text>
      <Text
        accessibilityRole="header"
        className={`text-center font-display text-[52px] uppercase leading-[51px] tracking-[-1.04px] ${text}`}
      >
        {`${recap.year} with God`}
      </Text>
      <Text className={`text-center font-sans text-body-l ${text}`}>
        {recap.activeDays > 0
          ? `${plural(recap.activeDays, "day")} you opened your Bible, prayed or listened. Let us look back.`
          : "Your first steps with God this year. Let us look back."}
      </Text>
      <Lamb pose="party" height={260} decorative />
      <Text className={`font-sans-semibold text-label-m ${text}`}>Tap to continue</Text>
    </View>
  );
}

/** 8.15 · Your numbers */
function NumbersPage({ recap, text }: PageProps) {
  // No sermon notes yet? Count sermons watched instead.
  const sermons =
    recap.sermonNotes > 0
      ? { value: String(recap.sermonNotes), label: recap.sermonNotes === 1 ? "sermon with notes" : "sermons with notes" }
      : { value: String(recap.sermonsWatched), label: recap.sermonsWatched === 1 ? "sermon watched" : "sermons watched" };
  const rows = [
    { value: String(recap.chapters), label: recap.chapters === 1 ? "chapter read" : "chapters read" },
    { value: hours(recap.prayerMinutes), label: "in prayer" },
    sermons,
    { value: plural(recap.longestStreak, "day"), label: "longest streak" },
    { value: String(recap.answered), label: recap.answered === 1 ? "answered prayer" : "answered prayers" },
  ];

  return (
    <View className="gap-3 pt-[20px]">
      <Text accessibilityRole="header" className={`font-display text-display-l ${text}`}>
        Your numbers
      </Text>
      {rows.map((row) => (
        <View
          key={row.label}
          accessible
          accessibilityLabel={`${row.value} ${row.label}`}
          className="flex-row items-baseline gap-3 border-b border-alpha-white-30 py-sm"
        >
          <Text className={`font-display text-[40px] leading-[44px] ${text}`}>{row.value}</Text>
          <Text className={`flex-1 font-sans text-body-l ${text}`}>{row.label}</Text>
        </View>
      ))}
    </View>
  );
}

/** 8.16 · Your top books, and a verse you highlighted */
function BooksPage({ recap, text }: PageProps) {
  const verse = recap.highlight ? getVerse(recap.highlight) : undefined;
  const when = recap.highlight
    ? new Date(recap.highlight.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
    : "";

  return (
    <View className="gap-md pt-[20px]">
      <Text accessibilityRole="header" className={`font-display text-display-l ${text}`}>
        Your top books
      </Text>

      {recap.topBooks.length === 0 ? (
        <Text className={`font-sans text-body-l ${text}`}>
          Mark a chapter as read and your favourite books will show up here.
        </Text>
      ) : (
        recap.topBooks.map(({ book, chapters, complete }, i) => (
          <View key={book.id} className="flex-row items-center gap-md">
            <Text className={`font-display text-[36px] leading-[40px] ${text}`}>{i + 1}</Text>
            <View className="flex-1">
              <Text className={`font-display-bold text-heading-m ${text}`}>{book.name}</Text>
              <Text className={`font-sans text-body-m ${text}`}>
                {`${plural(chapters, "chapter")}${complete ? " · all of it" : ""}`}
              </Text>
            </View>
          </View>
        ))
      )}

      {recap.highlight && verse ? (
        <>
          <Text className={`font-sans-semibold text-overline uppercase ${text}`}>Your latest highlight</Text>
          <View className="gap-xs rounded-md bg-alpha-black-20 px-4 py-md">
            <Text className={`font-scripture text-scripture ${text}`}>{`"${verse}"`}</Text>
            <Text className={`font-sans-semibold text-[13px] leading-[17px] ${text}`}>
              {`${verseName(recap.highlight)} · highlighted ${when}`}
            </Text>
          </View>
        </>
      ) : null}
    </View>
  );
}

/** 8.17 · Share your year */
function SharePage({ recap }: { recap: Recap }) {
  // Share a sharp 9:16 picture of the small card on screen.
  const { ref, sharing, share } = useShareImage({ dialogTitle: "Share my year", size: { width: 1080, height: 1920 } });
  const firstName = recap.user?.name.split(" ")[0];
  const footer = [firstName, "lamba.app"].filter(Boolean).join(" · ");
  const lines = [
    plural(recap.chapters, "chapter"),
    `${hours(recap.prayerMinutes)} prayer`,
    `${recap.longestStreak}-day streak`,
    recap.answered === 1 ? "1 answered prayer" : `${recap.answered} answered prayers`,
  ];

  return (
    <View className="flex-1 px-xl">
      <View className="flex-1 items-center gap-md">
        <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
          Share your year
        </Text>
        {/* collapsable={false} stops Android from optimising this View away before the snapshot. */}
        <View
          ref={ref}
          collapsable={false}
          className="h-[426px] w-[240px] items-center justify-center gap-2 overflow-hidden rounded-lg bg-brand-green-fill px-lg py-5"
        >
          <Text className="font-display-bold text-heading-m text-text-on-dark">{`${recap.year} with God`}</Text>
          <Lamb pose="too-cool" height={140} decorative />
          {lines.map((line) => (
            <Text key={line} className="font-sans-semibold text-label-m text-text-on-dark">
              {line}
            </Text>
          ))}
          <Text className="font-sans text-caption text-text-on-dark">{footer}</Text>
        </View>
      </View>

      <View className="gap-lg">
        <Button label="Share" onPress={share} loading={sharing} />
        {/* No photo-library module in the app yet: the share sheet has "Save Image". */}
        <Text className="text-center">
          <TextLink size={14} onPress={share}>
            Save image
          </TextLink>
        </Text>
      </View>
    </View>
  );
}
