import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Flake } from './Icon';
import { kept } from './keep';
import { C } from './look';

const ago = (at: number) => { const m = Math.round((Date.now() - at) / 6e4); return m < 2 ? 'a moment ago' : m < 60 ? `${m} minutes ago` : m < 90 ? 'an hour ago' : m < 2880 ? `${Math.round(m / 60)} hours ago` : `${Math.round(m / 1440)} days ago`; };

/** No connection, or the site is down: the last scores this phone saw, and a way to try again. */
export function Offline({ down, busy, onRetry }: { down: boolean; busy: boolean; onRetry: () => void }) {
  const { games = [], at = 0 } = kept();
  return (
    <ScrollView style={s.all} contentContainerStyle={s.in}>
      <Flake size={52} color={C.ice} hot={C.hot} />
      <Text style={s.h} accessibilityRole="header">{down ? 'Injury timeout' : 'No signal'}</Text>
      <Text style={s.p}>{down ? 'The site is down for a moment. Your votes and comments are safe.' : 'Check your connection. Your votes and comments are safe.'}</Text>
      <Pressable style={({ pressed }) => [s.btn, (pressed || busy) && s.off]} onPress={onRetry} disabled={busy} accessibilityRole="button" accessibilityState={{ busy }}>
        <Text style={s.btnt}>{busy ? 'Trying' : 'Try again'}</Text>
      </Pressable>
      {games.length > 0 && (
        <View style={s.box}>
          <Text style={s.when}>Scores from {ago(at)}</Text>
          {games.map((g, i) => (
            <View key={i} style={s.row} accessible accessibilityLabel={`${g.a} ${g.as}, ${g.b} ${g.bs}, ${g.s}`}>
              <Text style={s.team}>{g.a}</Text><Text style={s.n}>{g.as}</Text><Text style={s.st}>{g.s}</Text><Text style={s.n}>{g.bs}</Text><Text style={[s.team, s.right]}>{g.b}</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
const s = StyleSheet.create({
  all: { ...StyleSheet.absoluteFill, backgroundColor: C.bg },
  in: { alignItems: 'center', paddingHorizontal: 24, paddingTop: 96, paddingBottom: 40 },
  h: { color: C.ink, fontSize: 26, fontWeight: '700', marginTop: 20 },
  p: { color: C.mid, fontSize: 16, lineHeight: 22, textAlign: 'center', marginTop: 8 },
  btn: { backgroundColor: C.ice, borderRadius: 24, minHeight: 48, paddingHorizontal: 32, justifyContent: 'center', marginTop: 22 },
  off: { opacity: 0.6 },
  btnt: { color: C.onIce, fontSize: 16, fontWeight: '700' },
  box: { alignSelf: 'stretch', marginTop: 40 },
  when: { color: C.dim, fontSize: 14, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 46, borderTopWidth: 1, borderTopColor: C.line },
  team: { color: C.ink, fontSize: 16, fontWeight: '600', width: 52 },
  right: { textAlign: 'right' },
  n: { color: C.ink, fontSize: 18, fontWeight: '700', width: 34, textAlign: 'center' },
  st: { color: C.dim, fontSize: 14, flex: 1, textAlign: 'center' },
});
