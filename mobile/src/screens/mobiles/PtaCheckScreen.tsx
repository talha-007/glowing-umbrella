import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card } from '../../components/ui/Card';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAuth } from '../../context/AuthContext';
import {
  openPtaSms,
  openPtaWeb,
  parsePtaReply,
  ptaStatusLabel,
  savePtaCheck,
  type PtaStatus,
} from '../../services/pta';
import type { MobilesStackParamList } from '../../navigation/types';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type Props = NativeStackScreenProps<MobilesStackParamList, 'PtaCheck'>;

const STATUS_OPTIONS: PtaStatus[] = [
  'compliant',
  'non_compliant',
  'blocked',
  'duplicate',
  'unknown',
];

export function PtaCheckScreen({ route, navigation }: Props) {
  const { imei, deviceId } = route.params;
  const { profile } = useAuth();
  const [reply, setReply] = useState('');
  const [status, setStatus] = useState<PtaStatus>('unknown');
  const [saving, setSaving] = useState(false);

  const onParse = () => {
    if (!reply.trim()) return;
    setStatus(parsePtaReply(reply));
  };

  const onSave = async () => {
    if (!profile?.shop_id) return;
    setSaving(true);
    try {
      await savePtaCheck({
        shopId: profile.shop_id,
        deviceId,
        imei,
        status,
        rawMessage: reply.trim() || undefined,
      });
      Alert.alert('Saved', ptaStatusLabel(status), [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Card>
        <Text style={styles.label}>IMEI</Text>
        <Text style={styles.imei}>{imei}</Text>
      </Card>

      <Text style={styles.section}>Check</Text>
      <PrimaryButton
        title="SMS 8484"
        variant="secondary"
        size="md"
        onPress={() => openPtaSms(imei).catch(() => Alert.alert('Could not open SMS'))}
      />
      <View style={styles.gap} />
      <PrimaryButton
        title="PTA website"
        variant="secondary"
        size="md"
        onPress={() => openPtaWeb().catch(() => Alert.alert('Could not open browser'))}
      />

      <Text style={styles.section}>Reply</Text>
      <TextInput
        style={styles.textarea}
        value={reply}
        onChangeText={setReply}
        multiline
        placeholder="Paste SMS reply…"
        placeholderTextColor={colors.textMuted}
      />
      <PrimaryButton title="Detect" variant="secondary" size="md" onPress={onParse} />

      <Text style={styles.section}>Status</Text>
      <View style={styles.chips}>
        {STATUS_OPTIONS.map((s) => (
          <Pressable
            key={s}
            style={[styles.chip, status === s && styles.chipOn]}
            onPress={() => setStatus(s)}
          >
            <Text style={[styles.chipText, status === s && styles.chipTextOn]}>
              {ptaStatusLabel(s).replace('PTA ', '')}
            </Text>
          </Pressable>
        ))}
      </View>

      <PrimaryButton title="Save" onPress={onSave} loading={saving} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 40 },
  label: { ...typography.label },
  imei: { ...typography.mono, fontSize: 15, marginTop: spacing.xs },
  section: { ...typography.label, marginTop: spacing.xl, marginBottom: spacing.md },
  gap: { height: spacing.sm },
  textarea: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.lg,
    minHeight: 100,
    textAlignVertical: 'top',
    fontSize: 15,
    color: colors.text,
    marginBottom: spacing.md,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  chipTextOn: { color: '#fff' },
});
