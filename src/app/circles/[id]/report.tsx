import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { SheetView } from "@/components/circles/SheetView";
import { TextField } from "@/components/TextField";
import { type ReportReason, type ReportTarget, useReport } from "@/hooks/circles/useCircleWall";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiMessage, isApiError } from "@/lib/apiMessage";

const REASONS: { id: ReportReason; label: string }[] = [
  { id: "spam", label: "Spam or advertising" },
  { id: "abuse", label: "Abusive or hurtful" },
  { id: "inappropriate", label: "Not appropriate here" },
  { id: "other", label: "Something else" },
];

const TITLES: Record<ReportTarget, string> = {
  testimony: "Report this testimony",
  request: "Report this request",
  circle: "Report this circle",
  user: "Report this person",
};

const GONE = ["TESTIMONY_NOT_FOUND", "REQUEST_NOT_FOUND", "CIRCLE_NOT_FOUND", "MEMBER_NOT_FOUND"];

// report sheet
export default function ReportSheet() {
  const { id, type, target } = useLocalSearchParams<{ id: string; type: ReportTarget; target: string }>();
  const report = useReport(id);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState("");

  // send the report
  const send = () => {
    if (!reason) return;
    report.mutate(
      { targetType: type, targetId: target, reason, note: note.trim() || undefined },
      {
        onSuccess: () => {
          router.back();
          Alert.alert("Reported", "Thanks, our team will take a look.");
        },
        onError: (error) => {
          if (isApiError(error, ...GONE)) router.back();
          Alert.alert("Couldn't send the report", apiMessage(error));
        },
      },
    );
  };

  return (
    <SheetView>
      <Text accessibilityRole="header" className="font-display-bold text-heading-m text-text-primary">
        {TITLES[type] ?? "Report"}
      </Text>
      <Text className="font-sans text-body-m text-text-secondary">
        Only the Lamba team sees reports. Nobody in the circle is told who sent it.
      </Text>

      <View accessibilityRole="radiogroup" className="rounded-md bg-bg-muted px-md py-0.5">
        {REASONS.map((r, i) => (
          <ReasonRow
            key={r.id}
            label={r.label}
            selected={reason === r.id}
            divider={i < REASONS.length - 1}
            onPress={() => setReason(r.id)}
          />
        ))}
      </View>

      <TextField
        label="Anything else? (optional)"
        helper="Only the Lamba team reads this."
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={500}
      />

      <Button label="Send report" onPress={send} disabled={!reason} loading={report.isPending} />
      <Button label="Cancel" variant="secondary" onPress={() => router.back()} />
    </SheetView>
  );
}

// one reason to pick
function ReasonRow({
  label,
  selected,
  divider,
  onPress,
}: {
  label: string;
  selected: boolean;
  divider: boolean;
  onPress: () => void;
}) {
  const green = useThemeColor("brand-green");

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      className={`min-h-[48px] flex-row items-center gap-3 py-2 active:opacity-70 ${
        divider ? "border-b border-border-default" : ""
      }`}
    >
      <Text className="flex-1 font-sans-semibold text-[15px] text-text-primary">{label}</Text>
      {selected ? (
        <CheckCircleIcon size={22} color={green} />
      ) : (
        <View className="size-[22px] rounded-full border-2 border-border-default" />
      )}
    </Pressable>
  );
}
