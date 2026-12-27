import Constants from 'expo-constants';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Linking, Platform, Switch, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { useUi } from '../lib/prefs';
import { Btn, Item, Notice, Pick, Card, Rows, Screen, Square, TextLink, Title, Txt } from '../ui/kit';

export default function Settings() {
  const { t, prefs, change } = useUi();
  const { signOut } = useAuth();
  const [sure, setSure] = useState(false);
  const [note, setNote] = useState('');
  const blocked = useAlertsBlocked();

  const setLock = async (on: boolean) => {
    setNote('');
    if (Platform.OS === 'web') return setNote('This works only on a phone.');
    if (on) {
      if (!(await LocalAuthentication.isEnrolledAsync())) return setNote('First add a fingerprint or face in the settings of your phone.');
      const result = await LocalAuthentication.authenticateAsync({ promptMessage: t('Turn on fingerprint or face'), cancelLabel: t('Cancel') });
      if (!result.success) return;
    }
    change({ lock: on });
  };

  return (
    <Screen title={t('Settings')} back>
      <Title>{t('App')}</Title>
      <Card gap={20}>
        <Pick label={t('Language')} options={[{ value: 'en', label: 'English' }, { value: 'ml', label: 'മലയാളം' }]} value={prefs.lang} onChange={(lang) => change({ lang })} />
        <Pick label={t('Dark screen')} options={[{ value: 'auto', label: t('Same as my phone') }, { value: 'light', label: t('Off') }, { value: 'dark', label: t('On') }]} value={prefs.screen} onChange={(screen) => change({ screen })} />
      </Card>
      <Title>{t('Alerts')}</Title>
      {blocked && (
        <View style={{ gap: 8 }}>
          <Notice tone="wait" icon="bell">{t('Your phone blocks alerts from this app.')}</Notice>
          <TextLink onPress={() => Linking.openSettings()}>{t('Open settings')}</TextLink>
        </View>
      )}
      <Rows>
        <Toggle label={t('Shift starts soon')} sub={t('15 minutes before')} on={prefs.shiftAlert} set={(v) => change({ shiftAlert: v })} />
        <Toggle label={t('Remember to scan out')} sub={t('When your shift ends')} on={prefs.outAlert} set={(v) => change({ outAlert: v })} />
        <Toggle label={t('Schedule changes')} sub={t('When HR moves a shift')} on={prefs.scheduleAlert} set={(v) => change({ scheduleAlert: v })} />
        <Toggle last label={t('Requests and payslips')} sub={t('When there is news')} on={prefs.newsAlert} set={(v) => change({ newsAlert: v })} />
      </Rows>
      <Title>{t('Safety')}</Title>
      {note ? <Notice tone="wait">{t(note)}</Notice> : null}
      <Rows>
        <Toggle label={t('Open with fingerprint or face')} sub={t('Asks when you open the app')} on={prefs.lock} set={setLock} />
        <Item last lead={<Square icon="lock" />} title={t('Change password')} sub={t('Use at least 8 letters or numbers')} onPress={() => router.push('/password')} />
      </Rows>
      {sure ? (
        <Card>
          <Txt weight={500} center>{t('Sign out from this phone?')}</Txt>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn kind="sec" onPress={() => setSure(false)} style={{ flex: 1 }}>{t('Stay')}</Btn>
            <Btn kind="bad" onPress={signOut} style={{ flex: 1 }}>{t('Sign out')}</Btn>
          </View>
        </Card>
      ) : <Btn kind="bad" icon="out" onPress={() => setSure(true)}>{t('Sign out')}</Btn>}
      <Txt size={13} mut center>{t('Version {n}', { n: Constants.expoConfig?.version || '1.0.0' })}</Txt>
    </Screen>
  );
}

const Toggle = ({ label, sub, on, set, last }: { label: string; sub: string; on: boolean; set: (on: boolean) => void; last?: boolean }) => {
  const { c } = useUi();
  return (
    <Item last={last} title={label} sub={sub} right={<Switch aria-label={label} value={on} onValueChange={set} trackColor={{ false: c.fieldLine, true: c.pri }} thumbColor="#fff" ios_backgroundColor={c.fieldLine} />} />
  );
};

/** True when the phone itself does not let this app show alerts. */
const useAlertsBlocked = () => {
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const check = () => Notifications.getPermissionsAsync().then((p) => setBlocked(!p.granted)).catch(() => {});
    check();
    const back = AppState.addEventListener('change', (now) => now === 'active' && check());
    return () => back.remove();
  }, []);
  return blocked;
};
