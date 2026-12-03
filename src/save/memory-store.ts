// The city-memory record (city-memory task 4, design "Game layer") under its own localStorage key. The game Save and
// the Save_Code are unchanged; nothing here is an Engine input. A record of another version or not readable is ignored.
import type { StoragePort } from './store.ts';

export const MEMORY_KEY = 'butterflycity.memory.v1';

/** The stored record; the game layer checks the meaning of each field (MemoryController). */
export interface MemoryRecord {
  readonly schemaVersion: 1;
  readonly seed: number;
  /** District → the quarter its Anomaly was first opened in the City_Archive. */
  readonly opened: Readonly<Record<string, string>>;
  /** The Mystery_Line subject, fixed once found. */
  readonly subject: string | null;
  /** Mystery steps found (0 to 6). */
  readonly found: number;
  readonly choice: { readonly option: string; readonly quarter: string; readonly district: string } | null;
  readonly publicDistricts: readonly string[];
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

export function readMemory(port: StoragePort | null): MemoryRecord | null {
  if (port === null) return null;
  try {
    const text = port.getItem(MEMORY_KEY);
    if (text === null) return null;
    const v = JSON.parse(text) as unknown;
    if (!isObj(v) || v['schemaVersion'] !== 1 || typeof v['seed'] !== 'number' || !Number.isInteger(v['seed'])) return null;
    if (!isObj(v['opened']) || !Object.values(v['opened']).every((q) => typeof q === 'string')) return null;
    if (v['subject'] !== null && typeof v['subject'] !== 'string') return null;
    if (typeof v['found'] !== 'number' || !Number.isInteger(v['found'])) return null;
    const c = v['choice'];
    if (c !== null && (!isObj(c) || typeof c['option'] !== 'string' || typeof c['quarter'] !== 'string' || typeof c['district'] !== 'string')) return null;
    if (!Array.isArray(v['publicDistricts']) || !v['publicDistricts'].every((d) => typeof d === 'string')) return null;
    return v as unknown as MemoryRecord;
  } catch {
    return null;
  }
}

export function writeMemory(port: StoragePort | null, record: MemoryRecord): boolean {
  if (port === null) return false;
  try {
    port.setItem(MEMORY_KEY, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}
