import { Pressable, Text, View } from "react-native";

import type { Role } from "@/lib/circles";

/** Doer | Supporter switch on Members & roles (Figma 6.10). */
export function RoleToggle({ value, onChange, name }: { value: Role; onChange: (role: Role) => void; name: string }) {
  return (
    <View accessibilityRole="radiogroup" className="flex-row rounded-full bg-bg-muted p-[3px]">
      {(["doer", "supporter"] as const).map((role) => {
        const selected = value === role;
        const on = role === "doer" ? "bg-chip-green-bg" : "bg-chip-purple-bg";
        const onText = role === "doer" ? "text-chip-green-text" : "text-chip-purple-text";
        return (
          <Pressable
            key={role}
            onPress={() => onChange(role)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={`${name}: ${role === "doer" ? "Doer" : "Supporter"}`}
            className={`rounded-full px-[10px] py-1.5 ${selected ? on : ""}`}
          >
            <Text
              className={`font-sans-semibold text-[12px] ${selected ? onText : "text-text-secondary"}`}
            >
              {role === "doer" ? "Doer" : "Supporter"}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
