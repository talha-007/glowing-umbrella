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

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onLogin = async () => {
    if (!email.trim() || !password) {
      setError('Enter email and password.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await signIn(email, password);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Try again';
      const needsConfirm =
        /confirm/i.test(message) || /not confirmed/i.test(message) || /email.*verified/i.test(message);
      if (needsConfirm) {
        navigation.navigate('CheckEmail', { email: email.trim() });
        return;
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <AuthScreen
        title="Sign in"
        footer={
          <Pressable onPress={() => navigation.navigate('SignUp')}>
            <Text style={styles.footer}>
              New? <Text style={styles.footerBold}>Create account</Text>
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
        />
        <PasswordInput
          label="Password"
          placeholder="••••••••"
          value={password}
          onChangeText={setPassword}
        />
        <PrimaryButton title="Sign in" onPress={onLogin} loading={loading} />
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
