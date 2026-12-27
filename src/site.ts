// Where the app gets its pages from. Everything else in the app follows from this one address.
export const SITE = process.env.EXPO_PUBLIC_SITE || 'https://snowflake-fans.up.railway.app';

const host = (u: string) => /^https?:\/\/([^/?#]+)/i.exec(u)?.[1].toLowerCase() ?? '';
/** Is this address one of our own pages? */
export const ours = (u: string) => !!host(u) && host(u) === host(SITE);

/** Turns an address or an alert's path into the page's own short name: /g/lar-sea -> g-lar-sea, /#activity -> activity. */
export const slugOf = (u: unknown): string => {
  if (typeof u !== 'string') return '';
  const path = u.replace(/^snowflakefans:\/\/+/, '/').replace(/^https?:\/\/[^/?#]+/i, '') || '/';
  if (/^https?:/i.test(u) && !ours(u)) return '';
  const deep = /^\/([gp])\/([a-z0-9-]{1,80})\/?(?:[?#]|$)/.exec(path);
  if (deep) return `${deep[1]}-${deep[2]}`;
  const hash = /^\/?#([a-z0-9-]{1,80})$/.exec(path);
  return hash ? hash[1] : 'home';
};
