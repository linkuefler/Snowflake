// What the page may ask the phone for. Anything else is ignored.
export type Tab = { s: string; t: string; on: boolean; dot: boolean };
export type Game = { a: string; as: string; b: string; bs: string; s: string };
export type Ask =
  | { do: 'tabs'; l: Tab[]; sheet: boolean; home: boolean; at: string }
  | { do: 'games'; l: Game[] }
  | { do: 'buzz'; k: 'light' | 'success' }
  | { do: 'settings' }
  | { do: 'share'; id: number; title: string; text: string; url: string }
  | { do: 'file'; id: number; name: string; type: string; data: string }
  | { do: 'alerts'; id: number; ask: 'state' | 'on' | 'off' };

const str = (x: unknown, n: number) => (typeof x === 'string' ? x.slice(0, n) : '');

export const read = (raw: string): Ask | null => {
  let m: any;
  try { m = JSON.parse(raw); } catch { return null; }
  if (!m || typeof m !== 'object') return null;
  const id = Number.isInteger(m.id) && m.id > 0 ? (m.id as number) : 0;
  switch (m.do) {
    case 'tabs': {
      if (!Array.isArray(m.l)) return null;
      const l = m.l.slice(0, 5).map((x: any) => ({ s: str(x?.s, 20), t: str(x?.t, 12), on: !!x?.on, dot: !!x?.dot })).filter((x: Tab) => /^[a-z]+$/.test(x.s) && x.t);
      return l.length ? { do: 'tabs', l, sheet: !!m.sheet, home: !!m.home, at: /^[a-z0-9-]{1,80}$/.test(m.at) ? m.at : '' } : null;
    }
    case 'games':
      return Array.isArray(m.l) ? { do: 'games', l: m.l.slice(0, 20).map((x: any) => ({ a: str(x?.a, 4), as: str(x?.as, 3), b: str(x?.b, 4), bs: str(x?.bs, 3), s: str(x?.s, 24) })) } : null;
    case 'buzz':
      return m.k === 'light' || m.k === 'success' ? { do: 'buzz', k: m.k } : null;
    case 'settings':
      return { do: 'settings' };
    case 'share':
      return id ? { do: 'share', id, title: str(m.title, 200), text: str(m.text, 1000), url: str(m.url, 1000) } : null;
    case 'file':
      return id && /^image\/(png|jpeg)$/.test(m.type) && typeof m.data === 'string' && m.data.length < 14e6
        ? { do: 'file', id, name: str(m.name, 80).replace(/[^\w.-]/g, '-') || 'snowflake.png', type: m.type, data: m.data } : null;
    case 'alerts':
      return id && ['state', 'on', 'off'].includes(m.ask) ? { do: 'alerts', id, ask: m.ask } : null;
  }
  return null;
};

const js = (x: unknown) => JSON.stringify(x ?? null).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');
export const answer = (id: number, ok: boolean, d: unknown) => `window.SNOWFLAKE_APP&&SNOWFLAKE_APP.answer(${id},${ok},${js(d)});true`;
export const go = (slug: string) => `window.SNOWFLAKE_APP?SNOWFLAKE_APP.go(${js(slug)}):location.hash=${js(slug)};true`;
/** Back in the app: look again whether alerts are allowed, and get what is new. */
export const back = 'window.SNOWFLAKE_ALERTS&&SNOWFLAKE_ALERTS.look();true';
/** Android's back button, the page's own way: also right when an alert opened the app on this page. */
export const pageBack = 'window.SNOWFLAKE_APP&&SNOWFLAKE_APP.back();true';
export const shutSheet = 'window.SNOWFLAKE_APP&&SNOWFLAKE_APP.shut();true';
