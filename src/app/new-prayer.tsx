import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { Book2Icon } from "@solar-icons/react-native/linear/book-2";
import { CloseCircleIcon } from "@solar-icons/react-native/linear/close-circle";
import { MagicWandIcon } from "@solar-icons/react-native/linear/magic-wand";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import {
  type ParsedRef,
  parseRef,
  refName,
  refText,
} from "@/components/prayer/helpers";
import { VerseChip } from "@/components/prayer/VerseChip";
import { TextField } from "@/components/TextField";
import { useThemeColor } from "@/hooks/useThemeColor";
import { suggestVerse } from "@/lib/suggest-verse";
import { useCircles } from "@/stores/circles";
import { usePrayer } from "@/stores/prayer";
import { TEXT_LIMITS } from "@/lib/limits";
import { useAskForPrayer } from "@/hooks/circles/useCircleWall";
import { apiMessage } from "@/lib/apiMessage";
import { testimonyTitle } from "@/lib/circles";

const FIND_DELAY = 700;

type Status = "typing" | "finding" | "found" | "none";

// new prayer page
export default function AddPrayerPointScreen() {
  const insets = useSafeAreaInsets();
  const addPoint = usePrayer((s) => s.addPoint);
  const circles = useCircles((s) => s.circles);
  const askForPrayer = useAskForPrayer();
  const ink = useThemeColor("text-primary");
  const secondary = useThemeColor("text-secondary");
  const green = useThemeColor("brand-green");

  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>("typing");
  const [verse, setVerse] = useState<ParsedRef | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [userChose, setUserChose] = useState(false);
  const [picking, setPicking] = useState(false);
  const [refInput, setRefInput] = useState("");
  const [refError, setRefError] = useState("");
  const [shareWith, setShareWith] = useState<string[]>([]);

  // toggle a circle to share with
  const toggleCircle = (circleId: string) => {
    Haptics.selectionAsync();
    setShareWith((ids) =>
      ids.includes(circleId)
        ? ids.filter((i) => i !== circleId)
        : [...ids, circleId],
    );
  };

  const findTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  useEffect(() => () => clearTimeout(findTimer.current), []);

  // update text and look for a verse
  const onChangeText = (value: string) => {
    setText(value);
    if (userChose) return;

    clearTimeout(findTimer.current);
    if (value.trim().length < 3) {
      setStatus("typing");
      setVerse(null);
      return;
    }
    setStatus("finding");
    findTimer.current = setTimeout(() => {
      const ref = suggestVerse(value);
      const parsed = ref ? parseRef(ref) : undefined;
      setVerse(parsed ?? null);
      setAccepted(false);
      setStatus(parsed ? "found" : "none");
    }, FIND_DELAY);
  };

  // accept the suggested verse
  const accept = () => {
    Haptics.selectionAsync();
    setAccepted(true);
    setUserChose(true);
  };

  // remove the verse
  const remove = () => {
    clearTimeout(findTimer.current);
    setVerse(null);
    setAccepted(false);
    setUserChose(true);
    setStatus("none");
  };

  // open the verse picker
  const openPicker = () => {
    setRefInput(verse ? refName(verse) : "");
    setRefError("");
    setPicking(true);
  };

  // use the typed verse
  const applyPickedVerse = () => {
    const parsed = parseRef(refInput);
    if (!parsed) {
      setRefError(
        "We could not find that verse. Try something like Psalm 46:10.",
      );
      return;
    }
    clearTimeout(findTimer.current);
    setVerse(parsed);
    setAccepted(true);
    setUserChose(true);
    setStatus("found");
    setPicking(false);
  };

  const canSave = text.trim().length > 0 && status !== "finding";

  // save the prayer point
  const save = () => {
    if (!canSave) return;
    const pointId = addPoint(
      text,
      verse ? [{ ref: refName(verse), suggested: !accepted }] : [],
    );
    if (shareWith.length > 0) {
      askForPrayer.mutate(
        { circleIds: shareWith, text: testimonyTitle(text.trim(), 200), pointId },
        { onError: (error) => Alert.alert("Couldn't share with your circles", apiMessage(error)) },
      );
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  return (
    <ScrollView
      className="flex-1 bg-bg-card"
      contentContainerClassName="gap-3 px-[22px]"
      contentContainerStyle={{
        paddingTop: Platform.OS === "android" ? insets.top + 8 : 34,
        paddingBottom: Math.max(insets.bottom, 30),
      }}
      keyboardShouldPersistTaps="handled"
    >
      <View className="flex-row items-center justify-between">
        <Text
          accessibilityRole="header"
          className="font-sans-bold text-heading-s text-text-primary"
        >
          New prayer point
        </Text>
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Close"
          className="-mr-2.5 size-11 items-center justify-center active:opacity-60"
        >
          <CloseCircleIcon size={26} color={ink} />
        </Pressable>
      </View>

      <TextField
        label="What are you praying for?"
        value={text}
        onChangeText={onChangeText}
        maxLength={TEXT_LIMITS.prayerPoint}
        placeholder="e.g. Healing for my mum"
        returnKeyType="done"
        onSubmitEditing={save}
      />

      {status !== "typing" || picking ? (
        <>
          <View className="flex-row items-center gap-xs">
            <MagicWandIcon size={16} color={green} />
            <Text className="font-sans-semibold text-[13px] text-text-secondary">
              Matching verse
            </Text>
          </View>

          {picking ? (
            <View className="gap-2 rounded-[16px] bg-bg-muted px-md py-3">
              <TextInput
                autoFocus
                value={refInput}
                maxLength={TEXT_LIMITS.verse}
                onChangeText={(v) => {
                  setRefInput(v);
                  setRefError("");
                }}
                onSubmitEditing={applyPickedVerse}
                returnKeyType="done"
                autoCapitalize="words"
                placeholder="e.g. Psalm 46:10"
                placeholderTextColor={secondary}
                accessibilityLabel="Verse reference"
                className="h-11 rounded-sm bg-bg-card px-3 font-sans text-[15px] text-text-primary"
              />
              {refError ? (
                <Text className="font-sans text-caption text-accent-rose">
                  {refError}
                </Text>
              ) : null}
              <View className="flex-row items-center gap-2">
                <SmallButton
                  label="Use verse"
                  tone="green"
                  onPress={applyPickedVerse}
                />
                <SmallButton
                  label="Cancel"
                  tone="outline"
                  onPress={() => setPicking(false)}
                />
              </View>
            </View>
          ) : status === "finding" ? (
            <FindingSkeleton />
          ) : status === "found" && verse ? (
            <View className="gap-2 rounded-[16px] bg-chip-blue-bg px-md py-3">
              <VerseChip
                reference={refName(verse)}
                tone="white"
                linked={false}
              />
              <Text className="font-scripture text-[14px] leading-[24px] text-text-primary">
                &ldquo;{refText(verse)}&rdquo;
              </Text>
              <View className="flex-row items-center gap-2">
                {accepted ? (
                  <Text className="font-sans-semibold text-[13px] text-brand-green">
                    Added ✓
                  </Text>
                ) : (
                  <SmallButton label="Accept" tone="green" onPress={accept} />
                )}
                <SmallButton
                  label="Change"
                  tone="outline"
                  onPress={openPicker}
                />
                <Pressable
                  onPress={remove}
                  hitSlop={8}
                  accessibilityRole="button"
                  className="active:opacity-60"
                >
                  <Text className="font-sans-semibold text-[13px] text-text-primary underline">
                    Remove
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View className="gap-2 rounded-[16px] bg-bg-muted px-md py-3">
              <Text className="font-sans text-body-m text-text-secondary">
                {userChose
                  ? "No verse for this one. Add a verse you love, or keep it simple without one."
                  : "No close match found. Add a verse you love, or keep it simple without one."}
              </Text>
              <Pressable
                onPress={openPicker}
                accessibilityRole="button"
                className="flex-row items-center gap-1 self-start rounded-full border-[1.5px] border-border-default bg-bg-card px-4 py-[7px] active:opacity-70"
              >
                <Book2Icon size={14} color={ink} />
                <Text className="font-sans-semibold text-[13px] text-text-primary">
                  Add a verse
                </Text>
              </Pressable>
            </View>
          )}
        </>
      ) : null}

      {circles.length > 0 ? (
        <View className="gap-2">
          <Text className="font-sans-semibold text-[13px] text-text-secondary">
            Share with a circle (optional)
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {circles.map((c) => (
              <CircleChip
                key={c.id}
                label={c.name}
                selected={shareWith.includes(c.id)}
                onPress={() => toggleCircle(c.id)}
              />
            ))}
          </View>
          {shareWith.length > 0 ? (
            <Text className="font-sans text-caption text-text-secondary">
              They will see it on the board and can pray with you.
            </Text>
          ) : null}
        </View>
      ) : null}

      <View className="mt-1">
        <Button
          label="Save prayer point"
          variant="prayer"
          onPress={save}
          disabled={!canSave}
        />
      </View>
    </ScrollView>
  );
}

// verse loading skeleton
function FindingSkeleton() {
  const secondary = useThemeColor("text-secondary");
  return (
    <View
      className="gap-2 rounded-[16px] bg-bg-muted px-md py-3"
      accessibilityLabel="Finding a verse"
      accessibilityLiveRegion="polite"
    >
      <View className="flex-row items-center gap-xs self-start rounded-full bg-border-default px-3 py-[5px]">
        <MagicWandIcon size={14} color={secondary} />
        <Text className="font-sans-semibold text-caption text-text-secondary">
          Finding a verse…
        </Text>
      </View>
      <View className="h-2.5 w-[85%] rounded-[5px] bg-border-default" />
      <View className="h-2.5 w-[65%] rounded-[5px] bg-border-default" />
    </View>
  );
}

// circle share chip
function CircleChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const green = useThemeColor("brand-green");
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      className={`flex-row items-center gap-1 rounded-full px-4 py-[7px] active:opacity-70 ${
        selected
          ? "border-[1.5px] border-brand-green bg-chip-green-bg"
          : "border-[1.5px] border-border-default bg-bg-card"
      }`}
    >
      {selected ? <CheckCircleIcon size={14} color={green} /> : null}
      <Text
        className={`font-sans-semibold text-[13px] ${selected ? "text-chip-green-text" : "text-text-primary"}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

// small button
function SmallButton({
  label,
  tone,
  onPress,
}: {
  label: string;
  tone: "green" | "outline";
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className={`rounded-full px-4 py-[7px] active:opacity-70 ${
        tone === "green"
          ? "bg-brand-green-fill"
          : "border-[1.5px] border-border-default bg-bg-card"
      }`}
    >
      <Text
        className={`font-sans-semibold text-[13px] ${
          tone === "green" ? "text-text-on-dark" : "text-text-primary"
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
