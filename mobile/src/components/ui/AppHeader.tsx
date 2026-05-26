import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type Props = {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  dark?: boolean;
};

export function AppHeader({ title, subtitle, right, dark }: Props) {
  const insets = useSafeAreaInsets();
  const isDark = dark ?? true;

  return (
    <View
      style={[
        styles.wrap,
        { paddingTop: insets.top + spacing.md },
        isDark ? styles.dark : styles.light,
      ]}
    >
      <View style={styles.row}>
        <View style={styles.textCol}>
          <Text style={[styles.title, isDark && styles.titleDark]}>{title}</Text>
          {subtitle ? (
            <Text style={[styles.subtitle, isDark && styles.subtitleDark]}>{subtitle}</Text>
          ) : null}
        </View>
        {right}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  dark: {
    backgroundColor: colors.hero,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  light: {
    backgroundColor: colors.bg,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  textCol: { flex: 1 },
  title: { ...typography.title, fontSize: 26 },
  titleDark: { color: colors.heroText },
  subtitle: { ...typography.caption, marginTop: 4, fontSize: 14 },
  subtitleDark: { color: '#94a3b8' },
});
