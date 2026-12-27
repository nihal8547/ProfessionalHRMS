import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { clearAlerts } from './alerts';
import { ApiError, dropTokens, get, hasTokens, postOpen, saveTokens, whenSignedOut } from './api';
import { queries } from './data';
import type { Summary } from './types';

type Auth = { state: 'loading' | 'out' | 'in'; ended: boolean; signIn: (email: string, password: string) => Promise<void>; signOut: () => Promise<void> };
const Context = createContext<Auth>({ state: 'loading', ended: false, signIn: async () => {}, signOut: async () => {} });
export const useAuth = () => useContext(Context);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Auth['state']>('loading');
  const [ended, setEnded] = useState(false);

  /** Nothing of this person may stay on the phone for the next one who signs in. */
  const leave = useCallback(async (byServer: boolean) => {
    setState('out');
    setEnded(byServer);
    queries.clear();
    await Promise.all([dropTokens(), clearAlerts(), AsyncStorage.removeItem('staff.lastNews')]).catch(() => {});
  }, []);

  useEffect(() => {
    whenSignedOut(() => leave(true));
    hasTokens().then((yes) => setState(yes ? 'in' : 'out')).catch(() => setState('out'));
  }, [leave]);

  const signIn = useCallback(async (email: string, password: string) => {
    const answer = await postOpen<{ accessToken: string; refreshToken?: string }>('/auth/login', { email: email.trim(), password });
    if (!answer.refreshToken) throw new ApiError('This login is for the HRMS on a computer. Use your staff login here.', 403);
    queries.clear();
    await saveTokens({ accessToken: answer.accessToken, refreshToken: answer.refreshToken });
    try {
      // A login without a staff record has nothing to show in this app.
      queries.setQueryData(['me'], await get<Summary>('/app/me'));
    } catch (error) {
      await dropTokens();
      throw error;
    }
    setEnded(false);
    setState('in');
  }, []);

  const value = useMemo(() => ({ state, ended, signIn, signOut: () => leave(false) }), [state, ended, signIn, leave]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
