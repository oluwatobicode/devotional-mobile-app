import { Image } from "expo-image";
import { View } from "react-native";

import { Lamb } from "@/components/Lamb";
import type { WardrobeItemId } from "@/stores/wardrobe";
import { wardrobeItem } from "./wardrobe";

const BOX_WIDTH = 190;
const BOX_HEIGHT = 210;
const LAYERS = { neck: 0, face: 1, head: 2 } as const;

// lamb wearing wardrobe items
export function DressedLamb({ wearing, height }: { wearing: WardrobeItemId[]; height: number }) {
  const scale = height / BOX_HEIGHT;
  const items = wearing
    .map(wardrobeItem)
    .filter((item) => item !== undefined)
    .sort((a, b) => LAYERS[a.slot] - LAYERS[b.slot]);

  return (
    <View style={{ width: BOX_WIDTH * scale, height }}>
      <View style={{ position: "absolute", left: -1.18 * scale, top: 0 }}>
        <Lamb pose="happy" height={height} decorative />
      </View>
      {items.map(({ id, onLamb }) => (
        <Image
          key={id}
          source={onLamb.source}
          contentFit="contain"
          style={{
            position: "absolute",
            left: onLamb.x * scale,
            top: onLamb.y * scale,
            width: onLamb.width * scale,
            height: onLamb.height * scale,
          }}
        />
      ))}
    </View>
  );
}
