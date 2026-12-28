// Snowflake Fans on a phone. The feed is the site's; tabs, buzzes, sharing, alerts, the back button and the screen without a connection are the phone's.
import * as Haptics from 'expo-haptics';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import Constants from 'expo-constants';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Linking, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { alerts, onTap, opener } from './src/alerts';
import { answer, back, go, pageBack, read, shutSheet, type Ask, type Tab } from './src/bridge';
import { keep } from './src/keep';
import { C } from './src/look';
import { Offline } from './src/Offline';
import { shareFile, shareLink } from './src/share';
import { ours, SITE, slugOf } from './src/site';
import { Tabs } from './src/Tabs';

SplashScreen.preventAutoHideAsync().catch(() => {});
const START: Tab[] = [['home', 'Home'], ['vote', 'Vote'], ['talk', 'Talk'], ['search', 'Find'], ['me', 'Me']].map(([s, t]) => ({ s, t, on: s === 'home', dot: false }));
const AGENT = `SnowflakeFansApp/${Constants.expoConfig?.version ?? '1.0.0'} (${Platform.OS})`;

function Main() {
  const web = useRef<WebView<{}>>(null), inset = useSafeAreaInsets();
  const [first] = useState(() => slugOf(opener())), [start, setStart] = useState<string | null>(first && first !== 'home' ? first : null);
  const [tabs, setTabs] = useState(START), [sheet, setSheet] = useState(false), home = useRef(true), sheetRef = useRef(false), ready = useRef(false), later = useRef(''), at = useRef('');
  const [lost, setLost] = useState<'' | 'signal' | 'down'>(''), [busy, setBusy] = useState(false), [round, setRound] = useState(0);
  const run = useCallback((js: string) => web.current?.injectJavaScript(js), []);
  const show = useCallback((slug: string) => { if (!slug) return; if (ready.current) run(go(slug)); else later.current = slug; }, [run]);

  // A link or an alert opened the app, or arrives while it is open.
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    Linking.getInitialURL().then(u => { const s = u ? slugOf(u) : ''; if (s && s !== 'home') setStart(was => was ?? s); }).catch(() => {}).finally(() => setAsked(true));
    const a = Linking.addEventListener('url', e => show(slugOf(e.url))), b = onTap(u => show(slugOf(u)));
    const hide = setTimeout(() => SplashScreen.hideAsync().catch(() => {}), 8000);
    return () => { a.remove(); b(); clearTimeout(hide); };
  }, [show]);

  // Android's back: first the sheet, then the page before, then out of the app.
  useEffect(() => {
    const b = BackHandler.addEventListener('hardwareBackPress', () => {
      if (lost) return false;
      if (sheetRef.current) { run(shutSheet); return true; }
      if (home.current) return false;
      run(pageBack); return true;
    });
    return () => b.remove();
  }, [lost, run]);

  // Loads the page again, at the place where the fan was.
  const retry = useCallback(() => { setBusy(true); ready.current = false; if (at.current) setStart(at.current === 'home' ? null : at.current); setRound(n => n + 1); }, []);
  // Back in the app after losing the connection: try by ourselves.
  useEffect(() => { const s = AppState.addEventListener('change', x => { if (x !== 'active') return; if (lost) retry(); else if (ready.current) run(back); }); return () => s.remove(); }, [lost, retry, run]);

  const reply = useCallback(async (id: number, f: () => Promise<unknown>) => {
    try { const d = await f(); run(answer(id, true, d)); } catch (e) { run(answer(id, false, String((e as Error)?.message ?? e).slice(0, 200))); }
  }, [run]);
  const handle = (m: Ask) => {
    switch (m.do) {
      case 'tabs':
        setTabs(m.l); setSheet(m.sheet); sheetRef.current = m.sheet; home.current = m.home; if (m.at) at.current = m.at;
        if (!ready.current) { ready.current = true; setLost(''); setBusy(false); SplashScreen.hideAsync().catch(() => {}); if (later.current) { run(go(later.current)); later.current = ''; } }
        return;
      case 'games': return keep({ games: m.l, at: Date.now() });
      case 'buzz': return void (m.k === 'success' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)).catch(() => {});
      case 'settings': return void Linking.openSettings().catch(() => {});
      case 'share': return void reply(m.id, () => shareLink(m));
      case 'file': return void reply(m.id, () => shareFile(m));
      case 'alerts': return void reply(m.id, () => alerts(m.ask));
    }
  };
  const onMessage = (e: WebViewMessageEvent) => { if (!ours(e.nativeEvent.url)) return; const m = read(e.nativeEvent.data); if (m) handle(m); };
  const fail = (why: 'signal' | 'down') => { ready.current = false; setBusy(false); setLost(why); setTabs(START); SplashScreen.hideAsync().catch(() => {}); };

  // The page came but never said hello: say so and offer another try. If it turns up late, it still opens.
  useEffect(() => { if (!asked) return; const t = setTimeout(() => { if (!ready.current) fail('signal'); }, 15000); return () => clearTimeout(t); }, [asked, round]);

  return (
    <View style={[s.all, { paddingTop: inset.top }]}>
      <StatusBar style="light" />
      <View style={s.all}>
        {asked && (
          <WebView<{}>
            key={round} ref={web} style={s.web} containerStyle={s.web}
            source={{ uri: SITE + (start ? `/#${start}` : '/') }}
            applicationNameForUserAgent={AGENT}
            originWhitelist={['https://*', 'http://*', 'mailto:*']}
            onShouldStartLoadWithRequest={r => {
              if (ours(r.url) && !/\/cal\/|\.ics(\?|$)/.test(r.url)) return true;
              if (r.isTopFrame !== false && /^(https?|mailto|webcal):/i.test(r.url)) Linking.openURL(r.url).catch(() => {});
              return r.url === 'about:blank';
            }}
            onMessage={onMessage}
            onError={() => fail('signal')}
            onHttpError={e => { if (e.nativeEvent.statusCode >= 500 && ours(e.nativeEvent.url)) fail('down'); }}
            onContentProcessDidTerminate={() => retry()}
            onRenderProcessGone={() => retry()}
            sharedCookiesEnabled thirdPartyCookiesEnabled={false} domStorageEnabled
            setSupportMultipleWindows={false} allowsBackForwardNavigationGestures allowsLinkPreview={false} pullToRefreshEnabled={!sheet} refreshControlLightMode
            keyboardDisplayRequiresUserAction={false} hideKeyboardAccessoryView
            automaticallyAdjustContentInsets={false} contentInsetAdjustmentBehavior="never" overScrollMode="never"
            webviewDebuggingEnabled={__DEV__}
          />
        )}
        {!!lost && <Offline down={lost === 'down'} busy={busy} onRetry={retry} />}
      </View>
      {!lost && <Tabs tabs={tabs} covered={sheet} bottom={inset.bottom} onCover={() => run(shutSheet)} onGo={t => { Haptics.selectionAsync().catch(() => {}); show(t); }} />}
    </View>
  );
}

export default function App() { return <SafeAreaProvider><Main /></SafeAreaProvider>; }
const s = StyleSheet.create({ all: { flex: 1, backgroundColor: C.bg }, web: { flex: 1, backgroundColor: C.bg } });
