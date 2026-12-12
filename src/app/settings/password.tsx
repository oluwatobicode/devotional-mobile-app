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
import { changePassword, sendResetLink } from "@/lib/api/auth";
import { useAuth } from "@/stores/auth";

// Figma 8.8 · Change password
export default function ChangePasswordScreen() {
  const user = useAuth((s) => s.user);

  const { control, handleSubmit, formState, setError } = useForm<ChangePasswordSchema>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { current: "", password: "", confirm: "" },
  });

  const [password, confirm] = useWatch({ control, name: ["password", "confirm"] });
  const matches = password.length > 0 && password === confirm;

  const onSubmit = async ({ current, password }: ChangePasswordSchema) => {
    if (!user) return;
    try {
      await changePassword(user.id, current, password);
      Alert.alert("Password updated", "Use your new password next time you sign in.");
      router.back();
    } catch (e) {
      setError("current", { message: e instanceof Error ? e.message : "Something went wrong" });
    }
  };

  const submit = () => handleSubmit(onSubmit)();

  const forgot = async () => {
    if (!user) return;
    await sendResetLink(user.email);
    Alert.alert("Check your inbox", `We sent a reset link to ${user.email}.`);
  };

  return (
    <ScreenView
      footer={
        <>
          <Button label="Update password" loading={formState.isSubmitting} onPress={submit} />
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
