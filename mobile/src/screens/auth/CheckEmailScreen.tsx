import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthLayout } from '../../components/AuthLayout';
import { AuthScreen } from '../../components/auth/AuthScreen';
import { PrimaryButton } from '../../components/PrimaryButton';
import { OtpInput } from '../../components/ui/OtpInput';
import { resendConfirmationEmail, verifySignupOtp } from '../../services/auth';
import type { AuthStackParamList } from '../../navigation/types';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type Props = NativeStackScreenProps<AuthStackParamList, 'CheckEmail'>;

function formatAuthEmailError(err: unknown): string {
  const msg = err instanceof Error ? err.message : 'Something went wrong';
  if (/rate limit/i.test(msg)) return 'Too many emails. Wait a few minutes.';
  if (/expired|invalid/i.test(msg)) return 'Code invalid or expired. Resend and try again.';
  if (/already registered/i.test(msg)) return 'Already registered — try sign in.';
  return msg;
}

export function CheckEmailScreen({ route, navigation }: Props) {
  const { email } = route.params;
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onVerify = async () => {
    setVerifying(true);
    setError(null);
    try {
      await verifySignupOtp(email, code);
      // Session is set; RootNavigator switches to onboarding or main.
    } catch (e) {
      setError(formatAuthEmailError(e));
    } finally {
      setVerifying(false);
    }
  };

  const onResend = async () => {
    setSending(true);
    setError(null);
    try {
      await resendConfirmationEmail(email);
      setSent(true);
      setCode('');
    } catch (e) {
      setError(formatAuthEmailError(e));
      setSent(false);
    } finally {
      setSending(false);
    }
  };

  return (
    <AuthLayout compact>
      <AuthScreen
        title="Enter code"
        footer={
          <Pressable onPress={() => navigation.navigate('Login')}>
            <Text style={styles.footer}>
              Back to <Text style={styles.footerBold}>Sign in</Text>
            </Text>
          </Pressable>
        }
      >
        <View style={styles.inbox}>
          <Text style={styles.hint}>We sent a 6-digit code to</Text>
          <Text style={styles.email}>{email}</Text>
        </View>

        <OtpInput value={code} onChangeText={setCode} error={error} />

        <PrimaryButton
          title="Verify"
          onPress={onVerify}
          loading={verifying}
          disabled={code.length !== 6}
        />

        <PrimaryButton
          title={sent ? 'Code sent' : 'Resend code'}
          variant="secondary"
          onPress={onResend}
          loading={sending}
          disabled={(sent && !error) || verifying}
        />
      </AuthScreen>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  inbox: {
    backgroundColor: colors.primarySoft,
    borderRadius: 16,
    padding: spacing.xl,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  hint: { ...typography.caption, textAlign: 'center' },
  email: { ...typography.subtitle, fontSize: 16, textAlign: 'center', marginTop: spacing.xs },
  footer: { color: colors.textMuted, fontSize: 15 },
  footerBold: { color: colors.primary, fontWeight: '700' },
});
