import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { Text } from "react-native";

import { Button } from "@/components/Button";
import { Headline } from "@/components/Headline";
import { ScreenView } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { TopBar } from "@/components/TopBar";
import { useForgotPassword } from "@/hooks/auth/usePasswordReset";
import { apiMessage } from "@/lib/apiMessage";
import { emailSchema, type EmailSchema } from "@/schemas/auth";

// forgot-password page
export default function ForgotPasswordScreen() {
  const forgotPassword = useForgotPassword();
  const { control, handleSubmit, setError } = useForm<EmailSchema>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });

  // send the reset link
  const onSubmit = ({ email }: EmailSchema) =>
    forgotPassword.mutate(
      { email },
      {
        onSuccess: () => router.push({ pathname: "/check-email", params: { email } }),
        onError: (error) => setError("email", { message: apiMessage(error) }),
      },
    );

  // submit the form
  const submit = () => handleSubmit(onSubmit)();

  return (
    <ScreenView
      footer={
        <Button
          label="Send reset link"
          loading={forgotPassword.isPending}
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
