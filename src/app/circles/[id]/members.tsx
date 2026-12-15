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
import { useRemoveMember, useUpdateMember } from "@/hooks/circles/useCircles";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiMessage } from "@/lib/apiMessage";
import { canManage, isOwner, ME, type Member } from "@/lib/circles";
import { useCircle } from "@/stores/circles";

// members page
export default function MembersScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circle = useCircle(id);
  const updateMember = useUpdateMember(id);
  const removeMember = useRemoveMember(id);
  const me = useMe();
  const rose = useThemeColor("accent-rose");

  if (!circle) return <CircleMissing />;
  const manager = canManage(circle);
  const owner = isOwner(circle);
  const failed = (error: unknown) => Alert.alert("Couldn't save that", apiMessage(error));

  // remove a member, then say the code changed
  const remove = (memberId: string) =>
    removeMember.mutate(memberId, {
      onSuccess: () => Alert.alert("Removed", "We made a new invite code so they can't rejoin with the old one."),
      onError: failed,
    });

  // confirm removing a member
  const confirmRemove = (memberId: string, name: string) =>
    Alert.alert(`Remove ${name}?`, `${name} will leave ${circle.name}. They can join again with a new code.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => remove(memberId) },
    ]);

  // make a member an admin or a plain member
  const toggleAdmin = (m: Member) =>
    Alert.alert(
      m.badge === "admin" ? `Take admin from ${m.name}?` : `Make ${m.name} an admin?`,
      "Admins can rename the circle, change the challenge, make new codes and remove members.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: m.badge === "admin" ? "Take admin" : "Make admin",
          onPress: () => updateMember.mutate({ memberId: m.id, badge: m.badge === "admin" ? null : "admin" }, { onError: failed }),
        },
      ],
    );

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
          const canEdit = isMe || manager;
          const canRemove = manager && !isMe && m.badge !== "owner" && (owner || m.badge !== "admin");
          const canBadge = owner && !isMe && m.badge !== "owner";
          return (
            <View
              key={m.id}
              className={`min-h-[60px] flex-row items-center gap-sm py-sm ${
                i < circle.members.length - 1 ? "border-b border-border-default" : ""
              }`}
            >
              <MemberAvatar name={name} color={m.color} />
              <Pressable
                onPress={canBadge ? () => toggleAdmin(m) : undefined}
                disabled={!canBadge}
                accessibilityRole={canBadge ? "button" : undefined}
                accessibilityHint={canBadge ? "Change admin" : undefined}
                className="flex-1 items-start gap-1 active:opacity-70"
              >
                <Text numberOfLines={1} className="font-sans-semibold text-label-m text-text-primary">
                  {name}
                </Text>
                {m.badge ? (
                  <Chip label={m.badge === "owner" ? "Owner" : "Admin"} tone="blue" />
                ) : canBadge ? (
                  <Text className="font-sans text-caption text-text-secondary">Tap to make admin</Text>
                ) : null}
              </Pressable>
              {canEdit ? (
                <RoleToggle value={m.role} name={name} onChange={(role) => updateMember.mutate({ memberId: m.id, role }, { onError: failed })} />
              ) : (
                <RoleChip role={m.role} />
              )}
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
