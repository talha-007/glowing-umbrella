import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { LoadingView } from '../../components/ui/LoadingView';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAuth } from '../../context/AuthContext';
import { createParty, listParties } from '../../services/parties';
import type { Party } from '../../types/database';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export function PartiesScreen() {
  const { profile } = useAuth();
  const [parties, setParties] = useState<Party[]>([]);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setParties(await listParties());
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load().catch(console.error);
    }, [load]),
  );

  const filtered = parties.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || (p.phone ?? '').includes(q);
  });

  const onAdd = async () => {
    if (!profile?.shop_id || !name.trim()) {
      Alert.alert('Name required');
      return;
    }
    setSaving(true);
    try {
      await createParty({ shopId: profile.shop_id, name, phone });
      setName('');
      setPhone('');
      setShowAdd(false);
      await load();
    } catch (e) {
      Alert.alert('Could not add', e instanceof Error ? e.message : 'Try again');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <Input placeholder="Search name or phone…" value={search} onChangeText={setSearch} style={styles.search} />

      {showAdd ? (
        <Card style={styles.addCard}>
          <Input label="Name *" value={name} onChangeText={setName} />
          <Input label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <View style={styles.addActions}>
            <PrimaryButton title="Save contact" onPress={onAdd} loading={saving} size="md" />
            <Pressable onPress={() => setShowAdd(false)} style={styles.cancel}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        </Card>
      ) : (
        <Pressable style={styles.addBtn} onPress={() => setShowAdd(true)}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </Pressable>
      )}

      {loading ? (
        <LoadingView />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState icon="👤" title="No contacts" message="Add buyers & suppliers." />
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.name}>{item.name}</Text>
              {item.phone ? <Text style={styles.phone}>{item.phone}</Text> : null}
              <Text style={styles.type}>{item.type.replace('_', ' ')}</Text>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, padding: spacing.lg },
  search: { marginBottom: spacing.md },
  addBtn: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    alignItems: 'center',
  },
  addBtnText: { color: colors.primary, fontWeight: '700' },
  addCard: { marginBottom: spacing.md },
  addActions: { gap: spacing.sm },
  cancel: { alignItems: 'center', padding: spacing.sm },
  cancelText: { color: colors.textMuted, fontWeight: '600' },
  list: { paddingBottom: 120 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  name: { ...typography.subtitle },
  phone: { ...typography.caption, marginTop: 4 },
  type: { ...typography.caption, marginTop: 4, textTransform: 'capitalize', color: colors.textMuted },
});
