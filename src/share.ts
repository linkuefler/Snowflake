import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform, Share } from 'react-native';

/** The phone's own share sheet for a link. */
export const shareLink = async (m: { title: string; text: string; url: string }) => {
  const r = await Share.share(Platform.OS === 'ios' ? { message: m.text || m.title, url: m.url } : { title: m.title, message: [m.text, m.url].filter(Boolean).join(' ') });
  return r.action === Share.dismissedAction ? 'closed' : 'shared';
};

/** The same for a picture. It only lives in the phone's temporary folder. */
export const shareFile = async (m: { name: string; type: string; data: string }) => {
  const f = new File(Paths.cache, m.name);
  if (f.exists) f.delete();
  f.write(m.data, { encoding: 'base64' });
  await Sharing.shareAsync(f.uri, { mimeType: m.type, UTI: m.type === 'image/png' ? 'public.png' : 'public.jpeg' });
  return 'shared';
};
