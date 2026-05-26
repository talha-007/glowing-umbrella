import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { AuthLayout } from '../../components/AuthLayout';
import { AuthScreen } from '../../components/auth/AuthScreen';
import { StepProgress } from '../../components/auth/StepProgress';
import { Input } from '../../components/ui/Input';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAuth } from '../../context/AuthContext';
import { completeShopSetup } from '../../services/auth';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

const STEPS = ['Shop', 'You', 'Address'];

export function OnboardingScreen() {
  const { refreshProfile } = useAuth();
  const [step, setStep] = useState(0);
  const [shopName, setShopName] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);

  const finish = async () => {
    if (!shopName.trim()) {
      Alert.alert('Shop name required');
      setStep(0);
      return;
    }
    setLoading(true);
    try {
      await completeShopSetup({ shopName, fullName, phone, address });
      await refreshProfile();
    } catch (e) {
      Alert.alert('Failed', e instanceof Error ? e.message : 'Try again');
    } finally {
      setLoading(false);
    }
  };

  const onNext = () => {
    if (step === 0 && !shopName.trim()) {
      Alert.alert('Enter shop name');
      return;
    }
    if (step < STEPS.length - 1) {
      setStep((s) => s + 1);
      return;
    }
    finish();
  };

  return (
    <AuthLayout compact>
      <StepProgress step={step} total={STEPS.length} labels={STEPS} />

      {step === 0 ? (
        <AuthScreen title="Shop name">
          <Input
            label="Name"
            placeholder="Ali Mobile Center"
            value={shopName}
            onChangeText={setShopName}
            autoFocus
          />
        </AuthScreen>
      ) : null}

      {step === 1 ? (
        <AuthScreen title="About you">
          <Input label="Name" placeholder="Owner name" value={fullName} onChangeText={setFullName} />
          <Input
            label="Phone"
            placeholder="03xx xxxxxxx"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />
        </AuthScreen>
      ) : null}

      {step === 2 ? (
        <AuthScreen title="Address">
          <Input
            label="Address"
            placeholder="Optional"
            value={address}
            onChangeText={setAddress}
            multiline
          />
        </AuthScreen>
      ) : null}

      <View style={styles.actions}>
        <PrimaryButton
          title={step === STEPS.length - 1 ? 'Finish' : 'Next'}
          onPress={onNext}
          loading={loading}
        />
        {step > 0 ? (
          <Pressable onPress={() => setStep((s) => s - 1)} style={styles.link}>
            <Text style={styles.linkText}>Back</Text>
          </Pressable>
        ) : null}
        {step === 1 || step === 2 ? (
          <Pressable onPress={step === 2 ? finish : () => setStep(2)} style={styles.link}>
            <Text style={styles.skip}>Skip</Text>
          </Pressable>
        ) : null}
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  actions: { marginTop: spacing.xl, gap: spacing.sm },
  link: { alignItems: 'center', padding: spacing.sm },
  linkText: { color: colors.textMuted, fontWeight: '600' },
  skip: { color: colors.primary, fontWeight: '600', fontSize: 14 },
});
