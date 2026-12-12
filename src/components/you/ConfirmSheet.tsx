import { Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { DangerButton } from "./DangerButton";

type ConfirmSheetProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
};

/** Bottom sheet over a dark scrim that asks "are you sure?" (Figma 8.11). */
export function ConfirmSheet({ visible, title, message, confirmLabel, onConfirm, onCancel, loading }: ConfirmSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View className="flex-1 justify-end">
        {/* Tapping the dark area closes the sheet, like Cancel. */}
        <Pressable
          onPress={onCancel}
          accessibilityLabel="Close"
          className="absolute inset-0 bg-alpha-scrim"
        />
        <View
          accessibilityViewIsModal
          className="items-center gap-sm rounded-t-[28px] bg-bg-card px-[22px] pt-sm"
          style={{ paddingBottom: Math.max(insets.bottom, 24) + 10 }}
        >
          <View className="h-[5px] w-10 rounded-[3px] bg-border-default" />
          <Text accessibilityRole="header" className="w-full font-display-bold text-heading-m text-text-primary">
            {title}
          </Text>
          <Text className="w-full font-sans text-body-m text-text-secondary">{message}</Text>
          <DangerButton label={confirmLabel} onPress={onConfirm} loading={loading} />
          <Button label="Cancel" variant="secondary" onPress={onCancel} disabled={loading} />
        </View>
      </View>
    </Modal>
  );
}
