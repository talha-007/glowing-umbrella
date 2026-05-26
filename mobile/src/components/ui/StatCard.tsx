import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type Props = {
  label: string;
  value: string;
  tint?: string;
  soft?: string;
};

export function StatCard({ label, value, tint = colors.primary, soft = colors.primarySoft }: Props) {
  return (
    <View style={[styles.card, { backgroundColor: soft }]}>
      <Text style={[styles.value, { color: tint }]} numberOfLines={1}>
        {value}
      </Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '47.5%',
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  value: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  label: { ...typography.caption, marginTop: spacing.xs, color: colors.textSecondary },
});
