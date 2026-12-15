import { colors } from "@/theme/colors";
import { useColorScheme } from "nativewind";

// colour for a token in the current theme
export function useThemeColor(token: keyof typeof colors) {
  const { colorScheme } = useColorScheme();
  return colors[token][colorScheme ?? "light"];
}
