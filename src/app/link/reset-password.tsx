import { zodResolver } from "@hookform/resolvers/zod";
import { router, useLocalSearchParams } from "expo-router";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Alert, Text } from "react-native";

import { Button } from "@/components/Button";
import { Headline } from "@/components/Headline";
import { PasswordStrength } from "@/components/PasswordStrength";
import { ScreenView } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { TopBar } from "@/components/TopBar";
import { useResetPassword } from "@/hooks/auth/usePasswordReset";
import { apiMessage, isApiError } from "@/lib/apiMessage";
import { newPasswordSchema, type NewPasswordSchema } from "@/schemas/auth";
import { useAuth } from "@/stores/auth";

// go back or home
const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));

// reset-password link page
export default function ResetPasswordLinkScreen() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const resetPassword = useResetPassword();

  const { control, handleSubmit, setError } = useForm<NewPasswordSchema>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: "", confirm: "" },
  });

  const [password, confirm] = useWatch({
    control,
    name: ["password", "confirm"],
  });
  const matches = password.length > 0 && password === confirm;

  // show the bad link alert
  const linkInvalid = (message: string) =>
    Alert.alert("That link didn't work", message, [
      {
        text: "OK",
        onPress: () =>
          router.replace(
            useAuth.getState().user ? "/settings/password" : "/forgot-password",
          ),
      },
    ]);

  // save the new password
  const onSubmit = ({ password }: NewPasswordSchema) => {
    if (!token)
      return linkInvalid(
        "This link isn't complete. Please open it from the email again.",
      );
    resetPassword.mutate(
      { token, password },
      {
        onSuccess: () =>
          Alert.alert("Password saved", "Sign in with your new password.", [
            { text: "Sign in", onPress: () => router.replace("/sign-in") },
          ]),
        onError: (error) => {
          if (isApiError(error, "WEAK_PASSWORD", "VALIDATION_FAILED")) {
            setError("password", { message: apiMessage(error) });
          } else if (isApiError(error, "LINK_INVALID")) {
            linkInvalid(apiMessage(error));
          } else {
            Alert.alert("Couldn't save it", apiMessage(error));
          }
        },
      },
    );
  };

  // submit the form
  const submit = () => handleSubmit(onSubmit)();

  return (
    <ScreenView
      footer={
        <Button
          label="Save password"
          loading={resetPassword.isPending}
          onPress={submit}
        />
      }
    >
      <TopBar title="New password" onPress={leave} />

      <Headline highlight="password">Set a new</Headline>
      <Text className="font-sans text-body-m text-text-secondary">
        Choose something you have not used here before.
      </Text>

      <Controller
        control={control}
        name="password"
        render={({ field, fieldState }) => (
          <TextField
            label="New password"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            helper="At least 8 characters"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
          />
        )}
      />
      <PasswordStrength password={password} />

      <Controller
        control={control}
        name="confirm"
        render={({ field, fieldState }) => (
          <TextField
            label="Confirm password"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            helper={matches ? "Passwords match" : undefined}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
            onSubmitEditing={submit}
          />
        )}
      />
    </ScreenView>
  );
}
