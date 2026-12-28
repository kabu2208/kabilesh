import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export function parseExpiryDate(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 9, 0, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const existing = await Notifications.getPermissionsAsync();
  if (existing.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function scheduleExpiryReminder(
  itemTitle: string,
  expiryDate: string
): Promise<{ id: string | null; reason?: string }> {
  if (Platform.OS === 'web') {
    return {
      id: null,
      reason: 'Local push reminders are available on Android/iOS devices.',
    };
  }

  const parsed = parseExpiryDate(expiryDate);
  if (!parsed) {
    return { id: null, reason: 'Use date format YYYY-MM-DD.' };
  }

  const granted = await ensureNotificationPermission();
  if (!granted) {
    return {
      id: null,
      reason: 'Notification permission was denied on this device.',
    };
  }

  const now = Date.now();
  const sevenDaysBefore = new Date(parsed.getTime() - 7 * 24 * 60 * 60 * 1000);
  const triggerDate =
    sevenDaysBefore.getTime() > now + 60_000 ? sevenDaysBefore : parsed;

  if (triggerDate.getTime() <= now + 60_000) {
    return {
      id: null,
      reason: 'Expiry date has already passed or is too close to schedule.',
    };
  }

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Go-Bag Expiry Reminder',
      body: `"${itemTitle}" expires on ${expiryDate}. Check and replace it.`,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
    },
  });

  return { id };
}

export async function cancelExpiryReminder(reminderId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(reminderId);
  } catch {
    // Ignore already-fired or unknown notification IDs.
  }
}
