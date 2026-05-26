import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAuth } from '../../context/AuthContext';
import { imeiError } from '../../lib/imei';
import { createDevice, findImeiInShop } from '../../services/devices';
import type { MobilesStackParamList } from '../../navigation/types';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type Props = NativeStackScreenProps<MobilesStackParamList, 'AddDevice'>;

export function AddDeviceScreen({ navigation }: Props) {
  const { profile } = useAuth();
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [imei1, setImei1] = useState('');
  const [imei2, setImei2] = useState('');
  const [color, setColor] = useState('');
  const [condition, setCondition] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [loading, setLoading] = useState(false);

  const onSave = async () => {
    if (!profile?.shop_id || !brand.trim() || !model.trim()) {
      Alert.alert('Check form', 'Brand and model are required.');
      return;
    }
    const err1 = imeiError(imei1);
    if (err1) {
      Alert.alert('IMEI 1', err1);
      return;
    }
    if (imei2) {
      const err2 = imeiError(imei2);
      if (err2) {
        Alert.alert('IMEI 2', err2);
        return;
      }
      if (imei2 === imei1) {
        Alert.alert('Duplicate', 'IMEI 1 and IMEI 2 cannot be the same.');
        return;
      }
    }
    setLoading(true);
    try {
      for (const imei of [imei1, imei2].filter(Boolean)) {
        const dup = await findImeiInShop(imei);
        if (dup) {
          Alert.alert('Duplicate IMEI', `${imei} is already registered as ${dup.brand} ${dup.model}.`);
          return;
        }
      }
      const device = await createDevice({
        shopId: profile.shop_id,
        brand,
        model,
        imei1,
        imei2: imei2 || undefined,
        color,
        condition,
        purchasePrice: purchasePrice ? Number(purchasePrice) : undefined,
      });
      navigation.replace('DeviceDetail', { deviceId: device.id });
    } catch (e) {
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Card>
        <Input label="Brand *" placeholder="Samsung, iPhone…" value={brand} onChangeText={setBrand} />
        <Input label="Model *" placeholder="A54, 13 Pro…" value={model} onChangeText={setModel} />
        <Input
          label="IMEI 1 *"
          placeholder="15 digits"
          value={imei1}
          onChangeText={(t) => setImei1(t.replace(/\D/g, '').slice(0, 15))}
          keyboardType="number-pad"
          hint={imei1.length > 0 ? `${imei1.length}/15` : undefined}
        />
        <Input
          label="IMEI 2 (optional)"
          placeholder="Dual SIM"
          value={imei2}
          onChangeText={(t) => setImei2(t.replace(/\D/g, '').slice(0, 15))}
          keyboardType="number-pad"
        />
      </Card>

      <Card style={styles.cardGap}>
        <Input label="Color" placeholder="Black, Blue…" value={color} onChangeText={setColor} />
        <Input label="Condition" placeholder="New, Used, Open box…" value={condition} onChangeText={setCondition} />
        <Input
          label="Purchase price (Rs)"
          placeholder="0"
          value={purchasePrice}
          onChangeText={setPurchasePrice}
          keyboardType="numeric"
        />
      </Card>

      <PrimaryButton title="Save & continue" onPress={onSave} loading={loading} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 40 },
  cardGap: { marginTop: spacing.md },
});
