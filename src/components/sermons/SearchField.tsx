import { CloseCircleIcon } from "@solar-icons/react-native/bold/close-circle";
import { MagnifierIcon } from "@solar-icons/react-native/linear/magnifier";
import { Pressable, TextInput, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

/** Rounded search box (Figma 4.1): magnifier, text, and a clear button once you type. */
export function SearchField({ value, onChangeText }: { value: string; onChangeText: (text: string) => void }) {
  const secondary = useThemeColor("text-secondary");
  const ink = useThemeColor("text-primary");

  return (
    <View className="h-[46px] flex-row items-center gap-3 rounded-full bg-bg-card px-4">
      <MagnifierIcon size={20} color={ink} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder="Search sermons or speakers"
        placeholderTextColor={secondary}
        returnKeyType="search"
        autoCorrect={false}
        accessibilityLabel="Search sermons"
        className="flex-1 font-sans text-[15px] text-text-primary"
      />
      {value ? (
        <Pressable onPress={() => onChangeText("")} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search">
          <CloseCircleIcon size={18} color={secondary} />
        </Pressable>
      ) : null}
    </View>
  );
}
