import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SyncToast } from "@/components/states/Sync";

export const TAB_BAR_HEIGHT = 56;

// gap between the tab bar and screen bottom
export function useTabBarBottom() {
  const insets = useSafeAreaInsets();
  return insets.bottom > 0 ? insets.bottom - 6 : 16;
}

// page wrapper for the tab screens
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
      <SyncToast bottom={barBottom + TAB_BAR_HEIGHT + 14} />
    </View>
  );
}
