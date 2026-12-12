import { Image } from "expo-image";
import { router } from "expo-router";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { SpeechBubble } from "@/components/SpeechBubble";
import { TextLink } from "@/components/TextLink";

// Figma 1.2 · Welcome
export default function WelcomeScreen() {
  return (
    <ScreenView
      footer={
        <>
          <Button label="Get started" onPress={() => router.push("/name")} />
          <View className="items-center">
            <TextLink
              tone="ink"
              size={14}
              onPress={() => router.push("/sign-in")}
            >
              I already have an account
            </TextLink>
          </View>
        </>
      }
    >
      <Text
        accessibilityRole="header"
        className="font-display text-display-xl uppercase text-text-primary"
      >
        Grow in <Text className="text-brand-green">the Word,</Text> one day{" "}
        <Text className="text-brand-green">at a time</Text>
      </Text>

      <Image
        source={require("@/assets/decor/wave.svg")}
        style={{ width: 120, height: 12 }}
        accessible={false}
      />

      <Text className="max-w-[280px] font-sans text-[15px] leading-[22px] text-text-secondary">
        Read your Bible, pray with a timer, and keep notes from sermons. Lamb
        keeps you company.
      </Text>

      <View className="mt-xl">
        <SpeechBubble className="self-start">
          {"Let's walk\ntogether!"}
        </SpeechBubble>
        <View className="mt-md items-end">
          <Lamb pose="happy" height={251} />
        </View>
      </View>
    </ScreenView>
  );
}
