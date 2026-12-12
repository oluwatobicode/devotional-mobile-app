import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { Alert, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { SignInButton } from "@/components/SignInButton";
import { TextField } from "@/components/TextField";
import { TextLink } from "@/components/TextLink";
import { TopBar } from "@/components/TopBar";
import { signIn } from "@/lib/api/auth";
import { signInSchema, type SignInSchema } from "@/schemas/auth";
import { useAuth } from "@/stores/auth";

const comingSoon = () =>
  Alert.alert("Coming soon", "Apple and Google sign-in arrive with the API.");

// Figma 1.8 · Sign in
export default function SignInScreen() {
  const setUser = useAuth((s) => s.setUser);

  const { control, handleSubmit, setError, formState } = useForm<SignInSchema>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async ({ email, password }: SignInSchema) => {
    try {
      const user = await signIn(email, password);
      setUser(user); // the root layout now allows (tabs)
      router.replace("/");
    } catch {
      setError("password", { message: "Wrong email or password" });
    }
  };

  // One function for the button and the keyboard "go" key.
  const submit = () => handleSubmit(onSubmit)();

  return (
    <ScreenView
      footer={
        <Text className="text-center font-sans-semibold text-[13px] text-text-primary">
          New here?{" "}
          <TextLink onPress={() => router.push("/create-account")}>
            Create an account
          </TextLink>
        </Text>
      }
    >
      <TopBar title="Sign in" />

      <View className="flex-row items-center gap-xs">
        <Lamb pose="happy" height={84} decorative />
        <View className="flex-1 gap-0.5">
          <Text
            accessibilityRole="header"
            className="font-display text-display-l text-text-primary"
          >
            Welcome back
          </Text>
          <Text className="font-sans text-body-m text-text-secondary">
            Your streak missed you.
          </Text>
        </View>
      </View>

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
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={submit}
          />
        )}
      />

      <View className="items-end">
        <TextLink onPress={() => router.push("/forgot-password")}>
          Forgot password?
        </TextLink>
      </View>

      <Button
        label="Sign in"
        loading={formState.isSubmitting}
        onPress={submit}
      />

      <View className="flex-row items-center gap-sm">
        <View className="h-px flex-1 bg-border-default" />
        <Text className="font-sans text-caption text-text-secondary">or</Text>
        <View className="h-px flex-1 bg-border-default" />
      </View>

      <SignInButton provider="apple" onPress={comingSoon} />
      <SignInButton provider="google" onPress={comingSoon} />
    </ScreenView>
  );
}
