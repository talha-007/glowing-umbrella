import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';

type Props = {
  step: number;
  total: number;
  labels?: string[];
};

export function StepProgress({ step, total, labels }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.track}>
        {Array.from({ length: total }, (_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i <= step && styles.dotActive,
              i < step && styles.dotDone,
            ]}
          />
        ))}
      </View>
      {labels?.[step] ? (
        <Text style={styles.label}>{labels[step]}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.xxl },
  track: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  dot: {
    flex: 1,
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
  },
  dotActive: { backgroundColor: colors.primaryLight },
  dotDone: { backgroundColor: colors.primary },
  label: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
});
