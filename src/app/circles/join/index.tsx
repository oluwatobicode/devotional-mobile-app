import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { DangerTriangleIcon } from "@solar-icons/react-native/linear/danger-triangle";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Alert, Share, Text, TextInput, type TextInputInstance, View } from "react-native";

import { Button } from "@/components/Button";
import { CenterHeader } from "@/components/CenterHeader";
import { Lamb } from "@/components/Lamb";
import { LambSays } from "@/components/LambSays";
import { ScreenView } from "@/components/Screen";
import { TextLink } from "@/components/TextLink";
import { useInvitePreview } from "@/hooks/circles/useCircles";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiMessage, isApiError } from "@/lib/apiMessage";
import { isCompleteCode, isLongCode, normalizeCode, tidyCodeInput } from "@/lib/circles";
import { isServerBusy } from "@/lib/retry";

// join with code page
export default function JoinScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  const [input, setInput] = useState(tidyCodeInput(params.code ?? ""));
  const [error, setError] = useState(false);
  const inputRef = useRef<TextInputInstance>(null);

  const green = useThemeColor("brand-green");
  const rose = useThemeColor("accent-rose");
  const placeholder = useThemeColor("text-secondary");

  const code = normalizeCode(input);
  const [settled, setSettled] = useState(code);
  const preview = useInvitePreview(isCompleteCode(code) && settled === code ? code : undefined);
  const found = preview.data;

  useEffect(() => {
    const timer = setTimeout(() => setSettled(code), isLongCode(code) ? 0 : 800);
    return () => clearTimeout(timer);
  }, [code]);

  // join the circle
  const join = () => {
    if (settled !== code) {
      setSettled(code);
      return;
    }
    if (preview.error) {
      if (isApiError(preview.error, "INVITE_INVALID")) setError(true);
      else Alert.alert("Couldn't check the code", apiMessage(preview.error));
      if (isServerBusy(preview.error)) void preview.refetch();
      return;
    }
    if (!found) return;
    if (found.isMember) {
      router.replace(`/circles/${found.id}`);
    } else if (found.full) {
      router.push({ pathname: "/circles/join/full", params: { code } });
    } else {
      router.push({ pathname: "/circles/join/accept", params: { code } });
    }
  };

  // clear the error and retry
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
          setInput(tidyCodeInput(text));
          setError(false);
        }}
        placeholder="LAMBA-XXXX-XXXX"
        placeholderTextColor={placeholder}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        spellCheck={false}
        keyboardType="ascii-capable"
        returnKeyType="go"
        onSubmitEditing={join}
        selectionColor={green}
        cursorColor={green}
        accessibilityLabel="Invite code"
        className={`h-[56px] rounded-md bg-bg-card text-center font-display-bold text-[20px] tracking-[2px] text-text-primary ${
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
    <ScreenView
      footer={
        <Button label="Join circle" onPress={join} disabled={!isCompleteCode(code)} loading={preview.isFetching} />
      }
    >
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
            Found it: {found.name} · {found.memberCount} {found.memberCount === 1 ? "member" : "members"}
          </Text>
        </View>
      ) : null}
    </ScreenView>
  );
}
