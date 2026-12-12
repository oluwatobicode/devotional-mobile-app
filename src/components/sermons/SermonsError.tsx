import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";

type SermonsErrorProps = {
  onRetry: () => void;
  /** Leave out to hide the "See saved notes" button. */
  onSeeNotes?: () => void;
};

/** Figma 11.8 · Error · Couldn't load sermons. Used when the YouTube player fails. */
export function SermonsError({ onRetry, onSeeNotes }: SermonsErrorProps) {
  return (
    <View className="items-center gap-lg pt-6">
      <Lamb pose="oops" height={190} />
      <View className="items-center gap-sm">
        <Text accessibilityRole="header" className="text-center font-display text-[28px] leading-[30px] text-text-primary">
          {"Couldn't load sermons"}
        </Text>
        <Text className="max-w-[310px] text-center font-sans text-[15px] leading-[20px] text-text-secondary">
          Something went wrong on our side or the connection dropped. Your notes are safe.
        </Text>
      </View>
      <View className="w-full gap-md pt-2">
        <Button label="Try again" onPress={onRetry} />
        {onSeeNotes ? <Button label="See saved notes" variant="secondary" onPress={onSeeNotes} /> : null}
      </View>
      <Text className="text-center font-sans text-caption text-text-secondary">
        Still stuck? Check your connection or try again in a minute.
      </Text>
    </View>
  );
}
