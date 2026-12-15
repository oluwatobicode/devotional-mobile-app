import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Alert, View } from "react-native";

import { Button } from "@/components/Button";
import { CenterHeader } from "@/components/CenterHeader";
import { Headline } from "@/components/Headline";
import { PasswordStrength } from "@/components/PasswordStrength";
import { ScreenView } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { TextLink } from "@/components/TextLink";
import { changePasswordSchema, type ChangePasswordSchema } from "@/components/you/schemas";
import { useChangePassword } from "@/hooks/account/useAccount";
import { useForgotPassword } from "@/hooks/auth/usePasswordReset";
import { apiMessage, isApiError } from "@/lib/apiMessage";
import { useAuth } from "@/stores/auth";

// change password page
export default function ChangePasswordScreen() {
  const user = useAuth((s) => s.user);
  const changePassword = useChangePassword();
  const forgotPassword = useForgotPassword();

  const { control, handleSubmit, setError } = useForm<ChangePasswordSchema>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { current: "", password: "", confirm: "" },
  });

  const [password, confirm] = useWatch({ control, name: ["password", "confirm"] });
  const matches = password.length > 0 && password === confirm;

  // change the password
  const onSubmit = ({ current, password }: ChangePasswordSchema) =>
    changePassword.mutate(
      { currentPassword: current, newPassword: password },
      {
        onSuccess: () => {
          Alert.alert("Password updated", "You're still signed in here. Other phones will need the new password.");
          router.back();
        },
        onError: (error) => {
          if (isApiError(error, "SAME_PASSWORD", "WEAK_PASSWORD"))
            setError("password", { message: apiMessage(error) });
          else if (isApiError(error, "WRONG_PASSWORD", "TOO_MANY_ATTEMPTS", "VALIDATION_FAILED"))
            setError("current", { message: apiMessage(error) });
          else Alert.alert("Couldn't change it", apiMessage(error));
        },
      },
    );

  // submit the form
  const submit = () => handleSubmit(onSubmit)();

  // go to forgot password
  const forgot = () => {
    if (!user) return;
    forgotPassword.mutate(
      { email: user.email },
      {
        onSuccess: () =>
          Alert.alert("Check your inbox", `We sent a reset link to ${user.email}. It works for 1 hour.`),
        onError: (error) => Alert.alert("Couldn't send it", apiMessage(error)),
      },
    );
  };

  return (
    <ScreenView
      footer={
        <>
          <Button label="Update password" loading={changePassword.isPending} onPress={submit} />
          <View className="items-center">
            <TextLink size={14} onPress={forgot}>
              Forgot current password?
            </TextLink>
          </View>
        </>
      }
    >
      <CenterHeader title="Change password" tone="soft" />
      <Headline highlight="password">Change</Headline>

      <Controller
        control={control}
        name="current"
        render={({ field, fieldState }) => (
          <TextField
            label="Current password"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
          />
        )}
      />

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
            label="Confirm new password"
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
