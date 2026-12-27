import { useState } from 'react';
import { postOpen } from '../lib/api';
import { useUi } from '../lib/prefs';
import { Btn, Card, errorText, Field, goBack, Item, Notice, Screen, Square, Txt } from '../ui/kit';

export default function Forgot() {
  const { t } = useUi();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!email.includes('@')) return setError('Write your work email.');
    setBusy(true);
    setError('');
    try {
      await postOpen('/auth/forgot-password', { email: email.trim() });
      setSent(true);
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(false);
  };

  return (
    <Screen title={t('Forgot password')} back gap={20}>
      {sent ? (
        <>
          <Notice tone="ok" icon="check" title={t('Look at your email')}>{t('If this email has an account, a link to make a new password is on its way. It works for one hour.')}</Notice>
          <Btn onPress={goBack}>{t('Back to sign in')}</Btn>
        </>
      ) : (
        <>
          <Txt size={16} mut>{t('Type your work email. We send a link to make a new password.')}</Txt>
          {error ? <Notice tone="bad">{t(error)}</Notice> : null}
          <Field label={t('Work email')} value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" onSubmitEditing={submit} />
          <Btn onPress={submit} busy={busy}>{t('Send the link')}</Btn>
        </>
      )}
      <Card pad={0} style={{ paddingHorizontal: 18 }}>
        <Item last lead={<Square icon="users" />} title={t('No email came?')} sub={t('HR can set a new password for you in the HRMS.')} />
      </Card>
    </Screen>
  );
}
