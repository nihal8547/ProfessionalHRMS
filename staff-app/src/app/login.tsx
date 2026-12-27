import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../lib/auth';
import { useUi } from '../lib/prefs';
import { Btn, errorText, Field, Notice, Sadu, Screen, Square, TextLink, Txt } from '../ui/kit';

export default function Login() {
  const { c, t } = useUi();
  const { signIn, ended } = useAuth();
  const top = useSafeAreaInsets().top;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!email.trim() || !password) return setError('Write your email and password.');
    setBusy(true);
    setError('');
    try {
      await signIn(email, password);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  const head = (
    <View>
      <View style={{ backgroundColor: c.deep, paddingTop: top + 44, paddingHorizontal: 28, paddingBottom: 32, gap: 20 }}>
        <Square icon="scan" bg={c.gold} fg={c.onGold} size={76} />
        <View style={{ gap: 8 }}>
          <Txt heading size={32} weight={600} color={c.white}>{t('Your work day, on your phone')}</Txt>
          <Txt size={16} color={c.pale}>{t('Sign in with the email and password HR gave you.')}</Txt>
        </View>
      </View>
      <Sadu height={12} />
    </View>
  );
  return (
    <Screen head={head} gap={18}>
      {ended && !error ? <Notice tone="wait">{t('Your sign in has ended. Please sign in again.')}</Notice> : null}
      {error ? <Notice tone="bad">{t(error)}</Notice> : null}
      <Field label={t('Work email')} value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" textContentType="username" returnKeyType="next" />
      <Field label={t('Password')} value={password} onChangeText={setPassword} secret autoComplete="current-password" textContentType="password" returnKeyType="go" onSubmitEditing={submit} />
      <Btn onPress={submit} busy={busy}>{t('Sign in')}</Btn>
      <View style={{ alignItems: 'center', paddingVertical: 6 }}><TextLink onPress={() => router.push('/forgot')}>{t('I forgot my password')}</TextLink></View>
      <Txt size={14} mut center style={{ marginTop: 'auto' }}>{t('Your account opens only your own company.')}</Txt>
    </Screen>
  );
}
