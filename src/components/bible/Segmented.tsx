import { Pressable, Text, View } from "react-native";

type Option<T extends string> = { id: T; label: string };

/** Two or more pill options in a grey track, one selected (Figma "Segmented"). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <View accessibilityRole="tablist" className="flex-row rounded-full bg-bg-muted p-1">
      {options.map((o) => {
        const selected = o.id === value;
        return (
          <Pressable
            key={o.id}
            onPress={() => onChange(o.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            className={`flex-1 items-center rounded-full px-2 py-[9px] ${selected ? "bg-bg-card" : "bg-transparent"}`}
          >
            <Text
              className={`font-sans-semibold text-label-m ${selected ? "text-text-primary" : "text-text-secondary"}`}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
