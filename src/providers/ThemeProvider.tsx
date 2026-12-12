import { useColorScheme, vars } from 'nativewind';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { cssVars } from '@/theme/css-vars';

// Built once: the Light and Dark colour variables as NativeWind styles.
const themes = {
  light: vars(cssVars('light')),
  dark: vars(cssVars('dark')),
};

/**
 * Puts the Light or Dark colour variables on a View that wraps the whole app,
 * so every `bg-…` / `text-…` class below it follows the phone's appearance.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const { colorScheme } = useColorScheme();

  return <View style={[{ flex: 1 }, themes[colorScheme ?? 'light']]}>{children}</View>;
}
