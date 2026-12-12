import { BookmarkIcon } from "@solar-icons/react-native/linear/bookmark";
import { MagnifierIcon } from "@solar-icons/react-native/linear/magnifier";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

type LibraryTab = "bible" | "sermons" | "prayers";

const TABS: { id: LibraryTab; label: string; href: "/library" | "/library/sermons" | "/library/prayers" }[] = [
  { id: "bible", label: "Bible", href: "/library" },
  { id: "sermons", label: "Sermons", href: "/library/sermons" },
  { id: "prayers", label: "My prayers", href: "/library/prayers" },
];

/** "Library" title and the Bible / Sermons / My prayers switcher (Figma 3.1, "Library tabs"). */
export function LibraryHeader({ active }: { active: LibraryTab }) {
  const ink = useThemeColor("text-primary");

  return (
    <>
      <View className="flex-row items-center gap-md">
        <Text accessibilityRole="header" className="flex-1 font-display text-display-l text-text-primary">
          Library
        </Text>
        {/* Bible tools: search (Figma 3.5) and highlights & bookmarks (Figma 3.10). */}
        {active === "bible" ? (
          <>
            <HeaderButton label="Search the Bible" onPress={() => router.push("/bible/search")}>
              <MagnifierIcon size={22} color={ink} />
            </HeaderButton>
            <HeaderButton label="Highlights and bookmarks" onPress={() => router.push("/bible/highlights")}>
              <BookmarkIcon size={22} color={ink} />
            </HeaderButton>
          </>
        ) : null}
      </View>

      <View accessibilityRole="tablist" className="flex-row rounded-full bg-bg-muted p-1">
        {TABS.map((tab) => {
          const selected = tab.id === active;
          return (
            <Pressable
              key={tab.id}
              // replace, not push: switching tabs should not build up a back history.
              onPress={() => !selected && router.replace(tab.href)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              className={`flex-1 items-center rounded-full px-2 py-[9px] ${selected ? "bg-bg-card" : "bg-transparent"}`}
              style={selected ? { boxShadow: "0px 4px 12px 0px rgba(0, 0, 0, 0.08)" } : undefined}
            >
              <Text
                className={`font-sans-semibold text-label-m ${
                  selected ? "text-text-primary" : "text-text-secondary"
                }`}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

function HeaderButton({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="size-10 items-center justify-center rounded-full bg-bg-card active:opacity-70"
    >
      {children}
    </Pressable>
  );
}
