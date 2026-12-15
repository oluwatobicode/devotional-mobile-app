import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Alert, Text } from "react-native";

import { Button } from "@/components/Button";
import { Headline } from "@/components/Headline";
import { PasswordStrength } from "@/components/PasswordStrength";
import { ScreenView } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { TextLink } from "@/components/TextLink";
import { TopBar } from "@/components/TopBar";
import { useSignUp } from "@/hooks/auth/useSignIn";
import { apiMessage, isApiError } from "@/lib/apiMessage";
import { signUpSchema, type SignUpSchema } from "@/schemas/auth";
import { useOnboarding } from "@/stores/onboarding";

// sign-up-email page
export default function SignUpEmailScreen() {
  const name = useOnboarding((s) => s.name);
  const setPendingUser = useOnboarding((s) => s.setPendingUser);
  const signUp = useSignUp();

  const { control, handleSubmit, setError } = useForm<SignUpSchema>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: name.trim(), email: "", password: "" },
  });

  const password = useWatch({ control, name: "password" });

  // create the account
  const onSubmit = (values: SignUpSchema) =>
    signUp.mutate(values, {
      onSuccess: (user) => {
        setPendingUser(user);
        router.push("/verify-email");
      },
      onError: (error) => {
        if (isApiError(error, "EMAIL_IN_USE")) {
          setError("email", { message: "That email already has an account. Sign in instead?" });
        } else if (isApiError(error, "WEAK_PASSWORD")) {
          setError("password", { message: apiMessage(error) });
        } else if (isApiError(error, "VALIDATION_FAILED")) {
          setError("email", { message: apiMessage(error) });
        } else {
          Alert.alert("Couldn't create your account", apiMessage(error));
        }
      },
    });

  // submit the form
  const submit = () => handleSubmit(onSubmit)();

  return (
    <ScreenView
      footer={
        <>
          <Button
            label="Create account"
            loading={signUp.isPending}
            onPress={submit}
          />
          <Text className="text-center font-sans-semibold text-[13px] text-text-primary">
            Already have an account?{" "}
            <TextLink onPress={() => router.push("/sign-in")}>Sign in</TextLink>
          </Text>
        </>
      }
    >
      <TopBar step={4} />
      <Headline highlight="account">Create your</Headline>

      <Controller
        control={control}
        name="name"
        render={({ field, fieldState }) => (
          <TextField
            label="Name"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
          />
        )}
      />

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
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
          />
        )}
      />

      <Controller
        control={control}
        name="password"
        render={({ field, fieldState }) => (
          <TextField
            label="Password"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            helper="At least 8 characters"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
            onSubmitEditing={submit}
          />
        )}
      />
      <PasswordStrength password={password} />
    </ScreenView>
  );
}
