import { NotebookIcon } from "@solar-icons/react-native/linear/notebook";
import { Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";
import type { PrayerSession } from "@/stores/prayer";

import { dayDate, sessionDate } from "./helpers";

/** Orange card with what God said in a prayer session (Figma 5.1 "Journal"). */
export function JournalNote({ session }: { session: PrayerSession }) {
  const orange = useThemeColor("chip-orange-text");

  return (
    <View className="flex-row items-center gap-sm rounded-[14px] bg-chip-orange-bg px-md py-3">
      <NotebookIcon size={20} color={orange} />
      <View className="flex-1 gap-0.5">
        <Text className="font-sans-semibold text-caption text-chip-orange-text">
          {dayDate(sessionDate(session))}
        </Text>
        <Text className="font-sans text-[13px] leading-[19px] text-text-primary">
          &ldquo;{session.note}&rdquo;
        </Text>
      </View>
    </View>
  );
}
