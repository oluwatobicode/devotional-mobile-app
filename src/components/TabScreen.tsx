import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SyncToast } from "@/components/states/Sync";

export const TAB_BAR_HEIGHT = 56;

/** Gap between the floating tab bar and the bottom of the screen (28px on Face ID iPhones). */
export function useTabBarBottom() {
  const insets = useSafeAreaInsets();
  return insets.bottom > 0 ? insets.bottom - 6 : 16;
}

/**
 * Page wrapper for the 4 tab screens. Like ScreenView, but with extra space at the bottom
 * so the last card can scroll out from under the floating tab bar.
 */
export function TabScreen({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const barBottom = useTabBarBottom();

  return (
    <View className="flex-1 bg-bg-app">
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View
          className="gap-md px-[22px]"
          style={{ paddingTop: insets.top + 8, paddingBottom: barBottom + TAB_BAR_HEIGHT + 24 }}
        >
          {children}
        </View>
      </ScrollView>
      {/* "Synced 3 offline activities" toast, above the tab bar (Figma 11.15). */}
      <SyncToast bottom={barBottom + TAB_BAR_HEIGHT + 14} />
    </View>
  );
}
