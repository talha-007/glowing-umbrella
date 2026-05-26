import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAuth } from '../../context/AuthContext';
import { updateProfileName, updateShop } from '../../services/shop';
import type { SettingsStackParamList } from '../../navigation/types';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type Props = NativeStackScreenProps<SettingsStackParamList, 'EditShop'>;

export function EditShopScreen({ navigation }: Props) {
  const { shop, profile, user, refreshProfile } = useAuth();
  const [name, setName] = useState(shop?.name ?? '');
  const [phone, setPhone] = useState(shop?.phone ?? '');
  const [address, setAddress] = useState(shop?.address ?? '');
  const [ownerName, setOwnerName] = useState(profile?.full_name ?? '');
  const [loading, setLoading] = useState(false);

  const onSave = async () => {
    if (!shop?.id || !name.trim()) {
      Alert.alert('Shop name required');
      return;
    }
    setLoading(true);
    try {
      await updateShop(shop.id, { name, phone, address });
      if (user?.id) await updateProfileName(user.id, ownerName);
      await refreshProfile();
      navigation.goBack();
    } catch (e) {
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Card>
        <Input label="Shop name *" value={name} onChangeText={setName} />
        <Input label="Shop phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <Input label="Address" value={address} onChangeText={setAddress} multiline />
        <Input label="Owner name" value={ownerName} onChangeText={setOwnerName} />
      </Card>
      <PrimaryButton title="Save" onPress={onSave} loading={loading} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 40 },
});
