import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { CenterHeader } from "@/components/CenterHeader";
import { Headline } from "@/components/Headline";
import { ScreenView } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { ConfirmSheet } from "@/components/you/ConfirmSheet";
import { DangerButton } from "@/components/you/DangerButton";
import { deleteAccount } from "@/lib/api/auth";
import { useAuth } from "@/stores/auth";

// Figma 8.10 · Delete account · confirm it is you, and 8.11 · final confirmation (the sheet)
export default function DeleteConfirmScreen() {
  const user = useAuth((s) => s.user);
  const [word, setWord] = useState("");
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string>();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const typedDelete = word === "DELETE";
  const canContinue = typedDelete || password.length > 0;
  const firstName = user?.name.split(" ")[0] ?? "";

  const confirmDelete = async () => {
    if (!user) return;
    setDeleting(true);
    try {
      // Typed DELETE? Then the password isn't needed.
      await deleteAccount(user.id, typedDelete ? undefined : password);
      setSheetOpen(false);
      // Remember it, so the next app start finishes signing out if the app is closed now.
      useAuth.getState().setPendingDeletion(true);
      router.replace({ pathname: "/settings/deleted", params: { name: firstName } });
    } catch (e) {
      setSheetOpen(false);
      setPasswordError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <ScreenView
      footer={
        <DangerButton label="Delete my account" disabled={!canContinue} onPress={() => setSheetOpen(true)} />
      }
    >
      <CenterHeader title="Delete account" tone="soft" />
      <Headline highlight="you">{"Confirm it's"}</Headline>
      <Text className="font-sans text-body-m text-text-secondary">
        Type DELETE in capitals, or enter your password.
      </Text>

      <TextField
        label="Type DELETE"
        value={word}
        onChangeText={setWord}
        autoCapitalize="characters"
        autoCorrect={false}
        helper={typedDelete ? "Matches. You can continue." : undefined}
      />

      <View className="flex-row items-center gap-sm">
        <View className="h-px flex-1 bg-border-default" />
        <Text className="font-sans text-caption text-text-secondary">or</Text>
        <View className="h-px flex-1 bg-border-default" />
      </View>

      {/* Greyed out once DELETE is typed (Figma "Disabled" text field). */}
      <View className={typedDelete ? "opacity-50" : ""}>
        <TextField
          label="Password"
          value={typedDelete ? "" : password}
          onChangeText={(text) => {
            setPassword(text);
            setPasswordError(undefined);
          }}
          editable={!typedDelete}
          placeholder={typedDelete ? "Not needed, DELETE typed" : undefined}
          error={passwordError}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
        />
      </View>

      <ConfirmSheet
        visible={sheetOpen}
        title="Delete forever?"
        message={`${firstName}, this removes your streak, circles and journal from Lamba. You can sign up again later, but nothing comes back.`}
        confirmLabel="Yes, delete my account"
        onConfirm={confirmDelete}
        onCancel={() => setSheetOpen(false)}
        loading={deleting}
      />
    </ScreenView>
  );
}
