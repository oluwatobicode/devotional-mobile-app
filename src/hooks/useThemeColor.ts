import { colors } from "@/theme/colors";
import { useColorScheme } from "nativewind";

export function useThemeColor(token: keyof typeof colors) {
  const { colorScheme } = useColorScheme();
  return colors[token][colorScheme ?? "light"];
}
