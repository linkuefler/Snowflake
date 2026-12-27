import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { BackHandler, Linking, Share } from 'react-native';
import App from '../App';
import { read } from '../src/bridge';
import { ours, SITE, slugOf } from '../src/site';

let mockWeb: any; const mockRun = jest.fn(), mockFiles: Record<string, string> = {};
jest.mock('react-native-webview', () => { const React = require('react'), { View } = require('react-native');
  return { WebView: React.forwardRef((p: any, r: any) => { mockWeb = p; React.useImperativeHandle(r, () => ({ injectJavaScript: mockRun })); return <View testID="web" />; }) }; });
jest.mock('react-native-safe-area-context', () => ({ SafeAreaProvider: ({ children }: any) => children, useSafeAreaInsets: () => ({ top: 47, bottom: 34, left: 0, right: 0 }) }));
jest.mock('expo-file-system', () => ({ Paths: { document: 'doc', cache: 'cache' }, File: class { uri: string; constructor(d: string, n: string) { this.uri = d + '/' + n; } get exists() { return this.uri in mockFiles; } textSync() { return mockFiles[this.uri]; } write(t: string) { mockFiles[this.uri] = t; } delete() { delete mockFiles[this.uri]; } } }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn(async () => {}) }));
jest.mock('expo-haptics', () => ({ selectionAsync: jest.fn(async () => {}), impactAsync: jest.fn(async () => {}), notificationAsync: jest.fn(async () => {}), ImpactFeedbackStyle: { Light: 'light' }, NotificationFeedbackType: { Success: 'success' } }));
jest.mock('expo-splash-screen', () => ({ preventAutoHideAsync: jest.fn(async () => {}), hideAsync: jest.fn(async () => {}) }));
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { version: '1.0.0', extra: { eas: { projectId: 'p' } } } } }));
jest.mock('expo-notifications', () => ({ setNotificationHandler: jest.fn(), setNotificationChannelAsync: jest.fn(), getPermissionsAsync: jest.fn(async () => ({ granted: false, canAskAgain: true })), requestPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })), getExpoPushTokenAsync: jest.fn(async () => ({ data: 'ExponentPushToken[abcdefghijkl]' })), getLastNotificationResponse: jest.fn(() => null), clearLastNotificationResponse: jest.fn(), addNotificationResponseReceivedListener: jest.fn(() => ({ remove() {} })), AndroidImportance: { DEFAULT: 3 } }));

const say = (m: object, url = SITE + '/') => act(async () => { mockWeb.onMessage({ nativeEvent: { url, data: JSON.stringify(m) } }); });
const TABS = (on = 'home', x = {}) => ({ do: 'tabs', sheet: false, home: on === 'home', l: ['home', 'vote', 'talk', 'search', 'me'].map(s => ({ s, t: s === 'search' ? 'Find' : s[0].toUpperCase() + s.slice(1), on: s === on, dot: s === 'talk' })), ...x });
const open = async () => { await render(<App />); await waitFor(() => screen.getByTestId('web')); };
beforeEach(() => { jest.clearAllMocks(); for (const k in mockFiles) delete mockFiles[k]; jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null); jest.spyOn(Linking, 'openURL').mockResolvedValue(true as never); });

test('addresses', () => {
  expect(slugOf('/g/lar-sea')).toBe('g-lar-sea'); expect(slugOf('/#activity')).toBe('activity'); expect(slugOf(SITE + '/p/sea-sam-darnold')).toBe('p-sea-sam-darnold');
  expect(slugOf('snowflakefans://g/lar-sea')).toBe('g-lar-sea'); expect(slugOf('https://evil.example/g/lar-sea')).toBe(''); expect(slugOf("/#');alert(1)")).toBe('home');
  expect(ours(SITE + '/x')).toBe(true); expect(ours(SITE + '.evil.example/')).toBe(false); expect(ours('javascript:alert(1)')).toBe(false);
});
test('only known requests are read', () => {
  expect(read('nope')).toBeNull(); expect(read('{"do":"wipe"}')).toBeNull(); expect(read('{"do":"file","id":1,"type":"text/html","data":"x"}')).toBeNull(); expect(read('{"do":"share"}')).toBeNull();
  expect((read('{"do":"file","id":1,"type":"image/png","data":"x","name":"../../a b.png"}') as any).name).toBe('..-..-a-b.png');
});
test('opens the site as our app, nothing else', async () => {
  await open(); expect(mockWeb.source.uri).toBe(SITE + '/'); expect(mockWeb.applicationNameForUserAgent).toMatch(/^SnowflakeFansApp\/1\.0\.0 \((ios|android)\)$/); expect(mockWeb.thirdPartyCookiesEnabled).toBe(false);
  expect(mockWeb.onShouldStartLoadWithRequest({ url: SITE + '/g/lar-sea', isTopFrame: true })).toBe(true);
  expect(mockWeb.onShouldStartLoadWithRequest({ url: 'https://github.com/nflverse', isTopFrame: true })).toBe(false); expect(Linking.openURL).toHaveBeenCalledWith('https://github.com/nflverse');
  expect(mockWeb.onShouldStartLoadWithRequest({ url: 'mailto:a@b.c', isTopFrame: true })).toBe(false); expect(mockWeb.onShouldStartLoadWithRequest({ url: SITE + '/cal/sea.ics', isTopFrame: true })).toBe(false);
  expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
});
test('tabs follow the page and drive it', async () => {
  await open(); await say(TABS('vote')); expect(screen.getByLabelText('Vote').props.accessibilityState).toEqual({ selected: true }); screen.getByLabelText('Talk, something new');
  await fireEvent.press(screen.getByLabelText('Me')); expect(mockRun).toHaveBeenLastCalledWith(expect.stringContaining('go("me")')); expect(Haptics.selectionAsync).toHaveBeenCalled();
  await say(TABS('vote', { sheet: true })); await fireEvent.press(screen.getByLabelText('Close')); expect(mockRun).toHaveBeenLastCalledWith(expect.stringContaining('.shut()'));
});
test('a strange page gets nothing', async () => { await open(); await say({ do: 'buzz', k: 'light' }, 'https://evil.example/'); expect(Haptics.impactAsync).not.toHaveBeenCalled(); await say({ do: 'buzz', k: 'light' }); expect(Haptics.impactAsync).toHaveBeenCalled(); });
test('sharing', async () => {
  const s = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'dismissedAction' } as never); await open(); await say({ do: 'share', id: 4, title: 'T', text: 'Hi', url: SITE });
  await waitFor(() => expect(mockRun).toHaveBeenCalledWith(expect.stringContaining('answer(4,true,"closed")'))); expect(s).toHaveBeenCalled();
  await say({ do: 'file', id: 5, name: 'my picks.png', type: 'image/png', data: 'AAAA' }); await waitFor(() => expect(mockRun).toHaveBeenCalledWith(expect.stringContaining('answer(5,true,"shared")'))); expect(mockFiles['cache/my-picks.png']).toBe('AAAA');
});
test('alerts are only asked for when the fan wants them, and can be turned off', async () => {
  await open(); await say({ do: 'alerts', id: 1, ask: 'state' }); await waitFor(() => expect(mockRun).toHaveBeenCalledWith(expect.stringContaining('answer(1,true,{"state":"off"})'))); expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  await say({ do: 'alerts', id: 2, ask: 'on' }); await waitFor(() => expect(mockRun).toHaveBeenCalledWith(expect.stringContaining('"state":"on","token":"ExponentPushToken[abcdefghijkl]"')));
  await say({ do: 'alerts', id: 3, ask: 'off' }); await waitFor(() => expect(mockRun).toHaveBeenCalledWith(expect.stringContaining('answer(3,true,{"state":"off","token"')));
  (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ granted: true, canAskAgain: true }); await say({ do: 'alerts', id: 4, ask: 'state' }); await waitFor(() => expect(mockRun).toHaveBeenCalledWith(expect.stringContaining('answer(4,true,{"state":"off"})')));
});
test('no connection: last scores and try again', async () => {
  await open(); await say(TABS()); await say({ do: 'games', l: [{ a: 'LAR', as: '13', b: 'SEA', bs: '20', s: 'Final Sat' }] });
  await act(async () => mockWeb.onError()); screen.getByText('No signal'); screen.getByLabelText('LAR 13, SEA 20, Final Sat'); expect(screen.queryByLabelText('Home')).toBeNull();
  await fireEvent.press(screen.getByText('Try again')); await say(TABS()); expect(screen.queryByText('No signal')).toBeNull(); screen.getByLabelText('Home');
  await act(async () => mockWeb.onHttpError({ nativeEvent: { statusCode: 404, url: SITE + '/x' } })); expect(screen.queryByText('Injury timeout')).toBeNull();
  await act(async () => mockWeb.onHttpError({ nativeEvent: { statusCode: 502, url: SITE + '/' } })); screen.getByText('Injury timeout');
});
test('an alert opens its game', async () => { (Notifications.getLastNotificationResponse as jest.Mock).mockReturnValueOnce({ notification: { request: { content: { data: { u: '/g/was-min' } } } } }); await open(); expect(mockWeb.source.uri).toBe(SITE + '/#g-was-min'); });
test('a tapped alert while the page is still loading waits for it', async () => {
  let tap: any; (Notifications.addNotificationResponseReceivedListener as jest.Mock).mockImplementationOnce(f => { tap = f; return { remove() {} }; }); await open(); await act(async () => tap({ notification: { request: { content: { data: { u: '/#activity' } } } } }));
  expect(mockRun).not.toHaveBeenCalled(); await say(TABS()); expect(mockRun).toHaveBeenCalledWith(expect.stringContaining('go("activity")'));
});
test("Android's back button", async () => {
  let back: any; jest.spyOn(BackHandler, 'addEventListener').mockImplementation(((_: string, f: any) => { back = f; return { remove() {} }; }) as any); await open(); await say(TABS('home')); expect(back()).toBe(false);
  await say(TABS('home', { sheet: true })); expect(back()).toBe(true); expect(mockRun).toHaveBeenLastCalledWith(expect.stringContaining('.shut()')); await say(TABS('vote')); expect(back()).toBe(true); expect(mockRun).toHaveBeenLastCalledWith(expect.stringContaining('.back()'));
});
test('a page the phone threw away comes back where the fan was', async () => {
  await open(); await say(TABS('vote', { at: 'g-lar-sea' })); await act(async () => mockWeb.onContentProcessDidTerminate()); expect(mockWeb.source.uri).toBe(SITE + '/#g-lar-sea');
  await say(TABS('home', { at: 'home' })); await act(async () => mockWeb.onRenderProcessGone()); expect(mockWeb.source.uri).toBe(SITE + '/');
  await say(TABS('home', { at: '"><script>' })); await act(async () => mockWeb.onRenderProcessGone()); expect(mockWeb.source.uri).toBe(SITE + '/');
});
test('blocked alerts: the way to the settings', async () => { const f = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined as never); await open(); await say({ do: 'settings' }); expect(f).toHaveBeenCalled(); });
