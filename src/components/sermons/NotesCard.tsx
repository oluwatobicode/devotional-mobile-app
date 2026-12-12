import { PenNewSquareIcon } from "@solar-icons/react-native/linear/pen-new-square";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { Lamb } from "@/components/Lamb";
import { useThemeColor } from "@/hooks/useThemeColor";
import { notesHref } from "@/lib/sermons";
import { hasNote, useSermons } from "@/stores/sermons";

/** The notes card under a sermon (Figma 2.9): "No notes yet" with the Lamb, or what you wrote. */
export function NotesCard({ sermonId }: { sermonId: string }) {
  const note = useSermons((s) => s.notes[sermonId]);
  const ink = useThemeColor("text-primary");

  const addButton = (label: string) => (
    <Pressable
      onPress={() => router.push(notesHref(sermonId))}
      hitSlop={8}
      accessibilityRole="button"
      className="flex-row items-center gap-1.5 self-start active:opacity-60"
    >
      <PenNewSquareIcon size={18} color={ink} />
      <Text className="font-sans-semibold text-label-m text-text-primary">{label}</Text>
    </Pressable>
  );

  if (!note || !hasNote(note)) {
    return (
      <View className="flex-row items-center gap-3 rounded-[22px] bg-bg-card p-lg">
        <Lamb pose="hello" height={92} decorative />
        <View className="flex-1 gap-1.5">
          <Text className="font-sans-bold text-[16px] text-text-primary">No notes yet</Text>
          <Text className="font-sans text-[13px] leading-[19.5px] text-text-secondary">
            Watch first, then jot down one thing that stood out.
          </Text>
          {addButton("Add notes")}
        </View>
      </View>
    );
  }

  return (
    <View className="gap-md rounded-[22px] bg-bg-card p-lg">
      <Text className="font-sans-bold text-[16px] text-text-primary">My notes</Text>
      {note.stoodOut ? <NoteLine label="What stood out" text={note.stoodOut} /> : null}
      {note.verses.length > 0 ? (
        <View className="flex-row flex-wrap gap-2">
          {note.verses.map((v) => (
            <View key={v} className="rounded-[14px] bg-tint-sermon px-3 py-1">
              <Text className="font-sans text-[13px] text-chip-purple-text">{v}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {note.action ? <NoteLine label="This week I'll" text={note.action} /> : null}
      {addButton("Edit notes")}
    </View>
  );
}

function NoteLine({ label, text }: { label: string; text: string }) {
  return (
    <View className="gap-0.5">
      <Text className="font-sans-semibold text-overline uppercase text-text-secondary">{label}</Text>
      <Text className="font-sans text-body-m text-text-primary">{text}</Text>
    </View>
  );
}
