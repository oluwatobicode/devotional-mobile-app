import { zodResolver } from "@hookform/resolvers/zod";
import { CameraIcon } from "@solar-icons/react-native/linear/camera";
import { router } from "expo-router";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ActivityIndicator, Alert, Pressable, Text, View } from "react-native";

import { CenterHeader } from "@/components/CenterHeader";
import { ScreenView } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { Avatar, initialsOf } from "@/components/you/Avatar";
import { profileSchema, type ProfileSchema } from "@/components/you/schemas";
import { useThemeColor } from "@/hooks/useThemeColor";
import { updateProfile } from "@/lib/api/auth";
import { useAuth } from "@/stores/auth";
import { useSettings } from "@/stores/settings";

// The phone's time zone, e.g. "Africa/Lagos". Streak days follow it.
const TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

// Figma 8.7 · Edit profile
export default function EditProfileScreen() {
  const user = useAuth((s) => s.user);
  const setUser = useAuth((s) => s.setUser);
  const avatar = useSettings((s) => s.avatar);
  const setAvatar = useSettings((s) => s.setAvatar);
  const white = useThemeColor("text-on-dark");
  const green = useThemeColor("brand-green");

  const { control, handleSubmit, formState, setError } = useForm<ProfileSchema>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name ?? "", email: user?.email ?? "", campus: user?.campus ?? "" },
  });
  // useWatch re-renders when the name changes, so the initials update as you type.
  const name = useWatch({ control, name: "name" });

  const onSubmit = async (values: ProfileSchema) => {
    if (!user) return;
    try {
      const updated = await updateProfile(user, values);
      setUser(updated);
      if (updated.email !== user.email) {
        Alert.alert("Check your inbox", `We sent a confirmation link to ${updated.email}.`);
      }
      router.back();
    } catch (e) {
      setError("email", { message: e instanceof Error ? e.message : "Something went wrong" });
    }
  };

  const submit = () => handleSubmit(onSubmit)();

  return (
    <ScreenView>
      <CenterHeader
        title="Edit profile"
        tone="soft"
        right={
          formState.isSubmitting ? (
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
            // There's no photo picker in the app yet, so the Lamb stays the default picture.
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
            helper="Changing it sends a confirmation link."
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
          />
        )}
      />

      {/* Read-only: we use the phone's time zone. */}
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
