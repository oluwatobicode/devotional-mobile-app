import { Linking, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { TextLink } from "@/components/TextLink";
import { checkAppStatus, useAppStatus } from "@/lib/app-status";

/** Lamb, title and text near the top; buttons at the bottom. */
function BlockerLayout({
  pose,
  title,
  body,
  children,
  footer,
}: {
  pose: "hello" | "sleepy";
  title: string;
  body: string;
  children?: React.ReactNode;
  footer: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 justify-between bg-bg-app px-[22px]"
      style={{ paddingTop: insets.top + 56, paddingBottom: Math.max(insets.bottom, 24) }}
    >
      <View className="items-center gap-md">
        <Lamb pose={pose} height={200} decorative />
        <Text accessibilityRole="header" className="text-center font-display text-[32px] leading-[35px] text-text-primary">
          {title}
        </Text>
        <Text className="text-center font-sans text-body-m text-text-secondary">{body}</Text>
        {children}
      </View>
      <View className="items-center gap-lg px-[2px]">{footer}</View>
    </View>
  );
}

// Figma 11.20 · Force update
export function ForceUpdateScreen({
  current,
  required,
  storeUrl,
}: {
  current: string;
  required: string;
  storeUrl?: string;
}) {
  return (
    <BlockerLayout
      pose="hello"
      title="Time for an update"
      body="This version of Lamba is too old to sync your streak safely. Update to keep going. It takes about a minute."
      footer={
        <Button label="Update now" onPress={() => storeUrl && Linking.openURL(storeUrl)} disabled={!storeUrl} />
      }
    >
      <View className="rounded-full bg-bg-muted px-3 py-xs">
        <Text className="font-sans-semibold text-caption text-text-secondary">
          Version {current} → {required}
        </Text>
      </View>
    </BlockerLayout>
  );
}

// Figma 11.21 · Maintenance
export function MaintenanceScreen({ message, statusUrl }: { message: string | null; statusUrl?: string }) {
  const checking = useAppStatus((s) => s.checking);

  return (
    <BlockerLayout
      pose="sleepy"
      title="Lamb is getting a trim"
      body={`${message ?? "We're doing some maintenance."} Your streak is paused, not lost, and anything you did offline will sync.`}
      footer={
        <>
          <Button label="Check again" variant="secondary" loading={checking} onPress={() => checkAppStatus()} />
          {statusUrl ? <TextLink size={14} onPress={() => Linking.openURL(statusUrl)}>See status page</TextLink> : null}
        </>
      }
    />
  );
}

/**
 * Used by the root layout: shows the blocker for the current app status, or nothing when
 * the status is "ok". Status comes from `useAppStatus` (src/lib/app-status.ts).
 */
export function AppStatusBlocker() {
  const status = useAppStatus((s) => s.status);

  if (status.kind === "update") return <ForceUpdateScreen {...status} />;
  if (status.kind === "maintenance") return <MaintenanceScreen {...status} />;
  return null;
}
