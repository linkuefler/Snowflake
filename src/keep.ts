// The few things the phone itself remembers: whether alerts are wanted, and the last scores for when there is no connection.
import { File, Paths } from 'expo-file-system';
import type { Game } from './bridge';

type Kept = { alerts?: boolean; games?: Game[]; at?: number };
const file = () => new File(Paths.document, 'snowflake.json');
export const kept = (): Kept => { try { const f = file(); return f.exists ? JSON.parse(f.textSync()) : {}; } catch { return {}; } };
export const keep = (x: Kept) => { try { file().write(JSON.stringify({ ...kept(), ...x })); } catch { /* a full phone must not break the app */ } };
