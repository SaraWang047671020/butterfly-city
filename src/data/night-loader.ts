// Loaders of the night-ghosts Data_Files (revision 2, task 3.3): the Mission file (data/config/missions.json) and
// the Mission_Table measured with the Engine (public/data/mission-table.json, `npm run missions`). Pure validators.
import type { Result } from './character-loader.ts';

export type MissionOutcome = 'ghostPersons' | 'rentBurden' | 'livingCostBurden' | 'mrtEntries';

export interface MissionType {
  readonly id: string;
  readonly outcome: MissionOutcome;
  readonly area: 'district' | 'city';
  readonly deadlineQuarters: number;
  readonly step: number;
  readonly unit: string;
  readonly better: 'lower' | 'higher';
  readonly sources: readonly string[];
}

export interface Probe {
  readonly tool: string;
  readonly field: string;
  readonly direction: 1 | -1;
}

export interface MissionConfig {
  readonly budgetShare: number;
  readonly targetShares: { readonly easy: number; readonly hard: number };
  readonly toolShare: number;
  readonly types: readonly MissionType[];
  readonly probes: readonly Probe[];
}

/** One area and start quarter of a Mission type. */
export interface TableEntry {
  /** The best Probe response at the Deadline, in the better direction (unit of the type). */
  readonly best: number;
  readonly easy: number;
  readonly hard: number;
  /** The Probe of the best response (`tool.field`). */
  readonly probe: string;
  /** Tools whose Probe moves the Outcome here. */
  readonly tools: readonly string[];
}

export interface ProbeSize {
  readonly tool: string;
  readonly field: string;
  readonly city: string;
  readonly start: string;
  readonly delta: number;
}

export interface MissionTable {
  readonly schemaVersion: 1;
  /** type id → area (District_Code or city) → start quarter index → entry (absent: no Mission there). */
  readonly entries: Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, TableEntry>>>>>>;
  readonly probes: readonly ProbeSize[];
  readonly runs: number;
}

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const OUTCOMES: readonly string[] = ['ghostPersons', 'rentBurden', 'livingCostBurden', 'mrtEntries'];

export function validateMissionConfig(x: unknown): Result<MissionConfig> {
  const fail = (error: string): Result<MissionConfig> => ({ ok: false, error: `missions.json: ${error}` });
  if (!isObj(x) || x['schemaVersion'] !== 1) return fail('schemaVersion must be 1');
  const share = x['budgetShare'];
  if (!num(share) || share <= 0 || share >= 1) return fail('budgetShare must be between 0 and 1');
  const ts = x['targetShares'];
  if (!isObj(ts) || !num(ts['easy']) || !num(ts['hard']) || !(ts['easy'] > 0 && ts['easy'] < ts['hard'] && ts['hard'] <= 1)) {
    return fail('targetShares need 0 < easy < hard <= 1');
  }
  if (!num(x['toolShare']) || x['toolShare'] < 0 || x['toolShare'] > 1) return fail('toolShare must be between 0 and 1');
  const types = x['types'];
  if (!Array.isArray(types) || types.length === 0) return fail('types missing');
  const ids = new Set<string>();
  for (const t of types) {
    if (!isObj(t) || typeof t['id'] !== 'string' || ids.has(t['id'])) return fail('every type needs a unique id');
    ids.add(t['id']);
    if (!OUTCOMES.includes(String(t['outcome']))) return fail(`type ${t['id']}: unknown outcome`);
    if (t['area'] !== 'district' && t['area'] !== 'city') return fail(`type ${t['id']}: area must be district or city`);
    const d = t['deadlineQuarters'];
    if (!num(d) || !Number.isInteger(d) || d < 4 || d > 8) return fail(`type ${t['id']}: deadlineQuarters must be 4 to 8`);
    if (!num(t['step']) || t['step'] <= 0) return fail(`type ${t['id']}: step must be positive`);
    if (t['better'] !== 'lower' && t['better'] !== 'higher') return fail(`type ${t['id']}: better must be lower or higher`);
    if (typeof t['unit'] !== 'string' || !Array.isArray(t['sources']) || t['sources'].length === 0) return fail(`type ${t['id']}: unit and sources needed`);
  }
  const probes = x['probes'];
  if (!Array.isArray(probes) || probes.length === 0) return fail('probes missing');
  for (const p of probes) {
    if (!isObj(p) || typeof p['tool'] !== 'string' || typeof p['field'] !== 'string' || (p['direction'] !== 1 && p['direction'] !== -1)) {
      return fail('every probe needs tool, field and direction 1 or -1');
    }
  }
  return { ok: true, value: x as unknown as MissionConfig };
}

export function validateMissionTable(x: unknown, config: MissionConfig): Result<MissionTable> {
  const fail = (error: string): Result<MissionTable> => ({ ok: false, error: `mission-table.json: ${error}` });
  if (!isObj(x) || x['schemaVersion'] !== 1 || !isObj(x['entries']) || !Array.isArray(x['probes'])) return fail('schemaVersion, entries and probes needed');
  for (const [typeId, byArea] of Object.entries(x['entries'])) {
    const type = config.types.find((t) => t.id === typeId);
    if (type === undefined) return fail(`unknown type ${typeId}`);
    if (!isObj(byArea)) return fail(`${typeId}: areas missing`);
    for (const [area, byQ] of Object.entries(byArea)) {
      if (!isObj(byQ)) return fail(`${typeId} ${area}: quarters missing`);
      for (const [qi, e] of Object.entries(byQ)) {
        const q = Number(qi);
        if (!Number.isInteger(q) || q < 0 || q + type.deadlineQuarters - 1 > 43) return fail(`${typeId} ${area} ${qi}: Deadline after 2025Q4`);
        if (!isObj(e) || !num(e['best']) || !num(e['easy']) || !num(e['hard']) || typeof e['probe'] !== 'string' || !Array.isArray(e['tools'])) {
          return fail(`${typeId} ${area} ${qi}: entry needs best, easy, hard, probe and tools`);
        }
        if (!(e['easy'] > 0 && e['easy'] <= e['hard'] && e['hard'] <= e['best'] * config.targetShares.hard + 1e-9)) {
          return fail(`${typeId} ${area} ${qi}: targets must satisfy 0 < easy <= hard <= ${config.targetShares.hard} × best`);
        }
      }
    }
  }
  return { ok: true, value: x as unknown as MissionTable };
}
