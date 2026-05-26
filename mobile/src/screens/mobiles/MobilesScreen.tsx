import { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppHeader } from '../../components/ui/AppHeader';
import { ChipFilter } from '../../components/ui/ChipFilter';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { LoadingView } from '../../components/ui/LoadingView';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { listDevices } from '../../services/devices';
import type { Device } from '../../types/database';
import type { MobilesStackParamList } from '../../navigation/types';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export function MobilesScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<MobilesStackParamList>>();
  const [devices, setDevices] = useState<Device[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'in_stock' | 'sold'>('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const status =
        filter === 'all' ? undefined : filter === 'in_stock' ? 'in_stock' : 'sold';
      setDevices(await listDevices({ status, search }));
    } finally {
      setLoading(false);
    }
  }, [filter, search]);

  useFocusEffect(
    useCallback(() => {
      load().catch(console.error);
    }, [load]),
  );

  useEffect(() => {
    const t = setTimeout(() => load().catch(console.error), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    load().catch(console.error);
  }, [filter]);

  return (
    <View style={styles.root}>
      <AppHeader
        title="Mobiles"
        subtitle={`${devices.length} phones`}
        right={
          <Pressable style={styles.addBtn} onPress={() => navigation.navigate('AddDevice')}>
            <Text style={styles.addBtnText}>+ Add</Text>
          </Pressable>
        }
      />

      <View style={styles.content}>
        <ChipFilter
          options={[
            { key: 'all', label: 'All' },
            { key: 'in_stock', label: 'In stock' },
            { key: 'sold', label: 'Sold' },
          ]}
          value={filter}
          onChange={setFilter}
        />
        <Input
          placeholder="Search…"
          value={search}
          onChangeText={setSearch}
          style={styles.searchOnly}
        />

        {loading ? (
          <LoadingView />
        ) : (
          <FlatList
            data={devices}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
            <EmptyState
              title="No mobiles"
              message="Add your first phone."
              actionLabel="Add"
              onAction={() => navigation.navigate('AddDevice')}
            />
            }
            renderItem={({ item }) => (
              <Pressable
                style={styles.card}
                onPress={() =>
                  navigation.navigate('DeviceDetail', { deviceId: item.id })
                }
              >
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {item.brand} {item.model}
                  </Text>
                  <StatusBadge status={item.status} />
                </View>
                <Text style={styles.imei} numberOfLines={1}>
                  {item.device_imeis?.map((i) => i.imei).join(' · ') || 'No IMEI'}
                </Text>
                {item.purchase_price != null && item.status === 'in_stock' ? (
                  <Text style={styles.price}>
                    Cost Rs {Number(item.purchase_price).toLocaleString('en-PK')}
                  </Text>
                ) : null}
                {item.status === 'sold' && item.sale_price != null ? (
                  <Text style={styles.soldPrice}>
                    Sold Rs {Number(item.sale_price).toLocaleString('en-PK')}
                  </Text>
                ) : null}
              </Pressable>
            )}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { flex: 1, paddingHorizontal: spacing.lg },
  addBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.pill,
  },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  searchOnly: { marginBottom: spacing.md },
  list: { paddingBottom: 120, flexGrow: 1 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { ...typography.subtitle, flex: 1 },
  imei: { ...typography.mono, marginTop: spacing.sm },
  price: { ...typography.caption, marginTop: spacing.xs, color: colors.textSecondary },
  soldPrice: { ...typography.caption, marginTop: spacing.xs, color: colors.success, fontWeight: '600' },
});
