import { AddCircleIcon } from "@solar-icons/react-native/linear/add-circle";
import { CheckCircleIcon } from "@solar-icons/react-native/linear/check-circle";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { useCompleteTask } from "@/hooks/useCompleteTask";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useSermonList } from "@/hooks/sermons/useSermonList";
import { getSermon } from "@/lib/sermons";
import { useSermons } from "@/stores/sermons";
import { TEXT_LIMITS } from "@/lib/limits";

const INPUT = "rounded-[16px] border border-border-default bg-bg-card px-[14px] py-3 font-sans text-[15px] text-text-primary";

// sermon notes page
export default function SermonNotesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { sermons } = useSermonList();
  const sermon = getSermon(sermons, id);
  const insets = useSafeAreaInsets();
  const saveNote = useSermons((s) => s.saveNote);
  const markWatched = useSermons((s) => s.markWatched);
  const completeTask = useCompleteTask();
  const secondary = useThemeColor("text-secondary");
  const ink = useThemeColor("text-primary");

  const [saved] = useState(() => useSermons.getState().notes[id]);
  const [stoodOut, setStoodOut] = useState(saved?.stoodOut ?? "");
  const [verses, setVerses] = useState<string[]>(saved?.verses ?? []);
  const [action, setAction] = useState(saved?.action ?? "");
  const [verseDraft, setVerseDraft] = useState<string | null>(null);

  // add the typed verse
  const addVerse = () => {
    const ref = verseDraft?.trim();
    if (ref && !verses.includes(ref) && verses.length < TEXT_LIMITS.sermonVerses) setVerses([...verses, ref]);
    setVerseDraft(null);
  };

  // save the note
  const save = () => saveNote(id, { stoodOut: stoodOut.trim(), verses, action: action.trim() });

  // save and close
  const later = () => {
    save();
    router.back();
  };

  // save and mark the sermon done
  const saveAndDone = () => {
    save();
    markWatched(id);
    const fullDay = completeTask("sermons");
    router.back();
    if (fullDay) router.push("/full-day");
  };

  return (
    <ScrollView
      className="flex-1 bg-bg-card"
      contentContainerClassName="gap-3 px-5 pt-6"
      contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 24) }}
      keyboardShouldPersistTaps="handled"
    >
      <View className="flex-row items-center gap-sm">
        <Lamb pose="happy" height={70} decorative />
        <View className="flex-1">
          <Text accessibilityRole="header" className="font-display text-heading-m text-text-primary">
            Welcome back!
          </Text>
          <Text numberOfLines={2} className="font-sans text-[13px] text-text-secondary">
            Notes for {sermon?.title ?? "this sermon"}
          </Text>
        </View>
      </View>

      <Text className="mt-1 font-sans-semibold text-[13px] text-text-primary">One thing that stood out</Text>
      <TextInput
        value={stoodOut}
        onChangeText={setStoodOut}
        maxLength={TEXT_LIMITS.sermonNote}
        placeholder="What spoke to you most?"
        placeholderTextColor={secondary}
        multiline
        textAlignVertical="top"
        className={`${INPUT} min-h-[83px]`}
      />

      <Text className="font-sans-semibold text-[13px] text-text-primary">Scriptures mentioned</Text>
      <View className="flex-row flex-wrap items-center gap-2">
        {verses.map((v) => (
          <Pressable
            key={v}
            onPress={() => setVerses(verses.filter((x) => x !== v))}
            accessibilityRole="button"
            accessibilityLabel={`${v}. Tap to remove`}
            className="h-7 justify-center rounded-[14px] bg-tint-sermon px-3 active:opacity-70"
          >
            <Text className="font-sans text-[13px] text-chip-purple-text">{v}</Text>
          </Pressable>
        ))}
        {verseDraft === null ? (
          <Pressable
            onPress={() => setVerseDraft("")}
            accessibilityRole="button"
            className="h-7 flex-row items-center gap-1 rounded-[14px] border border-dashed border-shadow-bubble px-3 active:opacity-70"
          >
            <AddCircleIcon size={16} color={ink} />
            <Text className="font-sans-semibold text-[13px] text-text-primary">Add verse</Text>
          </Pressable>
        ) : (
          <TextInput
            value={verseDraft}
            onChangeText={setVerseDraft}
            maxLength={TEXT_LIMITS.verse}
            onSubmitEditing={addVerse}
            onBlur={addVerse}
            autoFocus
            placeholder="e.g. Hebrews 11:1"
            placeholderTextColor={secondary}
            returnKeyType="done"
            className="h-7 min-w-[130px] rounded-[14px] border border-dashed border-shadow-bubble px-3 py-0 font-sans text-[13px] text-text-primary"
          />
        )}
      </View>

      <Text className="font-sans-semibold text-[13px] text-text-primary">{"One thing I'll do this week"}</Text>
      <TextInput
        value={action}
        onChangeText={setAction}
        maxLength={TEXT_LIMITS.sermonNote}
        placeholder="e.g. Call my sister and pray with her"
        placeholderTextColor={secondary}
        className={INPUT}
      />

      <View className="mt-2 flex-row gap-sm">
        <View className="w-[125px]">
          <Button label="Later" variant="secondary" onPress={later} />
        </View>
        <View className="flex-1">
          <Button label="Save & mark done" icon={CheckCircleIcon} onPress={saveAndDone} />
        </View>
      </View>
    </ScrollView>
  );
}
