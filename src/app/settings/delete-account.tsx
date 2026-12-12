import { FireIcon } from "@solar-icons/react-native/bold/fire";
import { DownloadIcon } from "@solar-icons/react-native/linear/download";
import { NotebookIcon } from "@solar-icons/react-native/linear/notebook";
import { UsersGroupRoundedIcon } from "@solar-icons/react-native/linear/users-group-rounded";
import { router } from "expo-router";
import { Pressable, Share, Text, View } from "react-native";

import { CenterHeader } from "@/components/CenterHeader";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { TextLink } from "@/components/TextLink";
import { DangerButton } from "@/components/you/DangerButton";
import { useStats } from "@/components/you/useStats";
import { useThemeColor } from "@/hooks/useThemeColor";
import { usePrayer } from "@/stores/prayer";

// Figma 8.9 · Delete account · warning
export default function DeleteAccountScreen() {
  const { stats, earned } = useStats();
  const points = usePrayer((s) => s.points);
  const sessions = usePrayer((s) => s.sessions);

  const flame = useThemeColor("deco-flame");
  const purple = useThemeColor("chip-purple-text");
  const blue = useThemeColor("chip-blue-text");
  const green = useThemeColor("chip-green-text");

  // Shares the prayer journal as plain text (Notes, email, WhatsApp…).
  const exportJournal = () => {
    const lines = [
      "My Lamba prayer journal",
      "",
      ...points.map((p) => `• ${p.text}${p.verses.length ? ` (${p.verses.map((v) => v.ref).join(", ")})` : ""}`),
      "",
      ...sessions.map(
        (s) => `${new Date(s.date).toDateString()}: prayed ${s.minutes} min${s.note ? `. ${s.note}` : ""}`,
      ),
    ];
    Share.share({ message: lines.join("\n") });
  };

  return (
    <ScreenView
      footer={
        <>
          <DangerButton label="Continue to delete" onPress={() => router.push("/settings/delete-confirm")} />
          <View className="items-center">
            <TextLink size={14} onPress={() => router.back()}>
              Keep my account
            </TextLink>
          </View>
        </>
      }
    >
      <CenterHeader title="Delete account" tone="soft" />

      <View className="items-center">
        {/* Figma uses "Lamb · Sad"; closest pose we have is "oops". */}
        <Lamb pose="oops" height={120} decorative />
      </View>
      <Text accessibilityRole="header" className="text-center font-display text-display-l text-text-primary">
        Delete your account?
      </Text>
      <Text className="text-center font-sans text-body-m text-text-secondary">
        This removes everything from Lamba. It cannot be undone.
      </Text>

      <View className="rounded-md bg-bg-card px-md py-xs">
        <LossRow
          icon={<FireIcon size={21} color={flame} />}
          box="bg-chip-orange-bg"
          title={`Your ${stats.streak}-day streak and ${earned} ${earned === 1 ? "badge" : "badges"}`}
          detail="Your walk and reading progress"
        />
        <LossRow
          icon={<UsersGroupRoundedIcon size={21} color={purple} />}
          box="bg-chip-purple-bg"
          title="Your circles"
          detail="You'll leave every circle you're in"
        />
        <LossRow
          icon={<NotebookIcon size={21} color={blue} />}
          box="bg-chip-blue-bg"
          title="Your prayer journal"
          detail={`${points.length} prayer points and ${sessions.length} prayer ${sessions.length === 1 ? "session" : "sessions"}`}
        />
      </View>

      <Pressable
        onPress={exportJournal}
        accessibilityRole="button"
        className="flex-row items-center gap-sm rounded-sm bg-chip-green-bg px-md py-sm active:opacity-70"
      >
        <DownloadIcon size={18} color={green} />
        <Text className="flex-1 font-sans-semibold text-[13px] text-chip-green-text">
          Download a copy of my journal first
        </Text>
      </Pressable>
    </ScreenView>
  );
}

function LossRow({ icon, box, title, detail }: { icon: React.ReactNode; box: string; title: string; detail: string }) {
  return (
    <View className="flex-row items-center gap-3 py-sm">
      <View className={`size-10 items-center justify-center rounded-sm ${box}`}>{icon}</View>
      <View className="flex-1 gap-0.5">
        <Text className="font-sans-semibold text-label-m text-text-primary">{title}</Text>
        <Text className="font-sans text-caption text-text-secondary">{detail}</Text>
      </View>
    </View>
  );
}
