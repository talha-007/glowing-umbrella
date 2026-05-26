import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppHeader } from '../../components/ui/AppHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingView } from '../../components/ui/LoadingView';
import { listRecentSales } from '../../services/sales';
import type { Sale } from '../../types/database';
import type { SalesStackParamList } from '../../navigation/types';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export function SalesScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<SalesStackParamList>>();
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSales(await listRecentSales());
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load().catch(console.error);
    }, [load]),
  );

  return (
    <View style={styles.root}>
      <AppHeader
        title="Sales"
        subtitle="Recent"
        right={
          <Pressable
            style={styles.addBtn}
            onPress={() => navigation.navigate('RecordSale', {})}
          >
            <Text style={styles.addBtnText}>+ Sell</Text>
          </Pressable>
        }
      />

      {loading ? (
        <LoadingView />
      ) : (
        <FlatList
          data={sales}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              icon="💰"
              title="No sales"
              message="Record your first sale."
              actionLabel="Sell"
              onAction={() => navigation.navigate('RecordSale', {})}
            />
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() => navigation.navigate('SaleDetail', { saleId: item.id })}
            >
              <Text style={styles.cardTitle}>
                {item.devices?.brand} {item.devices?.model}
              </Text>
              <Text style={styles.amount}>
                Rs {Number(item.amount).toLocaleString('en-PK')}
              </Text>
              <Text style={styles.meta}>
                {new Date(item.sold_at).toLocaleString('en-PK', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
                {item.parties?.name ? ` · ${item.parties.name}` : ''}
              </Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  addBtn: {
    backgroundColor: colors.success,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.pill,
  },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  list: { padding: spacing.lg, paddingBottom: 120 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  cardTitle: { ...typography.subtitle },
  amount: { fontSize: 22, fontWeight: '800', color: colors.success, marginTop: spacing.xs },
  meta: { ...typography.caption, marginTop: spacing.sm },
});
