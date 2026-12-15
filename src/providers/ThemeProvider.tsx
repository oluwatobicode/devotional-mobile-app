import { useColorScheme, vars } from 'nativewind';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { cssVars } from '@/theme/css-vars';

const themes = {
  light: vars(cssVars('light')),
  dark: vars(cssVars('dark')),
};

// apply light or dark colour variables to the app
export function ThemeProvider({ children }: { children: ReactNode }) {
  const { colorScheme } = useColorScheme();

  return <View style={[{ flex: 1 }, themes[colorScheme ?? 'light']]}>{children}</View>;
}
