import { AddCircleIcon } from "@solar-icons/react-native/linear/add-circle";
import { useState } from "react";
import { Pressable, Text, TextInput } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";
import { usePrayer } from "@/stores/prayer";
import { TEXT_LIMITS } from "@/lib/limits";

// button that turns into a new prayer point field
export function AddPrayerPoint() {
  const addPoint = usePrayer((s) => s.addPoint);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const ink = useThemeColor("text-primary");
  const placeholder = useThemeColor("text-secondary");

  // saves the new prayer point
  const save = () => {
    if (text.trim()) addPoint(text);
    setText("");
    setEditing(false);
  };

  if (editing) {
    return (
      <TextInput
        autoFocus
        value={text}
        onChangeText={setText}
        maxLength={TEXT_LIMITS.prayerPoint}
        onSubmitEditing={save}
        onBlur={save}
        returnKeyType="done"
        placeholder="e.g. Healing for my mum"
        placeholderTextColor={placeholder}
        className="h-[42px] rounded-[16px] border border-dashed border-shadow-bubble px-3 font-sans text-[15px] text-text-primary"
      />
    );
  }

  return (
    <Pressable
      onPress={() => setEditing(true)}
      accessibilityRole="button"
      className="h-[42px] flex-row items-center justify-center gap-2 rounded-[16px] border border-dashed border-shadow-bubble active:opacity-70"
    >
      <AddCircleIcon size={20} color={ink} />
      <Text className="font-sans-semibold text-[14px] text-text-primary">Add a prayer point</Text>
    </Pressable>
  );
}
