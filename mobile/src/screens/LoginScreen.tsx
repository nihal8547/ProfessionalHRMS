import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';
import { errorText } from '../lib/format';
import { Button, inputStyle, Label, Logo, Notice, Sadu } from '../components/ui';

export const LoginScreen: React.FC = () => {
  const { login } = useAuth();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('Type your email and password.');
      return;
    }
    try {
      setError(null);
      setLoading(true);
      await login(email, password);
    } catch (err: any) {
      setError(errorText(err, 'The email or password is wrong.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.page}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" bounces={false}>
        <View style={[styles.top, { paddingTop: insets.top + 40 }]}>
          <View style={styles.brand}>
            <Logo />
            <Text style={styles.headline}>Punch in, ask for leave, see your pay</Text>
          </View>
          <Sadu height={26} />
        </View>

        <View style={[styles.form, { paddingBottom: insets.bottom + 28 }]}>
          <Text style={styles.title} accessibilityRole="header">Sign in</Text>
          {error && <Notice>{error}</Notice>}
          <View>
            <Label>Work email</Label>
            <TextInput
              style={inputStyle}
              accessibilityLabel="Work email"
              placeholder="name@company.qa"
              placeholderTextColor={COLORS.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
          </View>
          <View>
            <Label>Password</Label>
            <View>
              <TextInput
                style={[inputStyle, { paddingRight: 54 }]}
                accessibilityLabel="Password"
                autoCapitalize="none"
                autoComplete="current-password"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
                onSubmitEditing={handleLogin}
              />
              <Pressable accessibilityRole="button" accessibilityLabel={showPassword ? 'Hide password' : 'Show password'} onPress={() => setShowPassword((p) => !p)} style={styles.eye}>
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={22} color={COLORS.textMuted} />
              </Pressable>
            </View>
          </View>
          <Button label="Sign in" onPress={handleLogin} loading={loading} style={{ marginTop: 6 }} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flexGrow: 1 },
  top: { flex: 1, minHeight: 300, backgroundColor: COLORS.deep, justifyContent: 'space-between' },
  brand: { flex: 1, justifyContent: 'center', gap: 16, paddingHorizontal: 26, paddingBottom: 30 },
  headline: { color: '#FFFFFF', fontSize: 31, lineHeight: 39, fontWeight: '600', maxWidth: 320 },
  form: { padding: 24, gap: 16 },
  title: { fontSize: 28, fontWeight: '600', color: COLORS.text },
  eye: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 52, alignItems: 'center', justifyContent: 'center' },
});
