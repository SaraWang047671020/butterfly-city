// Loader of the city-memory Data_File (data/config/city-memory.json, copied to public/data by `npm run story-files`):
// the rules of Hidden_Costs, Anomaly stages and CITY CORE's Defensiveness, and the invented names (city-memory task 1).
// Pure validator; the loader fetches through the caller's function, like the other loaders.
import { localTextProblem, type LocalText, type Result } from './character-loader.ts';

export const MEMORY_STAGES = ['normal', 'dissonance', 'absence', 'echo', 'reveal'] as const;
export type MemoryStage = (typeof MEMORY_STAGES)[number];
export const AVERAGE_IDS = ['rentBurden', 'livingCostBurden', 'commuteTime'] as const;
export type AverageId = (typeof AVERAGE_IDS)[number];

export interface MemoryConfig {
  /** Persons more than real history above a line or moved out in a district. */
  readonly persons: number;
  /** Within this difference from real history a city average "shows no change" (the shown step of the reports). */
  readonly step: Readonly<Record<AverageId, number>>;
  /** Quarters of an unbroken Hidden_Cost before the first stage, and between the next stages. */
  readonly firstStage: number;
  readonly nextStage: number;
  /** Quarters after which an Anomaly not opened in the City_Archive counts as uninvestigated. */
  readonly ignoredAfter: number;
  readonly stages: readonly MemoryStage[];
  readonly rule: LocalText;
  /** Invented composite names; shown only when approved in both languages. */
  readonly names: { readonly approved: boolean; readonly list: readonly LocalText[] };
  /** The approved texts (texts-batch1 to 4), a tree of LocalTexts; null when not approved in both languages. */
  readonly texts: MemoryTexts | null;
}

/** A tree of texts: LocalText leaves, lists and groups (the keys of city-memory.json `texts`). */
export type MemoryTexts = { readonly [key: string]: LocalText | readonly LocalText[] | MemoryTexts };

/** The first text problem under a node (a missing language or different Placeholders), or null. */
function treeProblem(node: unknown, path: string): string | null {
  if (isObj(node) && 'en' in node && 'zh-Hant' in node) {
    const p = localTextProblem(node);
    return p === null ? null : `${path}: ${p}`;
  }
  if (Array.isArray(node)) {
    for (const [i, v] of node.entries()) {
      const p = treeProblem(v, `${path}[${i}]`);
      if (p !== null) return p;
    }
    return null;
  }
  if (isObj(node)) {
    for (const [k, v] of Object.entries(node)) {
      if (k === 'status' || k === 'approval') continue;
      const p = treeProblem(v, `${path}.${k}`);
      if (p !== null) return p;
    }
    return null;
  }
  return `${path}: not a text`;
}

/** Text groups the screens read; a file without one of them is rejected. */
const TEXT_GROUPS = ['core', 'anomalies', 'marker', 'records', 'steps', 'memo', 'letters', 'choice', 'outcome', 'reaction', 'ending', 'ui'] as const;

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const int = (x: unknown, min: number, max: number): boolean => typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max;

export function validateMemoryConfig(x: unknown): Result<MemoryConfig> {
  const fail = (error: string): Result<MemoryConfig> => ({ ok: false, error: `city-memory.json: ${error}` });
  if (!isObj(x) || x['schemaVersion'] !== 1) return fail('schemaVersion must be 1');
  if (!int(x['persons'], 1, 10000)) return fail('persons must be an integer from 1 to 10000');
  const step = x['step'];
  if (!isObj(step)) return fail('step missing');
  for (const id of AVERAGE_IDS) {
    const v = step[id];
    if (typeof v !== 'number' || !(v > 0 && v <= 5)) return fail(`step.${id} must be above 0 and at most 5`);
  }
  if (!int(x['firstStage'], 1, 20) || !int(x['nextStage'], 1, 20) || !int(x['ignoredAfter'], 1, 20)) return fail('firstStage, nextStage and ignoredAfter must be integers from 1 to 20');
  const stages = x['stages'];
  if (!Array.isArray(stages) || stages.join() !== MEMORY_STAGES.join()) return fail(`stages must be ${MEMORY_STAGES.join(', ')}`);
  if (localTextProblem(x['rule']) !== null) return fail(`rule: ${localTextProblem(x['rule'])}`);
  const names = x['names'];
  if (!isObj(names) || !isObj(names['status']) || !Array.isArray(names['list']) || names['list'].length < 2) return fail('names needs a status and at least 2 names');
  for (const [i, n] of (names['list'] as unknown[]).entries()) {
    const p = localTextProblem(n);
    if (p !== null) return fail(`names.list[${i}]: ${p}`);
  }
  const status = names['status'] as Obj;
  const approved = status['en'] === 'approved' && status['zh-Hant'] === 'approved';
  let texts: MemoryTexts | null = null;
  const t = x['texts'];
  if (t !== undefined) {
    if (!isObj(t) || !isObj(t['status'])) return fail('texts need a status');
    for (const g of TEXT_GROUPS) if (!isObj(t[g])) return fail(`texts.${g} missing`);
    const p = treeProblem(t, 'texts');
    if (p !== null) return fail(p);
    const st = t['status'] as Obj;
    if (st['en'] === 'approved' && st['zh-Hant'] === 'approved') texts = t as unknown as MemoryTexts;
  }
  return {
    ok: true,
    value: {
      persons: x['persons'] as number,
      step: step as unknown as Record<AverageId, number>,
      firstStage: x['firstStage'] as number,
      nextStage: x['nextStage'] as number,
      ignoredAfter: x['ignoredAfter'] as number,
      stages: MEMORY_STAGES,
      rule: x['rule'] as LocalText,
      names: { approved, list: names['list'] as LocalText[] },
      texts,
    },
  };
}

/** Fetches and validates city-memory.json; an error leaves the game without the city memory. */
export async function loadMemoryConfig(fetchText: (url: string) => Promise<string>, baseUrl: string): Promise<Result<MemoryConfig>> {
  try {
    return validateMemoryConfig(JSON.parse(await fetchText(`${baseUrl}data/city-memory.json`)) as unknown);
  } catch (e) {
    return { ok: false, error: `city-memory.json: ${(e as Error).message}` };
  }
}
