import { Platform } from 'react-native';
import { File } from 'expo-file-system';
import { dropSecret, readSecret, writeSecret } from './store';

const BASE = (process.env.EXPO_PUBLIC_API_URL || 'https://hrms.webbea.qa/api/v1').replace(/\/$/, '');
const ORIGIN = BASE.replace(/\/api\/v1$/, '');
const ACCESS = 'staff.access';
const REFRESH = 'staff.refresh';

export class ApiError extends Error {
  /** `status` 0 means the server could not be reached. `code` is the server's own word, such as QR_EXPIRED. */
  constructor(message: string, readonly status: number, readonly code?: string) {
    super(message);
  }
  get offline() {
    return this.status === 0;
  }
}

/** Photos and papers may be saved as a full link, a data link, or a path on our server. */
export const fileUrl = (path?: string | null) => (!path ? undefined : /^(https?:|data:)/.test(path) ? path : `${ORIGIN}/${path.replace(/^\//, '')}`);

let access: string | null | undefined;
let onSignedOut = () => {};
let refreshing: Promise<boolean> | null = null;

export const whenSignedOut = (fn: () => void) => {
  onSignedOut = fn;
};

export const saveTokens = async (tokens: { accessToken: string; refreshToken: string }) => {
  access = tokens.accessToken;
  await Promise.all([writeSecret(ACCESS, tokens.accessToken), writeSecret(REFRESH, tokens.refreshToken)]);
};

export const dropTokens = async () => {
  access = null;
  await Promise.all([dropSecret(ACCESS), dropSecret(REFRESH)]);
};

export const hasTokens = async () => Boolean(await readSecret(REFRESH));

const send = async (path: string, init: RequestInit) => {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 25000);
  try {
    const response = await fetch(BASE + path, {
      ...init,
      signal: stop.signal,
      headers: { 'x-client-type': 'mobile', ...(access ? { Authorization: `Bearer ${access}` } : {}), ...(init.headers as Record<string, string>) }
    });
    const text = await response.text();
    let body: any = null;
    try {
      body = JSON.parse(text);
    } catch {
      // A proxy error page, not our server
    }
    return { status: response.status, body };
  } catch {
    throw new ApiError('No internet, or the HRMS does not answer. Try again.', 0);
  } finally {
    clearTimeout(timer);
  }
};

/** One refresh at a time. False only when the server says the login has ended. */
const refresh = () => {
  refreshing ??= (async () => {
    const token = await readSecret(REFRESH);
    if (!token) return false;
    const { status, body } = await send('/auth/refresh', {
      method: 'POST', body: JSON.stringify({ refreshToken: token }), headers: { 'Content-Type': 'application/json' }
    });
    if (status >= 500 || !body) throw new ApiError('The HRMS does not answer. Try again.', status);
    if (!body.accessToken || !body.refreshToken) return false;
    await saveTokens(body);
    return true;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
};

const readable = (body: any, status: number) => {
  // Field errors come as a list. The first one is written for people, without the field name in front.
  const first = body?.errors?.[0]?.message;
  return first || body?.message || body?.error || (status >= 500 ? 'The HRMS has a problem. Try again in a minute.' : 'That did not work. Try again.');
};

const call = async <T>(method: string, path: string, data?: unknown, signedIn = true): Promise<T> => {
  if (access === undefined) access = await readSecret(ACCESS);
  const form = data instanceof FormData;
  const init = {
    method,
    body: data === undefined ? undefined : form ? data : JSON.stringify(data),
    headers: data === undefined || form ? {} : { 'Content-Type': 'application/json' }
  } as RequestInit;

  let answer = await send(path, init);
  if (answer.status === 401 && signedIn) {
    if (await refresh()) answer = await send(path, init);
    if (answer.status === 401) {
      onSignedOut();
      throw new ApiError('Please sign in again.', 401);
    }
  }
  const { status, body } = answer;
  if (status < 200 || status > 299 || !body) throw new ApiError(readable(body, status), status, body?.code);
  return body;
};

export const get = async <T>(path: string) => (await call<{ data: T }>('GET', path)).data;
export const post = async <T = unknown>(path: string, data: unknown = {}) => (await call<{ data: T }>('POST', path, data)).data;
export const put = async <T = unknown>(path: string, data: unknown) => (await call<{ data: T }>('PUT', path, data)).data;
export const del = (path: string) => call('DELETE', path);

/** Calls that must not start a token refresh: sign in and forgot password. */
export const postOpen = <T>(path: string, data: unknown) => call<T>('POST', path, data, false);

/** Sends a photo from the phone and gives back its path on the server. */
export const uploadPhoto = async (uri: string) => {
  const form = new FormData();
  if (Platform.OS === 'web') form.append('image', await (await fetch(uri)).blob(), 'photo.jpg');
  else form.append('image', new File(uri) as unknown as Blob, 'photo.jpg');
  return (await call<{ data: { url: string } }>('POST', '/upload/image', form)).data.url;
};
