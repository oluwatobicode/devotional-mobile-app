import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * Content of a bottom sheet route (presentation "formSheet" in src/app/circles/_layout.tsx).
 * The native sheet draws the grabber and rounded corners; this adds the padding.
 */
export function SheetView({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      className="bg-bg-card"
      contentContainerClassName="gap-sm px-[22px] pt-xl"
      contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 24) + 10 }}
      keyboardShouldPersistTaps="handled"
      bounces={false}
    >
      {children}
    </ScrollView>
  );
}
