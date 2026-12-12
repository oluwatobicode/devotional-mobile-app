import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { Text } from "react-native";

import { Button } from "@/components/Button";
import { Headline } from "@/components/Headline";
import { ScreenView } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { TopBar } from "@/components/TopBar";
import { sendResetLink } from "@/lib/api/auth";
import { emailSchema, type EmailSchema } from "@/schemas/auth";

// Figma 1.9 · Forgot password
export default function ForgotPasswordScreen() {
  const { control, handleSubmit, formState } = useForm<EmailSchema>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async ({ email }: EmailSchema) => {
    await sendResetLink(email);
    router.push({ pathname: "/check-email", params: { email } });
  };

  const submit = () => handleSubmit(onSubmit)();

  return (
    <ScreenView
      footer={
        <Button
          label="Send reset link"
          loading={formState.isSubmitting}
          onPress={submit}
        />
      }
    >
      <TopBar title="Forgot password" />

      <Headline highlight="password" after="?">
        Forgot your
      </Headline>
      <Text className="font-sans text-body-m text-text-secondary">
        {
          "Enter the email you signed up with and we'll send you a link to set a new one."
        }
      </Text>

      <Controller
        control={control}
        name="email"
        render={({ field, fieldState }) => (
          <TextField
            label="Email"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            autoFocus
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={submit}
          />
        )}
      />
    </ScreenView>
  );
}
