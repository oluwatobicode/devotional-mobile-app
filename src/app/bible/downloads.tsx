import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { DownloadIcon } from "@solar-icons/react-native/linear/download";
import { Text, View } from "react-native";

import { CenterHeader } from "@/components/CenterHeader";
import { ScreenView } from "@/components/Screen";
import { useThemeColor } from "@/hooks/useThemeColor";
import { hasNote, useSermons } from "@/stores/sermons";

/** Size of the KJV text bundled with the app (all 66 books in src/data/kjv). */
const KJV_BYTES = 4_213_098;

/** "4.2 MB", "12 KB". */
function formatSize(bytes: number) {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1000))} KB`;
}

// Figma 3.14 · Downloads
// Shown honestly: the KJV ships inside the app, so it always works offline.
// Other translations and audio come later (with YouVersion), so they can't be downloaded yet.
export default function DownloadsScreen() {
  const notes = useSermons((s) => s.notes);
  const saved = Object.values(notes).filter(hasNote);
  // Rough size of the notes as saved on the phone.
  const notesBytes = saved.length > 0 ? JSON.stringify(saved).length : 0;

  return (
    <ScreenView>
      <CenterHeader title="Settings" tone="soft" />
      <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
        Downloads
      </Text>

      <StorageCard bibleBytes={KJV_BYTES} notesBytes={notesBytes} />

      <Label>Bible text</Label>
      <Group>
        <Row
          title="King James Version"
          description={`${formatSize(KJV_BYTES)} · built in, works offline`}
          right={<Downloaded />}
          divider
        />
        <Row title="New King James Version" description="Coming with YouVersion" right={<Soon />} />
      </Group>

      <Label>Audio chapters</Label>
      <Group>
        <Row
          title="Audio Bible"
          description="Coming soon. For now, tap play in the reader to hear any chapter read aloud, no download needed."
        />
      </Group>

      <Label>Sermon notes</Label>
      <Group>
        <Row
          title={`All notes (${saved.length})`}
          description={saved.length > 0 ? `${formatSize(notesBytes)} · saved on this phone` : "Notes you write on sermons stay on this phone"}
        />
      </Group>
    </ScreenView>
  );
}

function StorageCard({ bibleBytes, notesBytes }: { bibleBytes: number; notesBytes: number }) {
  return (
    <View className="gap-2 rounded-md bg-bg-card px-4 py-md">
      <View className="flex-row items-start justify-between">
        <Text className="font-sans-bold text-heading-s text-text-primary">{formatSize(bibleBytes + notesBytes)} used</Text>
        <Text className="font-sans text-caption text-text-secondary">Everything works offline</Text>
      </View>

      {/* Each part's width follows its size (flex-grow), with a 2px gap between parts. */}
      <View className="flex-row gap-0.5">
        <View className="h-2 rounded-[4px] bg-track-bible" style={{ flexGrow: bibleBytes }} />
        {notesBytes > 0 ? (
          // Notes are tiny next to the Bible, so give them a minimum width to stay visible.
          <View className="h-2 min-w-[10px] rounded-[4px] bg-track-prayer" style={{ flexGrow: notesBytes }} />
        ) : null}
      </View>

      <View className="flex-row flex-wrap gap-3">
        <Legend color="bg-track-bible" label={`Bible text ${formatSize(bibleBytes)}`} />
        {notesBytes > 0 ? <Legend color="bg-track-prayer" label={`Notes ${formatSize(notesBytes)}`} /> : null}
      </View>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View className="flex-row items-center gap-[5px]">
      <View className={`size-2 rounded-full ${color}`} />
      <Text className="font-sans text-caption text-text-secondary">{label}</Text>
    </View>
  );
}

function Label({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" className="font-sans-semibold text-overline uppercase text-text-secondary">
      {children}
    </Text>
  );
}

/** White card that holds rows. */
function Group({ children }: { children: React.ReactNode }) {
  return <View className="rounded-md bg-bg-card px-md py-0.5">{children}</View>;
}

function Row({
  title,
  description,
  right,
  divider = false,
}: {
  title: string;
  description: string;
  right?: React.ReactNode;
  divider?: boolean;
}) {
  return (
    <View className={`flex-row items-center gap-3 py-[11px] ${divider ? "border-b border-border-default" : ""}`}>
      <View className="flex-1 gap-px">
        <Text className="font-sans-semibold text-[15px] leading-[20px] text-text-primary">{title}</Text>
        <Text className="font-sans text-caption text-text-secondary">{description}</Text>
      </View>
      {right}
    </View>
  );
}

/** Green tick for something already on the phone. */
function Downloaded() {
  const green = useThemeColor("brand-green");
  return (
    <View accessible accessibilityLabel="On this phone">
      <CheckCircleIcon size={22} color={green} />
    </View>
  );
}

/** Greyed-out "Get" chip: not available yet. */
function Soon() {
  const secondary = useThemeColor("text-secondary");
  return (
    <View
      accessible
      accessibilityLabel="Not available yet"
      className="flex-row items-center gap-1 rounded-full bg-bg-muted px-3 py-xs"
    >
      <DownloadIcon size={14} color={secondary} />
      <Text className="font-sans-semibold text-caption text-text-secondary">Soon</Text>
    </View>
  );
}
