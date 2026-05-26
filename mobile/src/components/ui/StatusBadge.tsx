import { StyleSheet, Text, View } from 'react-native';
import type { DeviceStatus } from '../../types/database';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';

const MAP: Record<DeviceStatus, { label: string; bg: string; fg: string }> = {
  in_stock: { label: 'In stock', bg: colors.successSoft, fg: colors.success },
  sold: { label: 'Sold', bg: colors.primarySoft, fg: colors.primary },
  returned: { label: 'Returned', bg: colors.warningSoft, fg: colors.warning },
};

export function StatusBadge({ status }: { status: DeviceStatus | string }) {
  const cfg = MAP[status as DeviceStatus] ?? {
    label: status,
    bg: colors.surfaceMuted,
    fg: colors.textMuted,
  };
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.text, { color: cfg.fg }]}>{cfg.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  text: { fontSize: 11, fontWeight: '700' },
});
