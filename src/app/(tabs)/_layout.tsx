import { Home2Icon } from "@solar-icons/react-native/linear/home-2";
import { UserCircleIcon } from "@solar-icons/react-native/linear/user-circle";
import { UsersGroupRoundedIcon } from "@solar-icons/react-native/linear/users-group-rounded";
import { TabList, TabSlot, TabTrigger, Tabs } from "expo-router/ui";
import { View } from "react-native";

import { BooksIcon } from "@/components/icons/BooksIcon";
import { NavItem } from "@/components/NavItem";
import { TAB_BAR_HEIGHT, useTabBarBottom } from "@/components/TabScreen";

// bottom tabs layout
export default function TabsLayout() {
  const bottom = useTabBarBottom();

  return (
    <Tabs style={{ flex: 1 }}>
      <TabSlot />
      <TabList asChild>
        <View
          className="absolute left-[18px] right-[18px] items-center bg-brand-ink p-xs"
          style={{ bottom, height: TAB_BAR_HEIGHT, borderRadius: TAB_BAR_HEIGHT / 2 }}
        >
          <TabTrigger name="index" href="/" asChild>
            <NavItem label="Today" icon={Home2Icon} />
          </TabTrigger>
          <TabTrigger name="library" href="/library" asChild>
            <NavItem label="Library" icon={BooksIcon} />
          </TabTrigger>
          <TabTrigger name="circles" href="/circles" asChild>
            <NavItem label="Circles" icon={UsersGroupRoundedIcon} />
          </TabTrigger>
          <TabTrigger name="you" href="/you" asChild>
            <NavItem label="You" icon={UserCircleIcon} />
          </TabTrigger>
        </View>
      </TabList>
    </Tabs>
  );
}
