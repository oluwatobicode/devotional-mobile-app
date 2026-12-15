import { PlayIcon } from "@solar-icons/react-native/bold/play";
import { Image } from "expo-image";
import { View } from "react-native";

import { thumbnailUrl } from "@/lib/sermons";

// youtube thumbnail with play icon
export function SermonThumb({ id, width, height }: { id: string; width: number; height: number }) {
  return (
    <View
      className="items-center justify-center overflow-hidden rounded-sm bg-media-thumbnail"
      style={{ width, height }}
    >
      <Image
        source={thumbnailUrl(id)}
        style={{ position: "absolute", inset: 0 }}
        contentFit="cover"
        transition={150}
        accessible={false}
      />
      <View className="absolute inset-0 bg-alpha-black-20" />
      <PlayIcon size={20} color="#ffffff" />
    </View>
  );
}
