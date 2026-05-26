import { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { Screen } from '../../components/Screen';
import { ActionTile } from '../../components/ui/ActionTile';
import { StatCard } from '../../components/ui/StatCard';
import { useAuth } from '../../context/AuthContext';
import { getDeviceCounts } from '../../services/devices';
import { getSalesSummary } from '../../services/sales';
import type { MainTabParamList } from '../../navigation/types';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export function HomeScreen() {
  const { shop, profile } = useAuth();
  const navigation = useNavigation<BottomTabNavigationProp<MainTabParamList>>();
  const [inStock, setInStock] = useState(0);
  const [sold, setSold] = useState(0);
  const [todayCount, setTodayCount] = useState(0);
  const [todayTotal, setTodayTotal] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [counts, sales] = await Promise.all([
      getDeviceCounts(),
      getSalesSummary(),
    ]);
    setInStock(counts.inStock);
    setSold(counts.sold);
    setTodayCount(sales.todayCount);
    setTodayTotal(sales.todayTotal);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load().catch(console.error);
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  };

  const firstName = profile?.full_name?.split(' ')[0] ?? 'there';
  const insets = useSafeAreaInsets();

  return (
    <Screen scroll refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />} padded={false}>
      <View style={[styles.hero, { paddingTop: insets.top + spacing.lg }]}>
        <Text style={styles.greeting}>Hello, {firstName}</Text>
        <Text style={styles.shopName}>{shop?.name ?? 'Your shop'}</Text>
      </View>

      <View style={styles.body}>
        <View style={styles.grid}>
          <StatCard label="In stock" value={String(inStock)} tint={colors.primary} soft={colors.primarySoft} />
          <StatCard label="Sold" value={String(sold)} tint={colors.success} soft={colors.successSoft} />
          <StatCard label="Today" value={String(todayCount)} tint={colors.warning} soft={colors.warningSoft} />
          <StatCard
            label="Rs today"
            value={todayTotal.toLocaleString('en-PK')}
            tint={colors.text}
            soft={colors.surfaceMuted}
          />
        </View>

        <Text style={styles.section}>Quick actions</Text>
        <ActionTile
          icon="📱"
          title="Add mobile"
          accent={colors.primarySoft}
          onPress={() => navigation.navigate('Mobiles', { screen: 'AddDevice' })}
        />
        <ActionTile
          icon="💰"
          title="Record sale"
          accent={colors.successSoft}
          onPress={() => navigation.navigate('Sales', { screen: 'RecordSale', params: {} })}
        />
        <ActionTile
          icon="📋"
          title="Inventory"
          accent={colors.warningSoft}
          onPress={() => navigation.navigate('Mobiles', { screen: 'MobilesList' })}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.hero,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  greeting: { fontSize: 15, color: '#94a3b8', fontWeight: '500' },
  shopName: { fontSize: 26, fontWeight: '800', color: colors.heroText, marginTop: 4 },
  body: { paddingHorizontal: spacing.lg, marginTop: -spacing.xl },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginBottom: spacing.xl },
  section: { ...typography.label, marginBottom: spacing.md },
});
