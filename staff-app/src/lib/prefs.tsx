import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { Colors, DARK, LIGHT } from '../ui/theme';
import { ML } from './ml';

export type Prefs = {
  lang: 'en' | 'ml';
  screen: 'auto' | 'light' | 'dark';
  shiftAlert: boolean;
  outAlert: boolean;
  scheduleAlert: boolean;
  newsAlert: boolean;
  lock: boolean;
};
const START: Prefs = { lang: 'en', screen: 'auto', shiftAlert: true, outAlert: true, scheduleAlert: true, newsAlert: true, lock: false };
const KEY = 'staff.prefs';

/** Also read by the background task, which runs without any screen. */
export const readPrefs = async (): Promise<Prefs> => {
  try {
    return { ...START, ...JSON.parse((await AsyncStorage.getItem(KEY)) || '{}') };
  } catch {
    return START;
  }
};

type Vars = Record<string, string | number>;
export type Translate = (text: string, vars?: Vars) => string;
/** The English words are the key. `{name}` in them is filled from `vars`. */
export const translator = (lang: Prefs['lang']): Translate => (text, vars) => {
  const found = lang === 'ml' ? ML[text] || text : text;
  return vars ? found.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? '')) : found;
};

type Ui = { prefs: Prefs; ready: boolean; change: (part: Partial<Prefs>) => void; c: Colors; dark: boolean; t: Translate };
const Context = createContext<Ui>({ prefs: START, ready: false, change: () => {}, c: LIGHT, dark: false, t: translator('en') });
export const useUi = () => useContext(Context);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState(START);
  const [ready, setReady] = useState(false);
  const phoneDark = useColorScheme() === 'dark';

  useEffect(() => {
    readPrefs().then((saved) => {
      setPrefs(saved);
      setReady(true);
    });
  }, []);

  const dark = prefs.screen === 'auto' ? phoneDark : prefs.screen === 'dark';
  const value = useMemo<Ui>(() => ({
    prefs, ready, dark, c: dark ? DARK : LIGHT, t: translator(prefs.lang),
    change: (part) => setPrefs((now) => {
      const next = { ...now, ...part };
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    })
  }), [prefs, ready, dark]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
