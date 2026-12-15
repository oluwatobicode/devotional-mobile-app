import { CloseCircleIcon } from "@solar-icons/react-native/linear/close-circle";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

// centered title with a close button for modals
export function ModalHeader({ title, onClose }: { title?: string; onClose?: () => void }) {
  const ink = useThemeColor("text-primary");

  return (
    <View className="-my-2 h-11 flex-row items-center justify-center">
      {title ? (
        <Text accessibilityRole="header" className="font-sans-semibold text-[16px] text-text-primary">
          {title}
        </Text>
      ) : null}
      <Pressable
        onPress={onClose ?? (() => router.back())}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="Close"
        className="absolute right-0 active:opacity-60"
      >
        <CloseCircleIcon size={26} color={ink} />
      </Pressable>
    </View>
  );
}
