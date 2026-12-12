import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Alert, Text } from "react-native";

import { Button } from "@/components/Button";
import { Headline } from "@/components/Headline";
import { PasswordStrength } from "@/components/PasswordStrength";
import { ScreenView } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { TopBar } from "@/components/TopBar";
import { resetPassword } from "@/lib/api/auth";
import { newPasswordSchema, type NewPasswordSchema } from "@/schemas/auth";

// Figma 1.11 · Set a new password
export default function ResetPasswordScreen() {
  const { control, handleSubmit, formState } = useForm<NewPasswordSchema>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: "", confirm: "" },
  });

  const [password, confirm] = useWatch({
    control,
    name: ["password", "confirm"],
  });
  const matches = password.length > 0 && password === confirm;

  const onSubmit = async ({ password }: NewPasswordSchema) => {
    await resetPassword(password);
    Alert.alert("Password saved", "Sign in with your new password.");
    router.dismissTo("/sign-in");
  };

  const submit = () => handleSubmit(onSubmit)();

  return (
    <ScreenView
      footer={
        <Button
          label="Save password"
          loading={formState.isSubmitting}
          onPress={submit}
        />
      }
    >
      <TopBar title="New password" />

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
