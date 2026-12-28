import { ReadexPro_400Regular } from '@expo-google-fonts/readex-pro/400Regular';
import { ReadexPro_500Medium } from '@expo-google-fonts/readex-pro/500Medium';
import { ReadexPro_600SemiBold } from '@expo-google-fonts/readex-pro/600SemiBold';
import { focusManager, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { useLastNotificationResponse } from 'expo-notifications';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { startAlerts } from '../lib/alerts';
import { AuthProvider, useAuth } from '../lib/auth';
import { queries } from '../lib/data';
import { PrefsProvider, useUi } from '../lib/prefs';
import { LockGate } from '../ui/lock';

SplashScreen.preventAutoHideAsync();

export default function Root() {
  return (
    <QueryClientProvider client={queries}>
      <PrefsProvider>
        <AuthProvider><Pages /></AuthProvider>
      </PrefsProvider>
    </QueryClientProvider>
  );
}

/** Every page that needs a sign in. A page that is missing here would open without one, so `npm run check-pages` compares it with the files. */
const INSIDE = [
  'approvals', 'ask/[kind]', 'day/[date]', 'id-card', 'leave', 'letter/[id]', 'news', 'papers', 'password', 'payslips/[id]', 'payslips/index',
  'profile', 'request/[id]', 'reviews/[id]', 'reviews/index', 'settings'
];

function Pages() {
  const [fonts, fontError] = useFonts({ ReadexPro_400Regular, ReadexPro_500Medium, ReadexPro_600SemiBold });
  const { state } = useAuth();
  const { ready, c } = useUi();
  const show = (fonts || fontError) && ready && state !== 'loading';

  useEffect(() => {
    if (show) SplashScreen.hideAsync();
  }, [show]);
  useEffect(() => {
    // Pages load again when the person comes back to the app
    const watch = AppState.addEventListener('change', (now) => {
      if (Platform.OS !== 'web') focusManager.setFocused(now === 'active');
    });
    return () => watch.remove();
  }, []);
  useEffect(() => {
    if (state === 'in') startAlerts().catch(() => {});
  }, [state]);

  if (!show) return null;
  return (
    <LockGate signedIn={state === 'in'}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.ground } }}>
        <Stack.Protected guard={state === 'in'}>
          <Stack.Screen name="(tabs)" />
          {INSIDE.map((name) => <Stack.Screen key={name} name={name} />)}
          <Stack.Screen name="scan" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={state === 'out'}>
          <Stack.Screen name="login" />
          <Stack.Screen name="forgot" />
        </Stack.Protected>
      </Stack>
      {state === 'in' && Platform.OS !== 'web' && <OpenFromAlert />}
    </LockGate>
  );
}

let opened = '';
/** Pressing an alert opens its page. */
function OpenFromAlert() {
  const response = useLastNotificationResponse();
  useEffect(() => {
    const page = response?.notification.request.content.data?.page;
    const id = response?.notification.request.identifier;
    if (typeof page !== 'string' || !id || id === opened) return;
    opened = id;
    router.push(page);
  }, [response]);
  return null;
}
