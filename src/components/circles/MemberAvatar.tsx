import { Text, View } from "react-native";

import { type AvatarColor, AVATAR_STYLES, initialOf } from "@/lib/circles";

type MemberAvatarProps = {
  name: string;
  color: AvatarColor;
  size?: number;
  ring?: boolean;
};

// round avatar with the member's initial
export function MemberAvatar({ name, color, size = 34, ring = false }: MemberAvatarProps) {
  const style = AVATAR_STYLES[color];

  return (
    <View
      accessibilityLabel={name}
      className={`items-center justify-center rounded-full ${style.bg} ${ring ? "border-2 border-bg-card" : ""}`}
      style={{ width: size, height: size }}
    >
      <Text className={`font-sans-bold ${style.text}`} style={{ fontSize: Math.round(size * 0.4) }}>
        {initialOf(name)}
      </Text>
    </View>
  );
}

// overlapping member avatars
export function AvatarStack({
  people,
  size = 26,
}: {
  people: { id: string; name: string; color: AvatarColor }[];
  size?: number;
}) {
  return (
    <View className="flex-row">
      {people.map((p, i) => (
        <View key={p.id} style={{ marginLeft: i === 0 ? 0 : -8, zIndex: people.length - i }}>
          <MemberAvatar name={p.name} color={p.color} size={size} ring />
        </View>
      ))}
    </View>
  );
}
