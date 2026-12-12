import { TrashBinMinimalisticIcon } from "@solar-icons/react-native/linear/trash-bin-minimalistic";
import { router, useLocalSearchParams } from "expo-router";
import { Alert, Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { CenterHeader } from "@/components/CenterHeader";
import { Chip, RoleChip } from "@/components/circles/Chip";
import { CircleMissing } from "@/components/circles/CircleMissing";
import { MemberAvatar } from "@/components/circles/MemberAvatar";
import { RoleToggle } from "@/components/circles/RoleToggle";
import { useMe } from "@/components/circles/useMe";
import { ScreenView } from "@/components/Screen";
import { useThemeColor } from "@/hooks/useThemeColor";
import { canManage, ME } from "@/lib/circles";
import { useCircle, useCircles } from "@/stores/circles";

// Figma 6.10 · Members & roles
export default function MembersScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circle = useCircle(id);
  const setRole = useCircles((s) => s.setRole);
  const removeMember = useCircles((s) => s.removeMember);
  const me = useMe();
  const rose = useThemeColor("accent-rose");

  if (!circle) return <CircleMissing />;
  const manager = canManage(circle);

  const confirmRemove = (memberId: string, name: string) =>
    Alert.alert(`Remove ${name}?`, `${name} will leave ${circle.name}. They can join again with a new code.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => removeMember(circle.id, memberId) },
    ]);

  return (
    <ScreenView
      footer={
        <Button
          label="Invite more people"
          variant="secondary"
          onPress={() => router.push(`/circles/${circle.id}/invite`)}
        />
      }
    >
      <CenterHeader title="Circle settings" tone="soft" />
      <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
        Members & roles
      </Text>
      <Text className="font-sans text-body-m text-text-secondary">
        Doers do the daily challenge. Supporters cheer, nudge and pray without the challenge.
      </Text>

      <View className="rounded-md bg-bg-card px-md py-1">
        {circle.members.map((m, i) => {
          const isMe = m.id === ME;
          const name = isMe ? `${me.name} (you)` : m.name;
          // Everyone can change their own role; owners and admins can change anyone's.
          const canEdit = isMe || manager;
          const canRemove = manager && !isMe && m.badge !== "owner";
          return (
            <View
              key={m.id}
              className={`min-h-[60px] flex-row items-center gap-sm py-sm ${
                i < circle.members.length - 1 ? "border-b border-border-default" : ""
              }`}
            >
              <MemberAvatar name={name} color={m.color} />
              <View className="flex-1 items-start gap-1">
                <Text numberOfLines={1} className="font-sans-semibold text-label-m text-text-primary">
                  {name}
                </Text>
                {m.badge ? <Chip label={m.badge === "owner" ? "Owner" : "Admin"} tone="blue" /> : null}
              </View>
              {canEdit ? (
                <RoleToggle value={m.role} name={name} onChange={(role) => setRole(circle.id, m.id, role)} />
              ) : (
                <RoleChip role={m.role} />
              )}
              {/* Same width either way, so the toggles line up. */}
              <View className="w-[22px] items-end">
                {canRemove ? (
                  <Pressable
                    onPress={() => confirmRemove(m.id, m.name)}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${m.name}`}
                    className="active:opacity-60"
                  >
                    <TrashBinMinimalisticIcon size={20} color={rose} />
                  </Pressable>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
    </ScreenView>
  );
}
