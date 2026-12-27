// Alerts on the phone. Never asked for on opening: only when a fan taps "Turn on alerts".
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { keep, kept } from './keep';

export type AlertState = { state: 'on' | 'off' | 'denied'; token?: string };

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

const token = async () => {
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('default', { name: 'Answers, games and picks', importance: Notifications.AndroidImportance.DEFAULT });
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) throw new Error('no project id yet');
  return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
};

export const alerts = async (ask: 'state' | 'on' | 'off'): Promise<AlertState> => {
  if (ask === 'off') { const was = kept().alerts; keep({ alerts: false }); return { state: 'off', token: was ? await token().catch(() => undefined) : undefined }; }
  let p = await Notifications.getPermissionsAsync();
  if (ask === 'state') return !p.granted && !p.canAskAgain ? { state: 'denied' } : p.granted && kept().alerts ? { state: 'on', token: await token().catch(() => undefined) } : { state: 'off' };
  if (!p.granted && p.canAskAgain) p = await Notifications.requestPermissionsAsync();
  if (!p.granted) return { state: p.canAskAgain ? 'off' : 'denied' };
  const t = await token();
  keep({ alerts: true });
  return { state: 'on', token: t };
};

const path = (r: Notifications.NotificationResponse | null) => r?.notification.request.content.data?.u;
/** The page of the alert that opened the app, if one did. */
export const opener = () => { try { const u = path(Notifications.getLastNotificationResponse()); Notifications.clearLastNotificationResponse(); return u; } catch { return undefined; } };
export const onTap = (f: (u: unknown) => void) => { const s = Notifications.addNotificationResponseReceivedListener(r => f(path(r))); return () => s.remove(); };
