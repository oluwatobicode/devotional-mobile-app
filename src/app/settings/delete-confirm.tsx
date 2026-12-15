import { ShieldCheckIcon } from "@solar-icons/react-native/linear/shield-check";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

import { CenterHeader } from "@/components/CenterHeader";
import { Headline } from "@/components/Headline";
import { ScreenView } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { ConfirmSheet } from "@/components/you/ConfirmSheet";
import { DangerButton } from "@/components/you/DangerButton";
import { useDeleteAccount } from "@/hooks/account/useAccount";
import { useSignInMethods } from "@/hooks/auth/useMe";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiMessage, isApiError } from "@/lib/apiMessage";
import { confirmProvider, confirmWithProvider } from "@/lib/social";
import { useAuth } from "@/stores/auth";
import type { Confirmation } from "@/types/api";

const PROVIDER_NAME = { google: "Google", apple: "Apple" } as const;

// delete account confirm page
export default function DeleteConfirmScreen() {
  const user = useAuth((s) => s.user);
  const methods = useSignInMethods();
  const secondary = useThemeColor("text-secondary");

  const hasPassword = methods === undefined || methods.includes("password");
  const provider = methods && !hasPassword ? confirmProvider(methods) : null;

  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string>();
  const [sheetOpen, setSheetOpen] = useState(false);
  const deleteAccount = useDeleteAccount();
  const deleting = deleteAccount.isPending;

  const canContinue = hasPassword ? password.length > 0 : provider !== null;
  const firstName = user?.name.split(" ")[0] ?? "";

  // delete the account
  const confirmDelete = async () => {
    if (!user) return;
    let confirm: Confirmation | null;
    if (hasPassword) {
      confirm = { password };
    } else {
      setSheetOpen(false);
      try {
        confirm = provider ? await confirmWithProvider(provider) : null;
      } catch (e) {
        return Alert.alert("Couldn't confirm it's you", apiMessage(e));
      }
      if (!confirm) return;
    }

    deleteAccount.mutate(confirm, {
      onSuccess: () => {
        setSheetOpen(false);
        useAuth.getState().setPendingDeletion(true);
        router.replace({
          pathname: "/settings/deleted",
          params: { name: firstName },
        });
      },
      onError: (error) => {
        setSheetOpen(false);
        if (
          isApiError(
            error,
            "WRONG_PASSWORD",
            "TOO_MANY_ATTEMPTS",
            "CONFIRM_WITH_PASSWORD",
            "VALIDATION_FAILED",
          )
        ) {
          setPasswordError(apiMessage(error));
        } else {
          Alert.alert("Couldn't delete your account", apiMessage(error));
        }
      },
    });
  };

  return (
    <ScreenView
      footer={
        <DangerButton
          label="Delete my account"
          disabled={!canContinue}
          loading={deleting && !sheetOpen}
          onPress={() => setSheetOpen(true)}
        />
      }
    >
      <CenterHeader title="Delete account" tone="soft" />
      <Headline highlight="you">{"Confirm it's"}</Headline>

      {hasPassword ? (
        <>
          <Text className="font-sans text-body-m text-text-secondary">
            Enter your password to delete your account.
          </Text>
          <TextField
            label="Password"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              setPasswordError(undefined);
            }}
            error={passwordError}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
          />
        </>
      ) : (
        <>
          <Text className="font-sans text-body-m text-text-secondary">
            {provider
              ? `You sign in with ${PROVIDER_NAME[provider]}, so there's no password to type.`
              : "We couldn't tell how you sign in. Please try again later."}
          </Text>
          {provider ? (
            <View className="flex-row items-center gap-sm rounded-sm bg-bg-muted px-md py-sm">
              <ShieldCheckIcon size={18} color={secondary} />
              <Text className="flex-1 font-sans text-caption text-text-secondary">
                {`After you tap delete, ${PROVIDER_NAME[provider]} will ask you to sign in once more. That's how we know it's really you.`}
              </Text>
            </View>
          ) : null}
        </>
      )}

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
