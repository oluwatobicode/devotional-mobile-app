import { zodResolver } from "@hookform/resolvers/zod";
import { CameraIcon } from "@solar-icons/react-native/linear/camera";
import { router } from "expo-router";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ActivityIndicator, Alert, Pressable, Text, View } from "react-native";

import { CenterHeader } from "@/components/CenterHeader";
import { ScreenView } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { Avatar, initialsOf } from "@/components/you/Avatar";
import { profileSchema, type ProfileSchema } from "@/components/you/schemas";
import { useUpdateProfile } from "@/hooks/account/useAccount";
import { useSignInMethods } from "@/hooks/auth/useMe";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiMessage, isApiError } from "@/lib/apiMessage";
import { TIME_ZONE } from "@/lib/dates";
import { confirmProvider, confirmWithProvider } from "@/lib/social";
import { useAuth } from "@/stores/auth";
import { useSettings } from "@/stores/settings";
import type { Confirmation } from "@/types/api";

// normalize an email
const clean = (email: string) => email.trim().toLowerCase();
const PROVIDER_NAME = { google: "Google", apple: "Apple" } as const;

// edit profile page
export default function EditProfileScreen() {
  const user = useAuth((s) => s.user);
  const updateProfile = useUpdateProfile();
  const avatar = useSettings((s) => s.avatar);
  const setAvatar = useSettings((s) => s.setAvatar);
  const white = useThemeColor("text-on-dark");
  const green = useThemeColor("brand-green");

  const { control, handleSubmit, formState, setError } = useForm<ProfileSchema>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name ?? "", email: user?.email ?? "", campus: user?.campus ?? "" },
  });
  const [name, email] = useWatch({ control, name: ["name", "email"] });

  const methods = useSignInMethods();
  const hasPassword = methods === undefined || methods.includes("password");
  const provider = methods && !hasPassword ? confirmProvider(methods) : null;
  const emailChanged = !!user && clean(email) !== clean(user.email);
  const [currentPassword, setCurrentPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string>();

  // save the profile
  const onSubmit = async (values: ProfileSchema) => {
    if (!user) return;
    let confirm: Confirmation | undefined;
    if (emailChanged) {
      if (hasPassword) {
        if (!currentPassword) return setPasswordError("Please enter your current password to change your email.");
        confirm = { password: currentPassword };
      } else if (provider) {
        try {
          const fresh = await confirmWithProvider(provider);
          if (!fresh) return;
          confirm = fresh;
        } catch (e) {
          return Alert.alert("Couldn't confirm it's you", apiMessage(e));
        }
      }
    }

    updateProfile.mutate(
      {
        changes: {
          name: values.name,
          campus: values.campus.trim(),
          timezone: TIME_ZONE,
          ...(emailChanged ? { email: values.email } : {}),
        },
        confirm,
      },
      {
        onSuccess: (updated) => {
          if (emailChanged) {
            Alert.alert("Check your inbox", `We sent a confirmation link to ${updated.email}.`);
          }
          router.back();
        },
        onError: (error) => {
          const message = apiMessage(error);
          if (isApiError(error, "EMAIL_IN_USE")) setError("email", { message });
          else if (isApiError(error, "CURRENT_PASSWORD_REQUIRED", "WRONG_PASSWORD", "TOO_MANY_ATTEMPTS"))
            setPasswordError(message);
          else if (isApiError(error, "VALIDATION_FAILED")) setError("name", { message });
          else Alert.alert("Couldn't save your profile", message);
        },
      },
    );
  };

  // submit the form
  const submit = () => handleSubmit(onSubmit)();

  return (
    <ScreenView>
      <CenterHeader
        title="Edit profile"
        tone="soft"
        right={
          formState.isSubmitting || updateProfile.isPending ? (
            <ActivityIndicator color={green} />
          ) : (
            <Text
              onPress={submit}
              accessibilityRole="button"
              suppressHighlighting
              className="font-sans-semibold text-label-m text-brand-green"
            >
              Save
            </Text>
          )
        }
      />

      <View className="items-center gap-2">
        <View>
          <Avatar name={name || user?.name || ""} size={96} />
          <View className="absolute -bottom-0.5 -right-1.5 size-8 items-center justify-center rounded-full bg-brand-green-fill">
            <CameraIcon size={18} color={white} />
          </View>
        </View>
        <View className="flex-row gap-2">
          <Chip
            label="Change photo"
            tone="green"
            onPress={() => {
              setAvatar("lamb");
              Alert.alert("Coming soon", "Uploading your own photo is on its way. For now, Lamb keeps you company.");
            }}
          />
          <Chip
            label={avatar === "lamb" ? `Use initials ${initialsOf(name)}` : "Use Lamb"}
            tone="outline"
            onPress={() => setAvatar(avatar === "lamb" ? "initials" : "lamb")}
          />
        </View>
      </View>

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
            helper={
              emailChanged && provider
                ? `We'll ask you to sign in with ${PROVIDER_NAME[provider]} to confirm, then send a link.`
                : "Changing it sends a confirmation link."
            }
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
          />
        )}
      />

      {emailChanged && hasPassword ? (
        <TextField
          label="Current password"
          value={currentPassword}
          onChangeText={(text) => {
            setCurrentPassword(text);
            setPasswordError(undefined);
          }}
          error={passwordError}
          helper="To keep your account safe when the email changes."
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
        />
      ) : null}

      <TextField
        label="Timezone"
        value={TIME_ZONE}
        editable={false}
        helper="Reminders and streak days follow your phone's time zone."
      />

      <Controller
        control={control}
        name="campus"
        render={({ field }) => (
          <TextField
            label="Church campus (optional)"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            placeholder="e.g. CCI Lekki"
            returnKeyType="done"
            onSubmitEditing={submit}
          />
        )}
      />
    </ScreenView>
  );
}

// small pill button
function Chip({ label, tone, onPress }: { label: string; tone: "green" | "outline"; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className={`rounded-full px-md py-[7px] active:opacity-70 ${
        tone === "green" ? "bg-chip-green-bg" : "border-[1.5px] border-border-default bg-bg-card"
      }`}
    >
      <Text
        className={`font-sans-semibold text-[13px] ${
          tone === "green" ? "text-chip-green-text" : "text-text-primary"
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
