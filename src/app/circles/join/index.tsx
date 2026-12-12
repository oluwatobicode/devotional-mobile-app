import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { DangerTriangleIcon } from "@solar-icons/react-native/linear/danger-triangle";
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { Share, Text, TextInput, type TextInputInstance, View } from "react-native";

import { Button } from "@/components/Button";
import { CenterHeader } from "@/components/CenterHeader";
import { Lamb } from "@/components/Lamb";
import { LambSays } from "@/components/LambSays";
import { ScreenView } from "@/components/Screen";
import { TextLink } from "@/components/TextLink";
import { useThemeColor } from "@/hooks/useThemeColor";
import { findCircleByCode, isCompleteCode, normalizeCode } from "@/lib/circles";
import { useCircles } from "@/stores/circles";

// Figma 7.4 · Join with code, and 11.12 · Invalid or expired invite code
export default function JoinScreen() {
  // A shared link can open this screen with the code already filled in.
  const params = useLocalSearchParams<{ code?: string }>();
  const [input, setInput] = useState(params.code ?? "");
  const [error, setError] = useState(false);
  const inputRef = useRef<TextInputInstance>(null);
  const joined = useCircles((s) => s.circles);

  const green = useThemeColor("brand-green");
  const rose = useThemeColor("accent-rose");
  const placeholder = useThemeColor("text-secondary");

  const code = normalizeCode(input);
  // Look the code up as soon as all 4 characters are typed.
  const found = isCompleteCode(code) ? findCircleByCode(code) : undefined;

  const join = () => {
    if (!found) {
      setError(true);
      return;
    }
    if (joined.some((c) => c.id === found.id)) {
      router.replace(`/circles/${found.id}`); // already in it
    } else if (found.members.length >= found.maxMembers) {
      router.push({ pathname: "/circles/join/full", params: { code } });
    } else {
      router.push({ pathname: "/circles/join/accept", params: { code } });
    }
  };

  const tryAgain = () => {
    setInput("");
    setError(false);
    inputRef.current?.focus();
  };

  const field = (
    <View className="gap-xs">
      <Text className="font-sans-semibold text-[13px] text-text-secondary">Invite code</Text>
      <TextInput
        ref={inputRef}
        value={input}
        onChangeText={(text) => {
          setInput(text.toUpperCase());
          setError(false); // typing again hides the error
        }}
        placeholder="LAMBA-XXXX"
        placeholderTextColor={placeholder}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        maxLength={11}
        returnKeyType="go"
        onSubmitEditing={join}
        selectionColor={green}
        cursorColor={green}
        accessibilityLabel="Invite code"
        className={`h-[56px] rounded-md bg-bg-card text-center font-display-bold text-[22px] tracking-[3px] text-text-primary ${
          error ? "border-2 border-accent-rose" : "border-2 border-text-primary"
        }`}
      />
    </View>
  );

  if (error) {
    return (
      <ScreenView
        footer={
          <>
            <Button label="Try again" onPress={tryAgain} />
            <View className="items-center">
              <TextLink
                tone="ink"
                size={14}
                onPress={() =>
                  Share.share({ message: "Hi! My Lamba invite code didn't work. Could you send me a fresh one?" })
                }
              >
                Ask for a new code
              </TextLink>
            </View>
          </>
        }
      >
        <CenterHeader title="Join a circle" tone="soft" />
        <View className="items-center">
          {/* Figma uses a sad Lamb; the closest pose we have is "oops". */}
          <Lamb pose="oops" height={140} decorative />
        </View>
        <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
          {"That code didn't work"}
        </Text>
        {field}
        <View className="flex-row gap-xs" accessibilityRole="alert">
          <DangerTriangleIcon size={16} color={rose} />
          <Text className="flex-1 font-sans-semibold text-[13px] text-accent-rose">
            This code is wrong or has expired. Codes last 7 days.
          </Text>
        </View>
        <Text className="font-sans text-body-m text-text-secondary">
          Check the letters with the person who sent it, or ask them for a fresh code from their circle.
        </Text>
      </ScreenView>
    );
  }

  return (
    <ScreenView footer={<Button label="Join circle" onPress={join} disabled={!isCompleteCode(code)} />}>
      <CenterHeader title="Join a circle" tone="soft" />
      <LambSays pose="waiting">Type the code your friend sent you.</LambSays>
      <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
        Got an invite code?
      </Text>
      <Text className="font-sans text-body-m text-text-secondary">
        Ask the circle owner to share it from Circles. Tapping their link fills it in for you.
      </Text>
      {field}
      {found ? (
        <View className="flex-row items-center gap-xs">
          <CheckCircleIcon size={16} color={green} />
          <Text className="font-sans-semibold text-[13px] text-brand-green">
            Found it: {found.name} · {found.type === "church" ? "church-wide" : `${found.members.length} members`}
          </Text>
        </View>
      ) : null}
    </ScreenView>
  );
}
