import { TextStyle } from 'react-native';
import { colors } from './colors';

export const typography = {
  hero: { fontSize: 28, fontWeight: '800' as const, color: colors.text, letterSpacing: -0.5 },
  title: { fontSize: 22, fontWeight: '800' as const, color: colors.text },
  subtitle: { fontSize: 15, fontWeight: '600' as const, color: colors.textSecondary },
  body: { fontSize: 15, fontWeight: '400' as const, color: colors.text, lineHeight: 22 },
  caption: { fontSize: 13, fontWeight: '500' as const, color: colors.textMuted },
  label: { fontSize: 12, fontWeight: '600' as const, color: colors.textMuted, textTransform: 'uppercase' as const, letterSpacing: 0.6 },
  mono: { fontSize: 13, fontWeight: '500' as const, color: colors.textSecondary, fontFamily: 'monospace' as const },
} satisfies Record<string, TextStyle>;
