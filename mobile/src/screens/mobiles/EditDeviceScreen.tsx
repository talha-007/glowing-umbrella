import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { LoadingView } from '../../components/ui/LoadingView';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAuth } from '../../context/AuthContext';
import { imeiError } from '../../lib/imei';
import { findImeiInShop, getDevice, softDeleteDevice, updateDevice, updateDeviceNotes } from '../../services/devices';
import type { MobilesStackParamList } from '../../navigation/types';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type Props = NativeStackScreenProps<MobilesStackParamList, 'EditDevice'>;

export function EditDeviceScreen({ route, navigation }: Props) {
  const { deviceId } = route.params;
  const { profile } = useAuth();
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [imei1, setImei1] = useState('');
  const [imei2, setImei2] = useState('');
  const [color, setColor] = useState('');
  const [condition, setCondition] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'in_stock' | 'sold' | 'returned'>('in_stock');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getDevice(deviceId)
        .then((d) => {
          if (!d) return;
          setBrand(d.brand ?? '');
          setModel(d.model ?? '');
          setImei1(d.device_imeis?.find((i) => i.slot === 1)?.imei ?? d.device_imeis?.[0]?.imei ?? '');
          setImei2(d.device_imeis?.find((i) => i.slot === 2)?.imei ?? '');
          setColor(d.color ?? '');
          setCondition(d.condition ?? '');
          setPurchasePrice(d.purchase_price != null ? String(d.purchase_price) : '');
          setNotes(d.notes ?? '');
          setStatus(d.status);
        })
        .finally(() => setLoading(false));
    }, [deviceId]),
  );

  const validateImeis = async (): Promise<boolean> => {
    const err1 = imeiError(imei1);
    if (err1) {
      Alert.alert('IMEI 1', err1);
      return false;
    }
    if (imei2) {
      const err2 = imeiError(imei2);
      if (err2) {
        Alert.alert('IMEI 2', err2);
        return false;
      }
      if (imei2 === imei1) {
        Alert.alert('Duplicate', 'IMEI 1 and IMEI 2 cannot be the same.');
        return false;
      }
    }
    for (const imei of [imei1, imei2].filter(Boolean)) {
      const dup = await findImeiInShop(imei, deviceId);
      if (dup) {
        Alert.alert(
          'Duplicate IMEI',
          `${imei} is already registered as ${dup.brand} ${dup.model}.`,
        );
        return false;
      }
    }
    return true;
  };

  const onSave = async () => {
    if (!profile?.shop_id || !brand.trim() || !model.trim()) {
      Alert.alert('Check form', 'Brand and model are required.');
      return;
    }
    setSaving(true);
    try {
      if (status === 'in_stock') {
        if (!(await validateImeis())) return;
        await updateDevice(deviceId, profile.shop_id, {
          brand,
          model,
          imei1,
          imei2: imei2 || undefined,
          color,
          condition,
          purchasePrice: purchasePrice ? Number(purchasePrice) : undefined,
          notes,
        });
      } else {
        await updateDeviceNotes(deviceId, notes.trim() || null);
      }
      navigation.goBack();
    } catch (e) {
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again');
    } finally {
      setSaving(false);
    }
  };

  const onDelete = () => {
    Alert.alert('Remove mobile?', 'This hides the phone from inventory. Photos stay in storage.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await softDeleteDevice(deviceId);
            navigation.popToTop();
          } catch (e) {
            Alert.alert('Error', e instanceof Error ? e.message : 'Try again');
          }
        },
      },
    ]);
  };

  if (loading) return <LoadingView />;

  const readOnly = status !== 'in_stock';

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Card>
        <Input label="Brand *" value={brand} onChangeText={setBrand} editable={!readOnly} />
        <Input label="Model *" value={model} onChangeText={setModel} editable={!readOnly} />
        <Input
          label="IMEI 1 *"
          value={imei1}
          onChangeText={(t) => setImei1(t.replace(/\D/g, '').slice(0, 15))}
          keyboardType="number-pad"
          editable={!readOnly}
          hint={!readOnly && imei1 ? `${imei1.length}/15` : undefined}
        />
        <Input
          label="IMEI 2 (optional)"
          value={imei2}
          onChangeText={(t) => setImei2(t.replace(/\D/g, '').slice(0, 15))}
          keyboardType="number-pad"
          editable={!readOnly}
        />
      </Card>

      <Card style={styles.gap}>
        <Input label="Color" value={color} onChangeText={setColor} editable={!readOnly} />
        <Input label="Condition" value={condition} onChangeText={setCondition} editable={!readOnly} />
        <Input
          label="Purchase price (Rs)"
          value={purchasePrice}
          onChangeText={setPurchasePrice}
          keyboardType="numeric"
          editable={!readOnly}
        />
        <Input label="Notes" value={notes} onChangeText={setNotes} multiline />
      </Card>

      <PrimaryButton title="Save changes" onPress={onSave} loading={saving} />
      {status === 'in_stock' ? (
        <PrimaryButton title="Remove from inventory" variant="danger" onPress={onDelete} style={styles.delete} />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 40 },
  gap: { marginTop: spacing.md },
  delete: { marginTop: spacing.md },
});
