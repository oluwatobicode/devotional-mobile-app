import { ScrollView, View } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// page wrapper with safe area and scrolling
export function ScreenView({
  children,
  footer,
}: {
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      behavior="padding"
      className="flex-1"
    >
      <View
        className="bg-bg-app flex-1"
        style={{ paddingTop: insets.top + 14 }}
      >
        <ScrollView
          className="flex-1"
          contentContainerClassName="px-xl gap-md pb-xl"
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
        <View
          className="px-xl gap-lg"
          style={{ paddingBottom: Math.max(insets.bottom, 24) }}
        >
          {footer}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
