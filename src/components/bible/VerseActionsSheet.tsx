import { BookmarkIcon as BookmarkFilledIcon } from "@solar-icons/react-native/bold/bookmark";
import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { BookmarkIcon } from "@solar-icons/react-native/linear/bookmark";
import { CloseCircleIcon } from "@solar-icons/react-native/linear/close-circle";
import { GalleryIcon } from "@solar-icons/react-native/linear/gallery";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import { ShareIcon } from "@solar-icons/react-native/linear/share";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useState } from "react";
import { Modal, Pressable, Share, Text, View } from "react-native";
import Animated, { SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useThemeColor } from "@/hooks/useThemeColor";
import { getVerse, HIGHLIGHT_COLORS, sameVerse, type VerseRef, verseName } from "@/lib/bible";
import { useBible } from "@/stores/bible";
import { usePrayer } from "@/stores/prayer";
import { HIGHLIGHT_STYLE } from "./highlight-styles";

type IconType = React.ComponentType<{ size?: number; color?: string }>;

/**
 * Figma 3.8 · Verse actions sheet. Slides up from the bottom when a verse is tapped.
 * Pass `verse={null}` to hide it.
 */
export function VerseActionsSheet({ verse, onClose }: { verse: VerseRef | null; onClose: () => void }) {
  return (
    <Modal visible={verse !== null} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      {/* `key` gives each verse a fresh sheet, so "Added to My prayers" does not carry over. */}
      {verse ? <Sheet key={`${verse.book}-${verse.chapter}-${verse.verse}`} verse={verse} onClose={onClose} /> : null}
    </Modal>
  );
}

function Sheet({ verse, onClose }: { verse: VerseRef; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const ink = useThemeColor("text-primary");
  const orangeText = useThemeColor("chip-orange-text");

  const highlight = useBible((s) => s.highlights.find((h) => sameVerse(h, verse)));
  const bookmarked = useBible((s) => s.bookmarks.some((b) => sameVerse(b, verse)));
  const setHighlight = useBible((s) => s.setHighlight);
  const toggleBookmark = useBible((s) => s.toggleBookmark);
  const [prayed, setPrayed] = useState(false);

  const name = verseName(verse);
  const text = getVerse(verse) ?? "";

  const pickColour = (color: (typeof HIGHLIGHT_COLORS)[number]) => {
    Haptics.selectionAsync();
    // Tapping the chosen colour again removes the highlight.
    setHighlight(verse, highlight?.color === color ? null : color);
  };

  // There is no clipboard package in the app, so "Share" opens the phone's share sheet,
  // which also has a "Copy" option.
  const shareText = () => {
    Share.share({ message: `"${text}"\n${name} (KJV)` });
  };

  const shareImage = () => {
    onClose();
    // Wait for this sheet to finish closing: iOS cannot open a new modal screen
    // while another one is still animating away.
    setTimeout(
      () =>
        router.push({
          pathname: "/bible/share",
          params: { book: verse.book, chapter: verse.chapter, verse: verse.verse },
        }),
      350,
    );
  };

  // Adds a new prayer point that carries this verse (it shows in My prayers).
  const prayThis = () => {
    if (prayed) return;
    usePrayer.setState((s) => ({
      points: [
        ...s.points,
        { id: String(Date.now()), text: `Pray through ${name}`, verses: [{ ref: name, suggested: false }] },
      ],
    }));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setPrayed(true);
  };

  const onBookmark = () => {
    Haptics.selectionAsync();
    toggleBookmark(verse);
  };

  return (
    <View className="flex-1 justify-end">
      {/* Tapping the dark area above the sheet closes it. */}
      <Pressable
        onPress={onClose}
        accessibilityLabel="Close"
        className="absolute inset-0 bg-alpha-scrim"
      />

      <Animated.View
        entering={SlideInDown.duration(260)}
        className="items-center gap-3 rounded-t-[28px] bg-bg-card px-[22px] pt-sm"
        style={{ paddingBottom: Math.max(insets.bottom, 30) }}
      >
        <View className="h-[5px] w-10 rounded-[3px] bg-border-default" />

        <View className="w-full flex-row items-center justify-between">
          <Text accessibilityRole="header" className="font-sans-bold text-heading-s text-text-primary">
            {name}
          </Text>
          <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
            <CloseCircleIcon size={24} color={ink} />
          </Pressable>
        </View>

        <Text className="w-full font-scripture text-[14px] leading-[24px] text-text-secondary">
          &quot;{text}&quot;
        </Text>

        {/* Highlight colours */}
        <View className="w-full flex-row items-center gap-3">
          <Text className="font-sans-semibold text-label-m text-text-primary">Highlight</Text>
          {HIGHLIGHT_COLORS.map((color) => {
            const selected = highlight?.color === color;
            return (
              <Pressable
                key={color}
                onPress={() => pickColour(color)}
                accessibilityRole="button"
                accessibilityLabel={`${HIGHLIGHT_STYLE[color].label} highlight`}
                accessibilityState={{ selected }}
                className={`size-9 items-center justify-center rounded-full active:opacity-70 ${HIGHLIGHT_STYLE[color].bg} ${
                  selected ? "border-2 border-text-primary" : "border border-border-default"
                }`}
              >
                {selected ? <CheckCircleIcon size={16} color={ink} /> : null}
              </Pressable>
            );
          })}
        </View>

        {/* Actions */}
        <View className="w-full flex-row gap-2">
          <Action icon={ShareIcon} label="Share" onPress={shareText} />
          <Action icon={GalleryIcon} label="Share image" onPress={shareImage} />
          <Action icon={HandHeartIcon} label={prayed ? "Added" : "Pray this"} onPress={prayThis} />
          <Action
            icon={bookmarked ? BookmarkFilledIcon : BookmarkIcon}
            label={bookmarked ? "Saved" : "Bookmark"}
            onPress={onBookmark}
            selected={bookmarked}
          />
        </View>

        <View className="w-full flex-row items-center gap-sm rounded-sm bg-chip-orange-bg px-md py-sm">
          <HandHeartIcon size={18} color={orangeText} />
          <Text className="flex-1 font-sans-semibold text-caption text-chip-orange-text">
            {prayed
              ? `Added to My prayers as "Pray through ${name}".`
              : "Pray this adds it to a prayer point in My prayers."}
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}

function Action({
  icon: Icon,
  label,
  onPress,
  selected = false,
}: {
  icon: IconType;
  label: string;
  onPress: () => void;
  selected?: boolean;
}) {
  const ink = useThemeColor("text-primary");
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      className="flex-1 items-center gap-xs rounded-[16px] bg-bg-muted px-1 py-3 active:opacity-70"
    >
      <Icon size={22} color={ink} />
      <Text numberOfLines={1} className="font-sans-semibold text-[11px] leading-[15px] text-text-primary">
        {label}
      </Text>
    </Pressable>
  );
}
