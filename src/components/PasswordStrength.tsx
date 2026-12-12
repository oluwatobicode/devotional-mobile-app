import { Text, View } from "react-native";

/** 0–4: one point each for length ≥ 8, a number, upper + lower case, a symbol. */
function scorePassword(password: string) {
  let score = 0;
  if (password.length >= 8) score++;
  if (/\d/.test(password)) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return score;
}

// Full class names (not built from pieces) so Tailwind can find them.
const levels = {
  weak: { label: "Weak", bar: "bg-accent-rose", text: "text-accent-rose", bars: 1 },
  fair: { label: "Fair", bar: "bg-track-prayer", text: "text-text-warn", bars: 2 },
  strong: { label: "Strong", bar: "bg-brand-green-fill", text: "text-brand-green", bars: 4 },
};

/** Strength meter under password fields (Figma "Password strength"). Hidden while empty. */
export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;

  const score = scorePassword(password);
  const level = score <= 1 ? levels.weak : score <= 3 ? levels.fair : levels.strong;
  const filled = level === levels.fair ? score : level.bars;

  return (
    <View
      className="h-5 flex-row items-center gap-sm"
      accessibilityLabel={`Password strength: ${level.label}`}
    >
      <View className="flex-1 flex-row gap-xs">
        {[1, 2, 3, 4].map((n) => (
          <View
            key={n}
            className={`h-[5px] flex-1 rounded-[3px] ${n <= filled ? level.bar : "bg-border-default"}`}
          />
        ))}
      </View>
      <Text className={`font-sans-semibold text-[13px] ${level.text}`}>{level.label}</Text>
    </View>
  );
}
