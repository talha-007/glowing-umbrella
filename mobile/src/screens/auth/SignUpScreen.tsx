import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthLayout } from '../../components/AuthLayout';
import { AuthScreen } from '../../components/auth/AuthScreen';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { Input } from '../../components/ui/Input';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAuth } from '../../context/AuthContext';
import type { AuthStackParamList } from '../../navigation/types';
import { colors } from '../../theme/colors';

type Props = NativeStackScreenProps<AuthStackParamList, 'SignUp'>;

export function SignUpScreen({ navigation }: Props) {
  const { signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSignUp = async () => {
    const trimmedEmail = (email ?? '').trim();
    if (!trimmedEmail) {
      setError('Enter email.');
      return;
    }
    if (!password || password.length < 6) {
      setError('Password: 6+ characters.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const { needsEmailConfirmation } = await signUp({ email: trimmedEmail, password });
      if (needsEmailConfirmation) {
        navigation.navigate('CheckEmail', { email: trimmedEmail });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign up failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <AuthScreen
        title="Create account"
        footer={
          <Pressable onPress={() => navigation.navigate('Login')}>
            <Text style={styles.footer}>
              Have account? <Text style={styles.footerBold}>Sign in</Text>
            </Text>
          </Pressable>
        }
      >
        {error ? <Text style={styles.errorBanner}>{error}</Text> : null}
        <Input
          label="Email"
          placeholder="you@shop.com"
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          value={email}
          onChangeText={setEmail}
          autoFocus
        />
        <PasswordInput
          label="Password"
          placeholder="6+ characters"
          value={password}
          onChangeText={setPassword}
        />
        <PrimaryButton title="Continue" onPress={onSignUp} loading={loading} />
      </AuthScreen>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    color: colors.danger,
    padding: 12,
    borderRadius: 12,
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  footer: { color: colors.textMuted, fontSize: 15 },
  footerBold: { color: colors.primary, fontWeight: '700' },
});
