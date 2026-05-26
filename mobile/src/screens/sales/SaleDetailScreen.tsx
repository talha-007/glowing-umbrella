import { useCallback, useState } from 'react';
import { Alert, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card } from '../../components/ui/Card';
import { LoadingView } from '../../components/ui/LoadingView';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAuth } from '../../context/AuthContext';
import { formatSaleReceipt, getSale } from '../../services/sales';
import type { Sale } from '../../types/database';
import type { SalesStackParamList } from '../../navigation/types';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type Props = NativeStackScreenProps<SalesStackParamList, 'SaleDetail'>;

export function SaleDetailScreen({ route }: Props) {
  const { saleId } = route.params;
  const { shop } = useAuth();
  const [sale, setSale] = useState<Sale | null>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      getSale(saleId)
        .then(setSale)
        .finally(() => setLoading(false));
    }, [saleId]),
  );

  const onShare = async () => {
    if (!sale) return;
    try {
      await Share.share({ message: formatSaleReceipt(sale, shop) });
    } catch (e) {
      Alert.alert('Share failed', e instanceof Error ? e.message : 'Try again');
    }
  };

  if (loading) return <LoadingView />;
  if (!sale) return <LoadingView message="Sale not found" />;

  const device = sale.devices;
  const purchase = device?.purchase_price != null ? Number(device.purchase_price) : null;
  const profit = purchase != null ? Number(sale.amount) - purchase : null;

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Card>
        <Text style={styles.title}>
          {device?.brand} {device?.model}
        </Text>
        <Text style={styles.amount}>Rs {Number(sale.amount).toLocaleString('en-PK')}</Text>
        {profit != null ? (
          <Text style={[styles.profit, profit >= 0 ? styles.profitUp : styles.profitDown]}>
            Profit: Rs {profit.toLocaleString('en-PK')}
          </Text>
        ) : null}
        <Text style={styles.meta}>
          {new Date(sale.sold_at).toLocaleString('en-PK', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Text>
      </Card>

      <Card style={styles.gap}>
        <Row label="IMEI" value={device?.device_imeis?.map((i) => i.imei).join(' · ') ?? '—'} mono />
        <Row label="Payment" value={sale.payment_method ?? '—'} />
        <Row label="Buyer" value={sale.parties?.name ?? '—'} />
        <Row label="Buyer phone" value={sale.parties?.phone ?? '—'} />
        {sale.notes ? <Row label="Notes" value={sale.notes} /> : null}
      </Card>

      <PrimaryButton title="Share receipt" onPress={onShare} />
    </ScrollView>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, mono && typography.mono]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 40 },
  title: { ...typography.subtitle, fontSize: 18 },
  amount: { fontSize: 28, fontWeight: '800', color: colors.success, marginTop: spacing.sm },
  profit: { ...typography.caption, marginTop: spacing.xs, fontWeight: '700' },
  profitUp: { color: colors.success },
  profitDown: { color: colors.danger },
  meta: { ...typography.caption, marginTop: spacing.md },
  gap: { marginTop: spacing.md },
  row: { marginBottom: spacing.md },
  rowLabel: { ...typography.caption, marginBottom: 2 },
  rowValue: { ...typography.subtitle, fontSize: 15 },
});
