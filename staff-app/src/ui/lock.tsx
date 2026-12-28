import * as LocalAuthentication from 'expo-local-authentication';
import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { useUi } from '../lib/prefs';
import { Btn, Square, TextLink, Txt } from './kit';

const AWAY_MS = 60_000;

/** When "Open with fingerprint or face" is on, covers the app at start and after a minute away. */
export const LockGate = ({ children, signedIn }: { children: ReactNode; signedIn: boolean }) => {
  const { prefs, c, t } = useUi();
  const { signOut } = useAuth();
  const on = prefs.lock && signedIn && Platform.OS !== 'web';
  const [locked, setLocked] = useState(on);
  const leftAt = useRef(0);

  const open = useCallback(async () => {
    const result = await LocalAuthentication.authenticateAsync({ promptMessage: t('Open Alfa HRMS Staff'), cancelLabel: t('Cancel') });
    // If the person removed the lock from the phone itself, there is nothing left to check against.
    if (result.success || ['not_enrolled', 'passcode_not_set', 'not_available'].includes(result.error)) setLocked(false);
  }, [t]);

  useEffect(() => {
    if (!on) return;
    const watch = AppState.addEventListener('change', (now) => {
      if (now === 'background') leftAt.current = Date.now();
      if (now === 'active' && leftAt.current && Date.now() - leftAt.current > AWAY_MS) setLocked(true);
      if (now === 'active') leftAt.current = 0;
    });
    return () => watch.remove();
  }, [on]);
  useEffect(() => {
    // Shows the phone's own fingerprint window. The state changes only after the person answers it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (on && locked) open();
  }, [on, locked, open]);

  return (
    <View style={{ flex: 1 }}>
      {children}
      {on && locked && (
        <View style={{ position: 'absolute', inset: 0, backgroundColor: c.deep, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 22 }}>
          <Square icon="finger" bg={c.gold} fg={c.onGold} size={92} />
          <Txt size={24} weight={600} color={c.white} center>{t('The app is locked')}</Txt>
          <Btn kind="gold" onPress={open} style={{ alignSelf: 'stretch' }}>{t('Open')}</Btn>
          <TextLink color={c.pale} onPress={() => { setLocked(false); signOut(); }}>{t('Sign out')}</TextLink>
        </View>
      )}
    </View>
  );
};
