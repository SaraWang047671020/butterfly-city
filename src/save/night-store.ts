// The night record (night-ghosts task 7.2, design "Data and storage") under its own localStorage key. The game Save
// and the Save_Code are unchanged; Missions, Investigations and the Heritage_Plan are not part of a Save_Code, and
// nothing here is an Engine input. A record of another version, or one that is not readable, is ignored.
import type { StoragePort } from './store.ts';

export const NIGHT_KEY = 'butterflycity.night.v1';

/** The stored record; the game layer checks the meaning of each field (NightController). */
export interface NightRecord {
  readonly schemaVersion: 1;
  readonly seed: number;
  readonly phase: 'day' | 'night';
  /** The quarter of the night being shown; null by day. */
  readonly night: string | null;
  readonly missions: readonly unknown[];
  /** Planning_Quarters whose offer was declined. */
  readonly declined: readonly string[];
  /** Scene id → number of Investigation steps found. */
  readonly investigations: Readonly<Record<string, number>>;
  readonly heritage: readonly string[];
  /** Scenes seen at night (their unreadable record is in the City_Archive). */
  readonly seen: readonly string[];
  readonly timer: { readonly length: number; readonly off: boolean };
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const strings = (x: unknown): x is string[] => Array.isArray(x) && x.every((v) => typeof v === 'string');

/** The stored record, or null when nothing valid is stored or storage is unavailable. */
export function readNight(port: StoragePort | null): NightRecord | null {
  if (port === null) return null;
  try {
    const text = port.getItem(NIGHT_KEY);
    if (text === null) return null;
    const v = JSON.parse(text) as unknown;
    if (!isObj(v) || v['schemaVersion'] !== 1 || typeof v['seed'] !== 'number' || !Number.isInteger(v['seed'])) return null;
    if (v['phase'] !== 'day' && v['phase'] !== 'night') return null;
    if (v['night'] !== null && typeof v['night'] !== 'string') return null;
    if (!Array.isArray(v['missions']) || !strings(v['declined']) || !strings(v['heritage']) || !strings(v['seen'])) return null;
    const inv = v['investigations'];
    if (!isObj(inv) || !Object.values(inv).every((n) => typeof n === 'number' && Number.isInteger(n) && n >= 0)) return null;
    const t = v['timer'];
    if (!isObj(t) || typeof t['length'] !== 'number' || typeof t['off'] !== 'boolean') return null;
    return v as unknown as NightRecord;
  } catch {
    return null;
  }
}

/** Stores the record; returns false when storage is unavailable. */
export function writeNight(port: StoragePort | null, record: NightRecord): boolean {
  if (port === null) return false;
  try {
    port.setItem(NIGHT_KEY, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}
