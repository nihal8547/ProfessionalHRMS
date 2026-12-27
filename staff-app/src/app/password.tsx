import { useState } from 'react';
import { post, postOpen, saveTokens } from '../lib/api';
import { getMe, useSend } from '../lib/data';
import { useUi } from '../lib/prefs';
import { Btn, errorText, Field, goBack, Notice, Screen, Txt } from '../ui/kit';

export default function Password() {
  const { t } = useUi();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [wrong, setWrong] = useState('');
  const save = useSend(async () => {
    const { person } = await getMe();
    await post('/app/password', { current, next });
    // The change ends every sign in of this person, this phone's too, so this phone signs in again quietly.
    await saveTokens(await postOpen('/auth/login', { email: person.email, password: next }));
  });

  const press = () => {
    const problem = !current ? 'Write the password you have now' : next.length < 8 ? 'Use at least 8 letters or numbers'
      : next === current ? 'The new password is the same as the old one' : next !== again ? 'The two new passwords are not the same' : '';
    setWrong(problem);
    if (!problem) save.mutate(undefined);
  };
  if (save.isSuccess) {
    return (
      <Screen title={t('Change password')} back foot={<Btn onPress={goBack}>{t('Done')}</Btn>}>
        <Notice tone="ok" icon="check" title={t('Your password is changed')}>{t('Use the new one in the HRMS too. Other phones are signed out.')}</Notice>
      </Screen>
    );
  }
  const problem = wrong || (save.error && errorText(save.error));
  return (
    <Screen title={t('Change password')} back gap={20}>
      <Field label={t('Password now')} value={current} onChangeText={setCurrent} secret autoComplete="current-password" textContentType="password" />
      <Field label={t('New password')} value={next} onChangeText={setNext} secret autoComplete="new-password" textContentType="newPassword" />
      <Field label={t('New password again')} value={again} onChangeText={setAgain} secret autoComplete="new-password" textContentType="newPassword" onSubmitEditing={press} />
      <Txt mut>{t('Other phones signed in with your account will be signed out.')}</Txt>
      {problem ? <Notice tone="bad">{t(problem)}</Notice> : null}
      <Btn onPress={press} busy={save.isPending}>{t('Save new password')}</Btn>
    </Screen>
  );
}
