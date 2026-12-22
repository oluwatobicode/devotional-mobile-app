import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { Platform, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { SignInButton } from "@/components/SignInButton";
import { TextField } from "@/components/TextField";
import { TextLink } from "@/components/TextLink";
import { TopBar } from "@/components/TopBar";
import { useSocialSignIn } from "@/hooks/auth/useSocialSignIn";
import { useSignIn } from "@/hooks/auth/useSignIn";
import { apiMessage, isApiError } from "@/lib/apiMessage";
import { signInSchema, type SignInSchema } from "@/schemas/auth";
import { useAuth } from "@/stores/auth";

// sign-in page
export default function SignInScreen() {
  const setUser = useAuth((s) => s.setUser);
  const suspended = useAuth((s) => s.suspended);
  const signIn = useSignIn();
  const social = useSocialSignIn();

  const { control, handleSubmit, setError } = useForm<SignInSchema>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  // sign in with email
  const onSubmit = (input: SignInSchema) =>
    signIn.mutate(input, {
      onSuccess: (user) => {
        setUser(user);
        router.replace("/");
      },
      onError: (error) => {
        if (isApiError(error, "ACCOUNT_SUSPENDED")) return;
        setError("password", { message: apiMessage(error) });
      },
    });

  // submit the form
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

      {suspended ? <SuspendedNotice message={suspended} /> : null}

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

      {suspended ? null : (
        <View className="items-end">
          <TextLink onPress={() => router.push("/forgot-password")}>
            Forgot password?
          </TextLink>
        </View>
      )}

      <Button
        label="Sign in"
        loading={signIn.isPending}
        onPress={submit}
      />

      <View className="flex-row items-center gap-sm">
        <View className="h-px flex-1 bg-border-default" />
        <Text className="font-sans text-caption text-text-secondary">or</Text>
        <View className="h-px flex-1 bg-border-default" />
      </View>

      {Platform.OS === "ios" ? (
        <SignInButton
          provider="apple"
          loading={social.isPending && social.variables === "apple"}
          disabled={social.isPending}
          onPress={() => social.mutate("apple")}
        />
      ) : null}
      <SignInButton
        provider="google"
        loading={social.isPending && social.variables === "google"}
        disabled={social.isPending}
        onPress={() => social.mutate("google")}
      />
    </ScreenView>
  );
}

// message shown when staff suspended the account
function SuspendedNotice({ message }: { message: string }) {
  return (
    <View
      accessibilityRole="alert"
      className="gap-0.5 rounded-md border border-accent-rose bg-bg-card px-md py-sm"
    >
      <Text className="font-sans-semibold text-[15px] text-accent-rose">
        Account suspended
      </Text>
      <Text className="font-sans text-body-m text-text-primary">{message}</Text>
    </View>
  );
}
