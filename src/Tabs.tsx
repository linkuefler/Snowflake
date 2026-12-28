import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Tab } from './bridge';
import { Icon } from './Icon';
import { C } from './look';

/** The tab bar is the phone's own. The page only says which tab is open and where something is new. */
// The vote tab is the flame, so it glows in the flame's color, as on the site.
const tint = (t: { s: string; on: boolean }) => (t.on ? (t.s === 'vote' ? C.hot : C.ice) : C.dim);

export function Tabs({ tabs, covered, bottom, onGo, onCover }: { tabs: Tab[]; covered: boolean; bottom: number; onGo: (s: string) => void; onCover: () => void }) {
  return (
    <View style={[s.bar, { paddingBottom: bottom }]} accessibilityRole="tablist">
      {tabs.map(t => (
        <Pressable key={t.s} style={s.tab} onPress={() => onGo(t.s)} accessibilityRole="tab" accessibilityState={{ selected: t.on }} accessibilityLabel={t.dot ? `${t.t}, something new` : t.t}
          accessibilityElementsHidden={covered} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}>
          {({ pressed }) => (
            <>
              <View style={pressed && s.down}>
                <Icon name={t.s} color={tint(t)} />
                {t.dot && <View style={s.dot} />}
              </View>
              <Text style={[s.word, { color: tint(t) }]} maxFontSizeMultiplier={1.3} numberOfLines={1}>{t.t}</Text>
            </>
          )}
        </Pressable>
      ))}
      {covered && <Pressable style={s.cover} onPress={onCover} accessibilityRole="button" accessibilityLabel="Close" />}
    </View>
  );
}
const s = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: C.bg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#26282c' },
  tab: { flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 3 },
  down: { transform: [{ scale: 0.88 }] },
  word: { fontSize: 11, fontWeight: '600' },
  dot: { position: 'absolute', top: -2, right: -6, width: 9, height: 9, borderRadius: 5, backgroundColor: C.hot, borderWidth: 1.5, borderColor: C.bg },
  cover: { ...StyleSheet.absoluteFill, backgroundColor: '#000000bb' },
});
