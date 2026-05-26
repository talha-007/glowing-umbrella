import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAuth } from '../../context/AuthContext';
import { listDevices } from '../../services/devices';
import { listParties } from '../../services/parties';
import { recordSale } from '../../services/sales';
import type { Device, Party } from '../../types/database';
import type { SalesStackParamList } from '../../navigation/types';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type Props = NativeStackScreenProps<SalesStackParamList, 'RecordSale'>;

export function RecordSaleScreen({ navigation, route }: Props) {
  const preselectedId = route.params?.deviceId;
  const { profile } = useAuth();
  const [devices, setDevices] = useState<Device[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(preselectedId ?? null);
  const [amount, setAmount] = useState('');
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [loading, setLoading] = useState(false);

  useFocusEffect(
    useCallback(() => {
      Promise.all([listDevices({ status: 'in_stock' }), listParties()])
        .then(([d, p]) => {
          setDevices(d);
          setParties(p);
          if (preselectedId) setSelectedId(preselectedId);
        })
        .catch(console.error);
    }, [preselectedId]),
  );

  const pickParty = (party: Party) => {
    setBuyerName(party.name);
    setBuyerPhone(party.phone ?? '');
  };

  const onSubmit = async () => {
    if (!profile?.shop_id || !selectedId || !amount) {
      Alert.alert('Almost done', 'Pick a phone and enter sale amount.');
      return;
    }
    setLoading(true);
    try {
      await recordSale({
        shopId: profile.shop_id,
        deviceId: selectedId,
        amount: Number(amount),
        buyerName,
        buyerPhone,
        paymentMethod,
      });
      Alert.alert('Sale saved', 'Phone marked as sold.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.label}>In stock</Text>
      {devices.length === 0 ? (
        <Card muted>
          <Text style={styles.empty}>No phones in stock.</Text>
        </Card>
      ) : (
        devices.map((d) => (
          <Pressable
            key={d.id}
            style={[styles.pick, selectedId === d.id && styles.pickOn]}
            onPress={() => setSelectedId(d.id)}
          >
            <Text style={styles.pickTitle}>
              {d.brand} {d.model}
            </Text>
            <Text style={styles.pickImei}>{d.device_imeis?.[0]?.imei}</Text>
          </Pressable>
        ))
      )}

      <Card style={styles.form}>
        <Input label="Sale amount (Rs) *" keyboardType="numeric" value={amount} onChangeText={setAmount} />
        {parties.length > 0 ? (
          <>
            <Text style={styles.label}>Pick contact (optional)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.partyScroll}>
              {parties.slice(0, 12).map((p) => (
                <Pressable key={p.id} style={styles.partyChip} onPress={() => pickParty(p)}>
                  <Text style={styles.partyChipText} numberOfLines={1}>
                    {p.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </>
        ) : null}
        <Input label="Buyer name" value={buyerName} onChangeText={setBuyerName} />
        <Input label="Buyer phone" keyboardType="phone-pad" value={buyerPhone} onChangeText={setBuyerPhone} />
        <Input label="Payment" value={paymentMethod} onChangeText={setPaymentMethod} />
      </Card>

      <PrimaryButton title="Complete sale" onPress={onSubmit} loading={loading} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 40 },
  label: { ...typography.label, marginBottom: spacing.sm },
  empty: { ...typography.caption },
  pick: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    borderWidth: 2,
    borderColor: colors.border,
  },
  pickOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  pickTitle: { ...typography.subtitle, fontSize: 15 },
  pickImei: { ...typography.mono, marginTop: 4 },
  form: { marginTop: spacing.lg },
  partyScroll: { marginBottom: spacing.md, maxHeight: 44 },
  partyChip: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    marginRight: spacing.sm,
    maxWidth: 140,
  },
  partyChipText: { color: colors.primary, fontWeight: '600', fontSize: 13 },
});
