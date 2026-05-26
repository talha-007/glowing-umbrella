import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Screen } from '../../components/Screen';
import { ShopLogoPicker } from '../../components/ShopLogoPicker';
import { ActionTile } from '../../components/ui/ActionTile';
import { Card } from '../../components/ui/Card';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAuth } from '../../context/AuthContext';
import type { SettingsStackParamList } from '../../navigation/types';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export function SettingsScreen() {
  const { shop, profile, user, signOut } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<SettingsStackParamList>>();

  const onSignOut = () => {
    Alert.alert('Sign out?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => signOut().catch(console.error) },
    ]);
  };

  return (
    <Screen scroll>
      <Text style={styles.pageTitle}>Settings</Text>

      <Card>
        <Text style={styles.group}>Shop</Text>
        <Row label="Name" value={shop?.name ?? '—'} />
        <Row label="Phone" value={shop?.phone ?? '—'} />
        <Row label="Address" value={shop?.address ?? '—'} />
        <Pressable onPress={() => navigation.navigate('EditShop')} style={styles.editLink}>
          <Text style={styles.editLinkText}>Edit →</Text>
        </Pressable>
      </Card>

      <Card style={styles.gap}>
        <Text style={styles.group}>Account</Text>
        <Row label="Owner" value={profile?.full_name ?? '—'} />
        <Row label="Email" value={user?.email ?? '—'} />
      </Card>

      <ActionTile
        icon="👤"
        title="Contacts"
        accent={colors.primarySoft}
        onPress={() => navigation.navigate('Parties')}
      />

      {shop?.id ? (
        <View style={styles.gap}>
          <ShopLogoPicker shopId={shop.id} currentLogoPath={shop.logo_path} />
        </View>
      ) : null}

      <PrimaryButton title="Sign out" variant="danger" onPress={onSignOut} style={styles.signOut} />
      <Text style={styles.version}>HMS</Text>
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pageTitle: { ...typography.title, marginTop: spacing.sm, marginBottom: spacing.lg },
  group: { ...typography.label, marginBottom: spacing.md },
  gap: { marginTop: spacing.md },
  row: { marginBottom: spacing.md },
  rowLabel: { ...typography.caption, marginBottom: 2 },
  rowValue: { ...typography.subtitle, fontSize: 16 },
  editLink: { marginTop: spacing.sm },
  editLinkText: { color: colors.primary, fontWeight: '700', fontSize: 14 },
  signOut: { marginTop: spacing.xl },
  version: { ...typography.caption, textAlign: 'center', marginTop: spacing.lg, marginBottom: spacing.xxl },
});
