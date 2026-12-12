import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Text } from "react-native";

import { Button } from "@/components/Button";
import { Headline } from "@/components/Headline";
import { PasswordStrength } from "@/components/PasswordStrength";
import { ScreenView } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { TextLink } from "@/components/TextLink";
import { TopBar } from "@/components/TopBar";
import { signUp } from "@/lib/api/auth";
import { signUpSchema, type SignUpSchema } from "@/schemas/auth";
import { useOnboarding } from "@/stores/onboarding";

// Figma 1.7 · Create account with email
export default function SignUpEmailScreen() {
  const name = useOnboarding((s) => s.name);
  const setPendingUser = useOnboarding((s) => s.setPendingUser);

  const { control, handleSubmit, setError, formState } = useForm<SignUpSchema>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: name.trim(), email: "", password: "" }, // name from the Name screen
  });

  // Re-renders this screen as the password changes, for the strength meter.
  const password = useWatch({ control, name: "password" });

  const onSubmit = async (values: SignUpSchema) => {
    try {
      const user = await signUp(values.name, values.email, values.password);
      // Not signed in yet: that would skip straight to Today. Verify screen finishes it.
      setPendingUser(user);
      router.push("/verify-email");
    } catch {
      setError("email", {
        message: "That email already has an account. Sign in instead?",
      });
    }
  };

  // One function for the button and the keyboard "go" key
  const submit = () => handleSubmit(onSubmit)();

  return (
    <ScreenView
      footer={
        <>
          <Button
            label="Create account"
            loading={formState.isSubmitting}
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
