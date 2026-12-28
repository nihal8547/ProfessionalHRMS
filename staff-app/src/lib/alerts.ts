import AsyncStorage from '@react-native-async-storage/async-storage';
import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { get, hasTokens } from './api';
import { Prefs, readPrefs, translator } from './prefs';
import { momentOf, plusDays, shiftEnd } from './time';
import type { Day, Home, News } from './types';

/**
 * Alerts are made on the phone itself, so no Google or Apple push account is needed. Shift reminders are planned ahead.
 * News is looked for while the app is open, and by a background task that the phone runs when it chooses,
 * at most every 15 minutes.
 */
const TASK = 'staff-news';
const LAST = 'staff.lastNews';
const CHANNEL = 'work';
const works = Platform.OS !== 'web';

export const PAGE: Record<News['kind'], string> = {
  SCHEDULE: '/time?tab=schedule', REQUEST: '/requests', PAYSLIP: '/payslips', LETTER: '/papers', PAPER: '/papers', REVIEW: '/reviews'
};

if (works) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false })
  });
  // Tasks must be defined when the file loads, because the phone may start the app only for this.
  TaskManager.defineTask(TASK, async () => {
    try {
      if (await hasTokens()) await showNews(true);
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

let planned = '';
/** Called once after sign in. Asks for permission the first time. */
export const startAlerts = async () => {
  if (!works) return;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Work', importance: AndroidImportance.HIGH });
  }
  await Notifications.requestPermissionsAsync();
  if (await BackgroundTask.getStatusAsync() === BackgroundTask.BackgroundTaskStatus.Available) {
    await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 15 });
  }
};

export const clearAlerts = async () => {
  planned = '';
  if (!works) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
  if (await TaskManager.isTaskRegisteredAsync(TASK)) await BackgroundTask.unregisterTaskAsync(TASK);
};

/** Plans the reminders of the coming days again, each time the schedule, the scans or the choices changed. */
export const planShiftAlerts = async (home: Home, prefs: Prefs) => {
  if (!works) return;
  const t = translator(prefs.lang);
  const list = home.days.filter((d) => d.date >= home.today && d.date <= plusDays(home.today, 14)).flatMap((d) => shiftAlerts(d, prefs, t));
  const coming = list.filter((a) => a.at > new Date()).slice(0, 40); // iOS keeps at most 64
  const mark = JSON.stringify(coming);
  if (mark === planned) return;
  planned = mark;
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const { at, title, body, page } of coming) {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, data: { page } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL }
    });
  }
};

const shiftAlerts = (d: Day, prefs: Prefs, t: ReturnType<typeof translator>) => {
  if (!d.shift || d.off || d.leave || d.holiday) return [];
  const start = momentOf(d.date, d.shift.start);
  const last = shiftEnd(d.shift);
  const end = momentOf(last < d.shift.start ? plusDays(d.date, 1) : d.date, last);
  return [
    ...(prefs.shiftAlert && !d.in ? [{ at: new Date(start.getTime() - 15 * 60000), title: t('Your shift starts at {time}', { time: d.shift.start }), body: t('Scan the QR code when you arrive.'), page: '/scan' }] : []),
    ...(prefs.outAlert && !d.out ? [{ at: end, title: t('Your shift is over'), body: t('Remember to scan the QR code when you leave.'), page: '/scan' }] : [])
  ];
};

/** Shows news that this phone has not shown yet. The first run only remembers where it is, so old news stays quiet. */
export const showNews = async (background = false) => {
  if (!works) return;
  const [news, prefs, last] = await Promise.all([get<News[]>('/app/news'), readPrefs(), AsyncStorage.getItem(LAST)]);
  const newest = news[0]?.createdAt || new Date(0).toISOString();
  await AsyncStorage.setItem(LAST, last && last > newest ? last : newest);
  if (!last) return;
  const t = translator(prefs.lang);
  const fresh = news.filter((n) => !n.readAt && n.createdAt > last && (n.kind === 'SCHEDULE' ? prefs.scheduleAlert : prefs.newsAlert));
  for (const n of fresh.slice(0, 5).reverse()) {
    await Notifications.scheduleNotificationAsync({
      content: { title: t(n.title), body: n.body, data: { page: PAGE[n.kind] } },
      trigger: background || Platform.OS === 'android' ? { channelId: CHANNEL } : null
    });
  }
};
