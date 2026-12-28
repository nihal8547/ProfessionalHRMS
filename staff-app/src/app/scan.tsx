import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { router, useIsFocused } from 'expo-router';
import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { ApiError, post } from '../lib/api';
import { useDays, useHome, useMe, useSend } from '../lib/data';
import { useUi } from '../lib/prefs';
import { clock, dayOf, hours, shiftHours, today } from '../lib/time';
import { longDay } from '../lib/words';
import { Btn, Card, Chip, errorText, Facts, goBack, IconBtn, Sadu, Screen, Square, Tone, Txt, useTone } from '../ui/kit';
import type { IconName } from '../ui/icons';

const PREFIX = 'ALFA-ATT:';
/** The server refuses a reading vaguer than this, so the page waits a little for a better one. */
const GOOD_M = 100;
const WAIT_MS = 12_000;
const DARK = '#0A1F21';
const PANEL = '#173538';

type Result = { action: 'CLOCK_IN' | 'CLOCK_OUT' | 'CLOCK_OUT_UPDATED' | 'ALREADY_SAVED'; time: string; place?: string; record?: { date: string } };
type Sent = { code: string; latitude: number; longitude: number; accuracy: number; mocked: boolean };
type Found = { coords: { latitude: number; longitude: number; accuracy: number | null }; mocked?: boolean };
type Place = 'looking' | 'off' | 'refused' | 'vague' | Found;

export default function Scan() {
  const { t } = useUi();
  const space = useSafeAreaInsets();
  const focused = useIsFocused();
  const [camera, askCamera] = useCameraPermissions();
  const [light, setLight] = useState(false);
  const [place, look] = usePlace(focused);
  const [foreign, setForeign] = useState(false);
  const [vagueOk, setVagueOk] = useState(false);
  const busy = useRef(false);
  const send = useSend((data: Sent) => post<Result>('/ess/attendance/scan', data), () => buzz(true));

  useEffect(() => {
    if (camera && !camera.granted && camera.canAskAgain) askCamera();
  }, [camera, askCamera]);
  useEffect(() => {
    const timer = setTimeout(() => setVagueOk(true), WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  const again = () => {
    busy.current = false;
    setForeign(false);
    send.reset();
    look();
  };
  const found = typeof place === 'object' ? place : null;
  const sure = found && ((found.coords.accuracy ?? Infinity) <= GOOD_M || vagueOk);

  // The camera calls this many times a second. Only one code may go to the server.
  const read = ({ data }: { data: string }) => {
    if (busy.current) return;
    if (!data.startsWith(PREFIX)) {
      busy.current = true;
      buzz(false);
      return setForeign(true);
    }
    if (!found || !sure) return;
    busy.current = true;
    const { latitude, longitude, accuracy } = found.coords;
    send.mutate({ code: data, latitude, longitude, accuracy: accuracy ?? 9999, mocked: Boolean(found.mocked) }, { onError: () => buzz(false) });
  };

  // The camera may keep the function it was given first, so it gets one that always calls the newest.
  const newest = useRef(read);
  useEffect(() => {
    newest.current = read;
  });
  const onCode = useCallback((code: { data: string }) => newest.current(code), []);

  if (send.data) return <Good result={send.data} />;
  if (send.error) return <Failed error={send.error} again={again} />;
  if (foreign) return <Bad {...PROBLEMS.QR_NOT_A_CODE} button="Scan again" onPress={again} />;
  if (camera && !camera.granted && !camera.canAskAgain) return <Bad {...PROBLEMS.CAMERA} button="Open settings" onPress={() => Linking.openSettings()} />;
  if (camera && !camera.granted) return <Bad {...PROBLEMS.CAMERA} button="Allow the camera" onPress={askCamera} />;
  if (place === 'off') return <Bad {...PROBLEMS.GPS} button="Turn on location" onPress={look} />;
  if (place === 'refused') return <Bad {...PROBLEMS.GPS} button="Open settings" onPress={() => Linking.openSettings()} />;
  if (place === 'vague') return <Bad {...PROBLEMS.VAGUE} button="Open settings" onPress={() => Linking.openSettings()} />;

  const metres = found && Math.round(found.coords.accuracy ?? 0);
  return (
    <View style={{ flex: 1, backgroundColor: DARK }}>
      <StatusBar style="light" />
      <NavigationBar style="light" />
      {camera?.granted && focused && (
        <CameraView style={{ position: 'absolute', inset: 0 }} facing="back" enableTorch={light} barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={onCode} />
      )}
      <View style={{ flex: 1, paddingTop: space.top + 10, paddingBottom: space.bottom + 24, paddingHorizontal: 20, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <IconBtn icon="x" label={t('Close')} onPress={goBack} color="#fff" bg="rgba(10,31,33,0.82)" />
          {Platform.OS !== 'web' && <IconBtn icon="flash" label={t(light ? 'Light off' : 'Light on')} onPress={() => setLight(!light)} color={light ? '#0B3B3F' : '#fff'} bg={light ? '#F2B53A' : 'rgba(10,31,33,0.82)'} />}
        </View>
        <View style={{ alignSelf: 'center', marginTop: 20, backgroundColor: 'rgba(10,31,33,0.82)', borderRadius: 18, paddingVertical: 12, paddingHorizontal: 20 }}>
          <Txt heading size={24} weight={600} color="#fff" center>{t('Point at the QR code')}</Txt>
          <Txt color="#CFE5E2" center>{t('It is on the screen at your work place')}</Txt>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={270} height={270} viewBox="0 0 270 270" aria-hidden>
            {['M4 60V24a20 20 0 0 1 20-20h36', 'M210 4h36a20 20 0 0 1 20 20v36', 'M266 210v36a20 20 0 0 1-20 20h-36', 'M60 266H24a20 20 0 0 1-20-20v-36'].map((d) => <Path key={d} d={d} stroke="#F2B53A" strokeWidth={7} strokeLinecap="round" fill="none" />)}
          </Svg>
          {send.isPending && <View style={{ position: 'absolute' }}><ActivityIndicator size="large" color="#fff" aria-label={t('Checking the code')} /></View>}
        </View>
        <View aria-live="polite" style={{ backgroundColor: PANEL, borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Square icon="pin" bg="#F2B53A" fg="#0B3B3F" />
          <View style={{ flex: 1 }}>
            <Txt size={16} weight={600} color="#fff">{t(send.isPending ? 'Checking the code' : sure ? 'Location found' : 'Finding where you are')}</Txt>
            <Txt size={14} color="#CFE5E2">{found ? t('Exact to about {n} m', { n: metres! }) : t('Wait a moment')}</Txt>
          </View>
          {!sure && <ActivityIndicator color="#CFE5E2" />}
        </View>
      </View>
    </View>
  );
}

const buzz = (good: boolean) => {
  if (Platform.OS !== 'web') Haptics.notificationAsync(good ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => {});
};

/** Follows the phone's place while this page is open, and only then. */
/** Follows the phone's position. Phones without Google services (many Huawei ones) refuse the first way, so they use Android's own. */
const follow = async (onPlace: (now: Found) => void): Promise<{ remove: () => void }> => {
  try {
    return await Location.watchPositionAsync({ accuracy: Location.Accuracy.Highest, timeInterval: 1500, distanceInterval: 0 }, onPlace);
  } catch (error) {
    if (Platform.OS !== 'android') throw error;
    const { Location: Own, LocationProfile } = await import('expo-location/next');
    const watch = Own.watchPosition({
      profile: LocationProfile.FITNESS,
      onPosition: ({ coordinates, horizontalAccuracy, mocked }) => onPlace({ coords: { ...coordinates, accuracy: horizontalAccuracy }, mocked })
    });
    return { remove: () => watch.dispose() };
  }
};

function usePlace(on: boolean): [Place, () => void] {
  const [place, setPlace] = useState<Place>('looking');
  const [round, setRound] = useState(0);
  const look = useCallback(() => setRound((n) => n + 1), []);
  const problem = typeof place === 'string' && place !== 'looking';

  useEffect(() => {
    if (!on) return;
    let watch: { remove: () => void } | undefined;
    let over = false;
    const start = async () => {
      const allowed = await Location.requestForegroundPermissionsAsync();
      if (over) return;
      if (!allowed.granted) return setPlace('refused');
      if (allowed.android?.accuracy === 'coarse' || allowed.ios?.accuracy === 'reduced') return setPlace('vague');
      if (!(await Location.hasServicesEnabledAsync())) {
        // Android can turn it on from its own small window
        if (Platform.OS === 'android') await Location.enableNetworkProviderAsync().catch(() => {});
        if (!(await Location.hasServicesEnabledAsync())) return over ? undefined : setPlace('off');
      }
      if (over) return;
      setPlace((now) => (typeof now === 'object' ? now : 'looking'));
      const started = await follow((now) => !over && setPlace(now));
      if (over) started.remove();
      else watch = started;
    };
    start().catch(() => !over && setPlace('off'));
    return () => {
      over = true;
      watch?.remove();
    };
  }, [on, round]);

  // The person may come back from the phone's settings with it turned on.
  useEffect(() => {
    if (!problem) return;
    const back = AppState.addEventListener('change', (now) => now === 'active' && look());
    return () => back.remove();
  }, [problem, look]);
  return [place, look];
}

function Good({ result }: { result: Result }) {
  const { c, t } = useUi();
  const top = useSafeAreaInsets().top;
  const home = useHome().data;
  const { action, time, place } = result;
  const already = action === 'ALREADY_SAVED';
  // A shift that began yesterday is saved under yesterday.
  const date = result.record?.date.slice(0, 10) || home?.status?.date || today();
  const day = useDays(date, date).data?.[0];
  const isOut = already ? Boolean(day?.out) : action !== 'CLOCK_IN';
  const ready = isOut ? day?.out : day?.in;
  const rows: [string, React.ReactNode][] = place ? [[t('Place'), place]] : [];
  if (ready && isOut) rows.unshift([t('Came in'), clock(day!.in!)], [t('Worked today'), hours(day!.worked)], [t('Overtime'), hours(day!.extra)]);
  if (ready && !isOut && day?.shift && !day.off) rows.push([t('Shift'), shiftHours(day.shift).replace(/ to /g, ` ${t('to')} `)]);
  if (ready && !isOut) rows.push([t('Status'), <Chip key="s" tone={day?.late ? 'wait' : 'ok'}>{t(day?.late ? 'Late' : 'On time')}</Chip>]);
  const head = (
    <View>
      <View role="alert" style={{ backgroundColor: c.deep, paddingTop: top + 40, paddingBottom: 30, paddingHorizontal: 24, alignItems: 'center', gap: 14 }}>
        <Square icon="check" size={92} bg={c.gold} fg={c.onGold} />
        <Txt heading size={24} weight={600} color={c.white} center>{t(already ? 'Already saved' : isOut ? 'You are out' : 'You are in')}</Txt>
        <Txt size={64} weight={600} color={c.white}>{clock(time)}</Txt>
        <Txt size={16} color={c.pale}>{longDay(t, dayOf(time))}</Txt>
      </View>
      <Sadu height={12} />
    </View>
  );
  return (
    <Screen head={head} foot={<Btn onPress={goBack}>{t('Done')}</Btn>}>
      <Facts rows={rows} />
      {already && <Txt mut center>{t('You scanned a moment ago. Your time is safe, so you do not need to scan again.')}</Txt>}
    </Screen>
  );
}

type Problem = { icon: IconName; title: string; why: string; todo: string; tone: Tone };
const PROBLEMS: Record<string, Problem> = {
  QR_NOT_A_CODE: { icon: 'scan', title: 'This is not an attendance code', why: 'The app read a different QR code.', todo: 'Scan the code on the screen at your work place.', tone: 'wait' },
  QR_EXPIRED: { icon: 'clock', title: 'This code is too old', why: 'The code on the screen changes every few seconds.', todo: 'Scan the code that is on the screen now. A photo will not work.', tone: 'wait' },
  QR_USED: { icon: 'users', title: 'Someone used this code', why: 'Each code works for one person, one time.', todo: 'A new code is already on the screen. Scan that one.', tone: 'wait' },
  QR_OUTSIDE: { icon: 'pin', title: 'You are outside the work place', why: 'The code works only at the place where it is shown.', todo: 'Go to the work place and scan again. If you are there, move near a window.', tone: 'bad' },
  QR_WEAK_LOCATION: { icon: 'pin', title: 'Your place is not clear', why: 'The phone does not know exactly where you are.', todo: 'Wait a moment near a window and scan again.', tone: 'wait' },
  QR_FAKE_LOCATION: { icon: 'alert', title: 'Your phone gives a false location', why: 'An app on this phone is changing your location.', todo: 'Turn that app off and scan again. HR can see this try.', tone: 'bad' },
  QR_WRONG_COMPANY: { icon: 'build', title: 'This code is from another company', why: 'You are signed in to {company}.', todo: 'Scan the code at your own work place.', tone: 'bad' },
  GPS: { icon: 'pin', title: 'Turn on your location', why: 'The app needs to see that you are at the work place. It checks only when you scan.', todo: 'Allow location while you use the app.', tone: 'wait' },
  VAGUE: { icon: 'pin', title: 'Allow your exact location', why: 'The app now gets only a rough place, and that cannot show that you are at work.', todo: 'Open settings, press Location, and turn on the exact location.', tone: 'wait' },
  CAMERA: { icon: 'camera', title: 'Let the app use the camera', why: 'The camera reads the QR code. The app does not save photos.', todo: 'Allow the camera for this app.', tone: 'wait' },
  NET: { icon: 'wifi', title: 'No internet', why: 'The code is checked at the time you scan, so the app must be online.', todo: 'Connect to Wi-Fi or mobile data, then scan again.', tone: 'wait' }
};

function Failed({ error, again }: { error: Error; again: () => void }) {
  const known = error instanceof ApiError && (error.offline ? PROBLEMS.NET : PROBLEMS[error.code || '']);
  if (known) return <Bad {...known} button={known === PROBLEMS.NET ? 'Try again' : 'Scan again'} onPress={again} ask={known === PROBLEMS.NET} />;
  return <Bad icon="alert" title="That did not work" why={errorText(error)} todo="Scan again. If it happens again, tell HR." tone="bad" button="Scan again" onPress={again} />;
}

function Bad({ icon, title, why, todo, tone, button, onPress, ask }: Problem & { button: string; onPress: () => void; ask?: boolean }) {
  const { c, t, dark } = useUi();
  const [bg, fg] = useTone(tone);
  const company = useMe().data?.company.nameEn || '';
  const space = useSafeAreaInsets();
  return (
    <Screen
      bar={dark ? 'light' : 'dark'}
      head={<View style={{ paddingTop: space.top + 10, paddingHorizontal: 20 }}><IconBtn icon="x" label={t('Close')} onPress={goBack} bg={c.card} /></View>}
      foot={(
        <>
          <Btn onPress={onPress}>{t(button)}</Btn>
          {ask && <Btn kind="sec" onPress={() => router.replace('/ask/timefix')}>{t('Ask HR to add my time')}</Btn>}
        </>
      )}
    >
      <View role="alert" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 22, paddingBottom: 20 }}>
        <Square icon={icon} size={116} bg={bg} fg={fg} />
        <View style={{ gap: 10 }}>
          <Txt heading size={28} weight={600} center>{t(title)}</Txt>
          <Txt size={16} mut center>{t(why, { company })}</Txt>
        </View>
        <Card gap={2} style={{ alignSelf: 'stretch' }}><Txt size={16} weight={600}>{t('Your attendance is not marked.')}</Txt><Txt size={16}>{t(todo)}</Txt></Card>
      </View>
    </Screen>
  );
}
