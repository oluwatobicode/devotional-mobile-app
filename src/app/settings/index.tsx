import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { BellIcon } from "@solar-icons/react-native/linear/bell";
import { BookIcon } from "@solar-icons/react-native/linear/book";
import { KeyMinimalistic2Icon } from "@solar-icons/react-native/linear/key-minimalistic-2";
import { LetterIcon } from "@solar-icons/react-native/linear/letter";
import { ListCheckIcon } from "@solar-icons/react-native/linear/list-check";
import { LockIcon } from "@solar-icons/react-native/linear/lock";
import { Logout2Icon } from "@solar-icons/react-native/linear/logout-2";
import { MoonStarsIcon } from "@solar-icons/react-native/linear/moon-stars";
import { SettingsIcon } from "@solar-icons/react-native/linear/settings";
import { ShieldCheckIcon } from "@solar-icons/react-native/linear/shield-check";
import { StopwatchIcon } from "@solar-icons/react-native/linear/stopwatch";
import { StarsIcon } from "@solar-icons/react-native/linear/stars";
import { SunIcon } from "@solar-icons/react-native/linear/sun";
import { UserIcon } from "@solar-icons/react-native/linear/user";
import { router } from "expo-router";
import { Alert, Pressable, Text, View } from "react-native";

import { CenterHeader } from "@/components/CenterHeader";
import { ScreenView } from "@/components/Screen";
import { SettingRow } from "@/components/SettingRow";
import { LinkRow, RowGroup } from "@/components/you/LinkRow";
import { SectionLabel } from "@/components/you/SectionLabel";
import quietTimes from "@/data/quiet-times.json";
import tracks from "@/data/tracks.json";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useSignInMethods } from "@/hooks/auth/useMe";
import { useSignOut } from "@/hooks/auth/useSignOut";
import { useResendVerifyEmail } from "@/hooks/auth/useVerifyEmail";
import { apiMessage } from "@/lib/apiMessage";
import { formatMinutes } from "@/lib/duration";
import { GRACE_DAYS_PER_MONTH } from "@/lib/progress";
import { useAuth } from "@/stores/auth";
import { useBibleVersion } from "@/stores/bible-version";
import { usePrayer } from "@/stores/prayer";
import { usePreferences } from "@/stores/preferences";
import { type ThemeChoice, useSettings } from "@/stores/settings";

const THEMES: { id: ThemeChoice; label: string; icon: typeof SunIcon }[] = [
  { id: "system", label: "System", icon: SettingsIcon },
  { id: "light", label: "Light", icon: SunIcon },
  { id: "dark", label: "Dark", icon: MoonStarsIcon },
];

// settings page
export default function SettingsScreen() {
  const user = useAuth((s) => s.user);
  const methods = useSignInMethods();
  const hasPassword = methods === undefined || methods.includes("password");
  const signOut = useSignOut();
  const resendLink = useResendVerifyEmail();

  // offer a new verify link
  const offerNewLink = () =>
    Alert.alert("Confirm your email", `We'll send a new link to ${user?.email ?? "your email"}.`, [
      { text: "Not now", style: "cancel" },
      {
        text: "Send link",
        onPress: () =>
          resendLink.mutate(undefined, {
            onSuccess: () => Alert.alert("Sent", "Check your inbox and tap the link."),
            onError: (error) => Alert.alert("Couldn't send it", apiMessage(error)),
          }),
      },
    ]);
  const plan = usePreferences((s) => s.tracks);
  const quietTime = usePreferences((s) => s.quietTime);
  const prayerMinutes = usePrayer((s) => s.settings.minutes);
  const theme = useSettings((s) => s.theme);
  const setTheme = useSettings((s) => s.setTheme);
  const notifications = useSettings((s) => s.notifications);
  const personalWord = useSettings((s) => s.personalWord);
  const bibleVersion = useBibleVersion((s) => s.version);
  const setPersonalWord = useSettings((s) => s.setPersonalWord);

  const rose = useThemeColor("accent-rose");

  const planLabel =
    tracks
      .filter((t) => plan.includes(t.id as (typeof plan)[number]))
      .map((t) => t.title.replace(" reading", ""))
      .join(", ") || "None";
  const reminder = quietTimes.find((q) => q.id === quietTime)?.display ?? "";
  const anyNotifications = Object.values(notifications).some(Boolean);

  return (
    <ScreenView>
      <CenterHeader title="Settings" tone="soft" />

      <View className="gap-xs">
        <SectionLabel>Account</SectionLabel>
        <RowGroup>
          <LinkRow
            icon={UserIcon}
            title={user?.name ?? ""}
            description={user?.campus ?? "Edit profile"}
            onPress={() => router.push("/settings/profile")}
            divider
          />
          <LinkRow
            icon={LetterIcon}
            title="Email"
            description={user?.email}
            right={user?.emailVerified ? <LinkedChip /> : <UnverifiedChip />}
            onPress={user?.emailVerified ? undefined : offerNewLink}
            divider={hasPassword}
          />
          {hasPassword ? (
            <LinkRow
              icon={KeyMinimalistic2Icon}
              title="Password"
              value="Change"
              onPress={() => router.push("/settings/password")}
            />
          ) : null}
        </RowGroup>
      </View>

      <View className="gap-xs">
        <SectionLabel>Habits</SectionLabel>
        <RowGroup>
          <LinkRow
            icon={ListCheckIcon}
            title="My tracks"
            value={planLabel}
            onPress={() => router.push("/settings/tracks")}
            divider
          />
          <LinkRow
            icon={BellIcon}
            title="Reminder time"
            value={reminder}
            onPress={() => router.push("/settings/reminder")}
            divider
          />
          <LinkRow
            icon={StopwatchIcon}
            title="Default prayer timer"
            value={formatMinutes(prayerMinutes)}
            onPress={() => router.push("/prayer/settings")}
            divider
          />
          <LinkRow
            icon={ShieldCheckIcon}
            title="Grace days per month"
            value={String(GRACE_DAYS_PER_MONTH)}
            divider
          />
          <LinkRow
            icon={BookIcon}
            title="Bible version"
            value={bibleVersion?.abbreviation ?? "KJV"}
            onPress={() => router.push("/bible/translation")}
            divider
          />
          <LinkRow
            icon={BellIcon}
            title="Notifications"
            value={anyNotifications ? "On" : "Off"}
            onPress={() => router.push("/settings/notifications")}
          />
        </RowGroup>
      </View>

      <View className="gap-xs">
        <SectionLabel>Appearance</SectionLabel>
        <View
          accessibilityRole="radiogroup"
          className="flex-row gap-xs rounded-md border border-border-default bg-bg-card p-xs"
        >
          {THEMES.map((option) => (
            <ThemeOption
              key={option.id}
              {...option}
              selected={theme === option.id}
              onPress={() => setTheme(option.id)}
            />
          ))}
        </View>
      </View>

      <View className="gap-xs">
        <SectionLabel>Privacy</SectionLabel>
        <RowGroup>
          <View className="min-h-[52px] justify-center border-b border-border-default py-2">
            <SettingRow
              icon={StarsIcon}
              title="Personal verse of the day"
              description="Picked from what you've been reading and praying about"
              value={personalWord}
              onValueChange={setPersonalWord}
            />
          </View>
          <LinkRow
            icon={LockIcon}
            title="Privacy"
            description="Your prayer points and notes are encrypted and kept private."
            onPress={() =>
              Alert.alert(
                "Your privacy",
                "Your progress, prayer points and notes are backed up to your Lamba account, so they're on every phone you sign in on. Prayer points, prayer notes and sermon notes are encrypted on our servers and only shown to you. Deleting your account removes all of it for good.",
              )
            }
          />
        </RowGroup>
      </View>

      <Pressable
        onPress={() => signOut.mutate()}
        disabled={signOut.isPending}
        accessibilityRole="button"
        className="flex-row items-center justify-center gap-sm py-sm active:opacity-60"
      >
        <Logout2Icon size={20} color={rose} />
        <Text className="font-sans-semibold text-[15px] text-accent-rose">Sign out</Text>
      </Pressable>

      <View className="items-center pb-sm">
        <Text
          onPress={() => router.push("/settings/delete-account")}
          accessibilityRole="link"
          suppressHighlighting
          className="font-sans-semibold text-[14px] text-accent-rose underline"
        >
          Delete account
        </Text>
      </View>
    </ScreenView>
  );
}

// theme option button
function ThemeOption({
  label,
  icon: Icon,
  selected,
  onPress,
}: {
  label: string;
  icon: typeof SunIcon;
  selected: boolean;
  onPress: () => void;
}) {
  const ink = useThemeColor("text-primary");
  const white = useThemeColor("text-on-dark");

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      className={`flex-1 flex-row items-center justify-center gap-xs rounded-[14px] py-sm active:opacity-80 ${
        selected ? "bg-brand-green-fill" : "bg-transparent"
      }`}
    >
      <Icon size={18} color={selected ? white : ink} />
      <Text
        className={`font-sans-semibold text-label-m ${selected ? "text-text-on-dark" : "text-text-primary"}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

// linked chip
function LinkedChip() {
  const green = useThemeColor("chip-green-text");
  return (
    <View className="flex-row items-center gap-1 rounded-full bg-chip-green-bg px-2 py-[3px]">
      <CheckCircleIcon size={14} color={green} />
      <Text className="font-sans-semibold text-[11px] text-chip-green-text">Verified</Text>
    </View>
  );
}

// unverified chip
function UnverifiedChip() {
  return (
    <View className="rounded-full bg-chip-orange-bg px-2 py-[3px]">
      <Text className="font-sans-semibold text-[11px] text-chip-orange-text">Not verified</Text>
    </View>
  );
}
