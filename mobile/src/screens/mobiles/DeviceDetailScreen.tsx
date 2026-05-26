import { useCallback, useState } from 'react';

import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useFocusEffect, useNavigation } from '@react-navigation/native';

import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { DevicePhotoGallery } from '../../components/DevicePhotoGallery';

import { Card } from '../../components/ui/Card';

import { LoadingView } from '../../components/ui/LoadingView';

import { PrimaryButton } from '../../components/PrimaryButton';

import { StatusBadge } from '../../components/ui/StatusBadge';

import { useAuth } from '../../context/AuthContext';

import { getDevice } from '../../services/devices';

import { getLatestPtaCheck, ptaStatusLabel, type PtaStatus } from '../../services/pta';

import { getSaleForDevice } from '../../services/sales';

import type { Device, Sale } from '../../types/database';

import type { MobilesStackParamList } from '../../navigation/types';

import { colors } from '../../theme/colors';

import { spacing } from '../../theme/spacing';

import { typography } from '../../theme/typography';



type Props = NativeStackScreenProps<MobilesStackParamList, 'DeviceDetail'>;



export function DeviceDetailScreen({ route, navigation }: Props) {

  const { deviceId } = route.params;

  const { profile } = useAuth();

  const rootNav = useNavigation();

  const [device, setDevice] = useState<Device | null>(null);

  const [sale, setSale] = useState<Sale | null>(null);

  const [ptaStatus, setPtaStatus] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);



  const load = useCallback(async () => {

    setLoading(true);

    try {

      const d = await getDevice(deviceId);

      setDevice(d);

      const imei = d?.device_imeis?.[0]?.imei;

      if (imei) {

        const check = await getLatestPtaCheck(imei);

        setPtaStatus(check?.status ?? null);

      }

      if (d?.status === 'sold') {

        setSale(await getSaleForDevice(deviceId));

      } else {

        setSale(null);

      }

    } finally {

      setLoading(false);

    }

  }, [deviceId]);



  useFocusEffect(

    useCallback(() => {

      load().catch(console.error);

    }, [load]),

  );



  if (loading) return <LoadingView />;

  if (!device || !profile?.shop_id) {

    return <LoadingView message="Device not found" />;

  }



  const primaryImei = device.device_imeis?.[0]?.imei;

  const purchase = device.purchase_price != null ? Number(device.purchase_price) : null;

  const saleAmount = sale ? Number(sale.amount) : device.sale_price != null ? Number(device.sale_price) : null;

  const profit = purchase != null && saleAmount != null ? saleAmount - purchase : null;



  return (

    <ScrollView style={styles.root} contentContainerStyle={styles.content}>

      <Card>

        <View style={styles.titleRow}>

          <Text style={styles.title}>

            {device.brand} {device.model}

          </Text>

          <StatusBadge status={device.status} />

        </View>

        {device.color ? <Text style={styles.meta}>Color: {device.color}</Text> : null}

        {device.condition ? <Text style={styles.meta}>Condition: {device.condition}</Text> : null}

        {device.device_imeis?.map((i) => (

          <Text key={i.slot} style={styles.imei}>

            IMEI {i.slot}: {i.imei}

          </Text>

        ))}

        {ptaStatus ? (

          <Text style={styles.pta}>PTA: {ptaStatusLabel(ptaStatus as PtaStatus)}</Text>

        ) : null}

        {purchase != null ? (

          <Text style={styles.meta}>Purchase: Rs {purchase.toLocaleString('en-PK')}</Text>

        ) : null}

        {saleAmount != null ? (

          <Text style={styles.salePrice}>Sold for: Rs {saleAmount.toLocaleString('en-PK')}</Text>

        ) : null}

        {profit != null ? (

          <Text style={[styles.profit, profit >= 0 ? styles.profitUp : styles.profitDown]}>

            Profit: Rs {profit.toLocaleString('en-PK')}

          </Text>

        ) : null}

        {device.notes ? <Text style={styles.meta}>Notes: {device.notes}</Text> : null}

      </Card>



      {sale ? (

        <Pressable

          style={styles.saleCard}

          onPress={() =>

            rootNav.getParent()?.navigate('Sales', {

              screen: 'SaleDetail',

              params: { saleId: sale.id },

            })

          }

        >

          <Text style={styles.saleCardTitle}>Sale</Text>

          <Text style={styles.saleCardMeta}>

            {new Date(sale.sold_at).toLocaleDateString('en-PK')}

            {sale.parties?.name ? ` · ${sale.parties.name}` : ''}

          </Text>

          <Text style={styles.saleCardLink}>Receipt →</Text>

        </Pressable>

      ) : null}



      <View style={styles.actions}>

        <PrimaryButton

          title="Edit"

          variant="secondary"

          size="md"

          onPress={() => navigation.navigate('EditDevice', { deviceId: device.id })}

        />

        {primaryImei ? (

          <PrimaryButton

            title="PTA check"

            variant="secondary"

            size="md"

            onPress={() =>

              navigation.navigate('PtaCheck', { imei: primaryImei, deviceId: device.id })

            }

          />

        ) : null}

        {device.status === 'in_stock' ? (

          <PrimaryButton

            title="Record sale"

            size="md"

            onPress={() => {

              rootNav.getParent()?.navigate('Sales', {

                screen: 'RecordSale',

                params: { deviceId: device.id },

              });

            }}

          />

        ) : null}

      </View>



      <Text style={styles.section}>Photos</Text>

      <DevicePhotoGallery shopId={profile.shop_id} deviceId={device.id} />

    </ScrollView>

  );

}



const styles = StyleSheet.create({

  root: { flex: 1, backgroundColor: colors.bg },

  content: { padding: spacing.lg, paddingBottom: 40 },

  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },

  title: { ...typography.title, fontSize: 20, flex: 1 },

  meta: { ...typography.caption, marginTop: spacing.sm },

  imei: { ...typography.mono, marginTop: spacing.sm },

  pta: { ...typography.caption, marginTop: spacing.md, color: colors.primary, fontWeight: '600' },

  salePrice: { ...typography.subtitle, marginTop: spacing.md, color: colors.success },

  profit: { ...typography.caption, marginTop: spacing.xs, fontWeight: '700' },

  profitUp: { color: colors.success },

  profitDown: { color: colors.danger },

  saleCard: {

    backgroundColor: colors.successSoft,

    borderRadius: 12,

    padding: spacing.lg,

    marginTop: spacing.md,

    borderWidth: 1,

    borderColor: colors.borderLight,

  },

  saleCardTitle: { ...typography.subtitle, color: colors.success },

  saleCardMeta: { ...typography.caption, marginTop: 4 },

  saleCardLink: { ...typography.caption, color: colors.primary, fontWeight: '700', marginTop: spacing.sm },

  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginVertical: spacing.lg },

  section: { ...typography.label, marginBottom: spacing.sm },

});

