import { BellIcon } from "@solar-icons/react-native/linear/bell";
import { CopyIcon } from "@solar-icons/react-native/linear/copy";
import { GpsIcon } from "@solar-icons/react-native/linear/gps";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import { KeyMinimalistic2Icon } from "@solar-icons/react-native/linear/key-minimalistic-2";
import { Logout2Icon } from "@solar-icons/react-native/linear/logout-2";
import { PenNewSquareIcon } from "@solar-icons/react-native/linear/pen-new-square";
import { TrashBinMinimalisticIcon } from "@solar-icons/react-native/linear/trash-bin-minimalistic";
import { UsersGroupRoundedIcon } from "@solar-icons/react-native/linear/users-group-rounded";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, Switch, Text, View } from "react-native";

import { CenterHeader } from "@/components/CenterHeader";
import { CircleMissing } from "@/components/circles/CircleMissing";
import { ScreenView } from "@/components/Screen";
import { LinkRow, RowGroup } from "@/components/you/LinkRow";
import { SectionLabel } from "@/components/you/SectionLabel";
import { useThemeColor } from "@/hooks/useThemeColor";
import { type CircleNotify, inviteDaysLeft, isOwner, roleCounts } from "@/lib/circles";
import { useCircle, useCircles } from "@/stores/circles";

// Figma 6.9 · Circle settings
export default function CircleSettingsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circle = useCircle(id);
  const setNotify = useCircles((s) => s.setNotify);
  const [copied, setCopied] = useState(false);
  const ink = useThemeColor("text-primary");
  const green = useThemeColor("brand-green");

  if (!circle) return <CircleMissing />;

  const owner = isOwner(circle);
  const isChurch = circle.type === "church";
  const { doers, supporters } = roleCounts(circle);
  const daysLeft = inviteDaysLeft(circle);

  const copyCode = async () => {
    await Clipboard.setStringAsync(circle.inviteCode);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopied(true);
  };

  const toggle = (key: keyof CircleNotify) => (value: boolean) => setNotify(circle.id, key, value);

  return (
    <ScreenView>
      <CenterHeader title={circle.name} tone="soft" />
      <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
        Circle settings
      </Text>

      <View className="gap-xs">
        <SectionLabel>General</SectionLabel>
        <RowGroup>
          <LinkRow
            icon={PenNewSquareIcon}
            title="Name"
            description={circle.name}
            onPress={owner ? () => router.push(`/circles/${circle.id}/rename`) : undefined}
            divider
          />
          <LinkRow
            icon={GpsIcon}
            title="Challenge"
            description={
              circle.challenge
                ? `${circle.challenge.label} · ${circle.challenge.rule}${owner ? " · change" : ""}`
                : "No challenge yet"
            }
            onPress={owner ? () => router.push(`/circles/${circle.id}/challenge`) : undefined}
            divider
          />
          <LinkRow
            icon={KeyMinimalistic2Icon}
            title="Invite code"
            description={
              copied
                ? `${circle.inviteCode} · copied!`
                : `${circle.inviteCode} · expires in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}`
            }
            right={
              <Pressable
                onPress={copyCode}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Copy invite code"
                className="active:opacity-60"
              >
                <CopyIcon size={20} color={copied ? green : ink} />
              </Pressable>
            }
          />
        </RowGroup>
      </View>

      {/* Church-wide circles show totals only, so there is no member list to manage. */}
      {isChurch ? null : (
        <View className="gap-xs">
          <SectionLabel>People</SectionLabel>
          <RowGroup>
            <LinkRow
              icon={UsersGroupRoundedIcon}
              title="Members & roles"
              description={`${circle.members.length} members · ${doers} ${doers === 1 ? "Doer" : "Doers"}, ${supporters} ${
                supporters === 1 ? "Supporter" : "Supporters"
              }`}
              onPress={() => router.push(`/circles/${circle.id}/members`)}
            />
          </RowGroup>
        </View>
      )}

      <View className="gap-xs">
        <SectionLabel>Notifications</SectionLabel>
        <RowGroup>
          <ToggleRow icon={BellIcon} title="When someone finishes" value={circle.notify.finishes} onChange={toggle("finishes")} divider />
          <ToggleRow icon={HandHeartIcon} title="Nudges and stand in the gap" value={circle.notify.nudges} onChange={toggle("nudges")} divider />
          <ToggleRow icon={BellIcon} title="Evening board summary · 9 PM" value={circle.notify.evening} onChange={toggle("evening")} />
        </RowGroup>
      </View>

      <RowGroup>
        <DangerRow
          icon={Logout2Icon}
          title="Leave circle"
          onPress={() => router.push(`/circles/${circle.id}/leave`)}
          divider={owner}
        />
        {owner ? (
          <DangerRow
            icon={TrashBinMinimalisticIcon}
            title="Delete circle"
            description="Only you can do this, you own the circle"
            onPress={() => router.push(`/circles/${circle.id}/delete`)}
          />
        ) : null}
      </RowGroup>
    </ScreenView>
  );
}

type IconType = React.ComponentType<{ size?: number; color?: string }>;

function ToggleRow({
  icon: Icon,
  title,
  value,
  onChange,
  divider,
}: {
  icon: IconType;
  title: string;
  value: boolean;
  onChange: (v: boolean) => void;
  divider?: boolean;
}) {
  const ink = useThemeColor("text-primary");
  const off = useThemeColor("border-default");
  const on = useThemeColor("brand-green-fill");
  const thumb = useThemeColor("bg-card");

  return (
    <View className={`min-h-[52px] flex-row items-center gap-3 py-2 ${divider ? "border-b border-border-default" : ""}`}>
      <Icon size={22} color={ink} />
      <Text className="flex-1 font-sans-semibold text-[15px] text-text-primary">{title}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: off, true: on }}
        ios_backgroundColor={off}
        thumbColor={thumb}
        accessibilityLabel={title}
      />
    </View>
  );
}

function DangerRow({
  icon: Icon,
  title,
  description,
  onPress,
  divider,
}: {
  icon: IconType;
  title: string;
  description?: string;
  onPress: () => void;
  divider?: boolean;
}) {
  const rose = useThemeColor("accent-rose");

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className={`min-h-[52px] flex-row items-center gap-3 py-2 active:opacity-70 ${
        divider ? "border-b border-border-default" : ""
      }`}
    >
      <Icon size={22} color={rose} />
      <View className="flex-1 gap-px">
        <Text className="font-sans-semibold text-[15px] text-accent-rose">{title}</Text>
        {description ? <Text className="font-sans text-caption text-text-secondary">{description}</Text> : null}
      </View>
    </Pressable>
  );
}
