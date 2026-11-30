// Loaders of the night-ghosts Data_Files (revision 2, task 3.3): the Mission file (data/config/missions.json) and
// the Mission_Table measured with the Engine (public/data/mission-table.json, `npm run missions`). Pure validators.
// Task 7.1: the approved Mission texts, the Scene_Database (data/config/scenes.json) and the Ghost_Lines
// (data/config/ghost-lines.json).
import { localTextProblem, type LocalText, type Result } from './character-loader.ts';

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

// ---- night-ghosts task 7.1: Mission texts, the Scene_Database and the Ghost_Lines ----

const approved = (s: unknown): boolean => isObj(s) && s['en'] === 'approved' && s['zh-Hant'] === 'approved';

/** Every LocalText (an object with `en` and `zh-Hant`) under a node, with its path. */
function textsUnder(node: unknown, path: string, out: [string, unknown][] = []): [string, unknown][] {
  if (isObj(node) && 'en' in node && 'zh-Hant' in node && typeof node['en'] === 'string') out.push([path, node]);
  else if (Array.isArray(node)) node.forEach((v, i) => textsUnder(v, `${path}[${i}]`, out));
  else if (isObj(node)) for (const [k, v] of Object.entries(node)) if (k !== 'status') textsUnder(v, `${path}.${k}`, out);
  return out;
}

/** The first text problem under a node (a missing language or different Placeholders), or null. */
function textProblem(node: unknown, path: string): string | null {
  for (const [p, t] of textsUnder(node, path)) {
    const e = localTextProblem(t);
    if (e !== null) return `${p}: ${e}`;
  }
  return null;
}

export const MISSION_LABELS = ['offerTitle', 'accept', 'decline', 'openTitle', 'easy', 'hard', 'deadline', 'open', 'met', 'notMet', 'tools', 'targetNote', 'ghostsNote', 'full'] as const;

export interface MissionTexts {
  readonly titles: Readonly<Record<string, LocalText>>;
  readonly values: Readonly<Record<string, { readonly better: LocalText; readonly worse: LocalText }>>;
  readonly same: LocalText;
  readonly labels: Readonly<Record<(typeof MISSION_LABELS)[number], LocalText>>;
}

/** The approved Mission texts of missions.json (texts-batch1.md): a title and the two value forms per type, the labels. */
export function validateMissionTexts(x: unknown, config: MissionConfig): Result<MissionTexts> {
  const fail = (error: string): Result<MissionTexts> => ({ ok: false, error: `missions.json texts: ${error}` });
  const t = isObj(x) ? x['texts'] : undefined;
  if (!isObj(t) || !approved(t['status'])) return fail('missing or not approved in both languages');
  const titles = t['titles'];
  const values = t['values'];
  const labels = t['labels'];
  if (!isObj(titles) || !isObj(values) || !isObj(labels)) return fail('titles, values and labels needed');
  for (const type of config.types) {
    const p = localTextProblem(titles[type.id]);
    if (p !== null) return fail(`titles.${type.id}: ${p}`);
    const v = values[type.id];
    if (!isObj(v) || localTextProblem(v['better']) !== null || localTextProblem(v['worse']) !== null) return fail(`values.${type.id} needs better and worse`);
  }
  if (localTextProblem(values['same']) !== null) return fail('values.same missing');
  for (const k of MISSION_LABELS) {
    const p = localTextProblem(labels[k]);
    if (p !== null) return fail(`labels.${k}: ${p}`);
  }
  const p = textProblem(t, 'texts');
  if (p !== null) return fail(p);
  const { same, ...byType } = values;
  return { ok: true, value: { titles, values: byType, same, labels } as unknown as MissionTexts };
}

export type SceneKind = 'A' | 'B' | 'C' | 'memorial';
export type HiddenTitleReason = 'death' | 'person' | 'detail';
const HIDDEN_REASONS: readonly string[] = ['death', 'person', 'detail'];

export interface SceneSource {
  readonly title: string;
  readonly publisher: string;
  readonly url: string;
  readonly accessed: string;
  /** Shown by publisher and link with labels.hiddenTitle[reason] instead of the title (user decisions, batches 4 and 9). */
  readonly hideTitle?: HiddenTitleReason;
}
export interface Citation {
  readonly source: string;
  readonly page?: string;
}
export interface ArchiveItem {
  readonly title: LocalText;
  readonly note: string;
  /** An image only for an open licence; otherwise a link card (batch 5). */
  readonly show: 'image' | 'link';
  readonly license?: string;
}
export interface InvestigationStep {
  /** A proper name, shown in Chinese in both languages. */
  readonly place: string;
  readonly fact: LocalText;
  readonly items?: readonly ArchiveItem[];
  readonly sources: readonly Citation[];
}
interface SceneBase {
  readonly id: string;
  readonly name: LocalText;
  readonly lat: number;
  readonly lon: number;
  readonly district: string;
  readonly city: string;
  readonly approximate?: boolean;
  readonly status: { readonly en: string; readonly 'zh-Hant': string };
}
export interface FolkloreScene extends SceneBase {
  readonly kind: 'A';
  readonly legend: LocalText;
  readonly today: LocalText;
  readonly flag: boolean;
  readonly sources: readonly Citation[];
  readonly ghost: { readonly lines: string; readonly theme: 'transit' | null; readonly name?: LocalText };
}
export interface LocalMemoryScene extends SceneBase {
  readonly kind: 'B';
  readonly question: LocalText;
  readonly steps: readonly InvestigationStep[];
  readonly endings: { readonly inPlan: LocalText; readonly notInPlan: LocalText };
  readonly heritage: LocalText;
  readonly ghost: { readonly lines: string; readonly theme: 'rent'; readonly name: LocalText };
}
export interface MemoryScene extends SceneBase {
  readonly kind: 'C';
  readonly figure: boolean;
  readonly nightSign: LocalText;
  readonly steps: readonly InvestigationStep[];
  readonly heritage: LocalText;
}
export interface MemorialPoint extends SceneBase {
  readonly kind: 'memorial';
  /** The first quarter it is shown (game-period events); absent: from the start. */
  readonly from?: string;
  readonly approximateRef?: LocalText;
  readonly sentence: LocalText;
  readonly sources: readonly Citation[];
}
export type Scene = FolkloreScene | LocalMemoryScene | MemoryScene | MemorialPoint;

export interface SceneFile {
  readonly labels: Readonly<Record<string, unknown>>;
  readonly sources: Readonly<Record<string, SceneSource>>;
  /** Only the records approved in both languages (Requirement 1.2: a record that is not approved is not shown). */
  readonly scenes: readonly Scene[];
}

const QUARTER = /^20(1[5-9]|2[0-5])Q[1-4]$/;
const SCENE_LABELS = ['invented', 'flagNote', 'unreadable', 'investigate', 'step', 'found', 'linkOnly', 'heritageAsk', 'heritageYes', 'heritageNo', 'heritageNote', 'memorial.kind', 'memorial.note', 'memorial.approximate'];
const SCENE_TEXTS: Readonly<Record<SceneKind, readonly string[]>> = {
  A: ['name', 'legend', 'today'],
  B: ['name', 'question', 'heritage'],
  C: ['name', 'nightSign', 'heritage'],
  memorial: ['name', 'sentence'],
};

/**
 * scenes.json: every record has one kind, a name, a pin in a known district, both languages and a status; every fact,
 * step and sentence has at least one known source; sources have title, publisher, URL and access date. Records not
 * approved in both languages are left out of the result.
 */
export function validateScenes(x: unknown, districtCodes: ReadonlySet<string>): Result<SceneFile> {
  const fail = (error: string): Result<SceneFile> => ({ ok: false, error: `scenes.json: ${error}` });
  if (!isObj(x) || x['schemaVersion'] !== 1 || !isObj(x['labels']) || !isObj(x['sources']) || !Array.isArray(x['scenes'])) {
    return fail('schemaVersion 1, labels, sources and scenes needed');
  }
  const labels = x['labels'];
  for (const k of SCENE_LABELS) if (localTextProblem(labels[k]) !== null) return fail(`labels.${k} missing`);
  const hidden = labels['hiddenTitle'];
  for (const r of HIDDEN_REASONS) if (!isObj(hidden) || localTextProblem(hidden[r]) !== null) return fail(`labels.hiddenTitle.${r} missing`);
  const lp = textProblem(labels, 'labels');
  if (lp !== null) return fail(lp);
  const sources = x['sources'];
  for (const [id, s] of Object.entries(sources)) {
    if (!isObj(s) || typeof s['title'] !== 'string' || s['title'] === '' || typeof s['publisher'] !== 'string' || s['publisher'] === '') {
      return fail(`source ${id} needs a title and a publisher`);
    }
    if (typeof s['url'] !== 'string' || !/^https?:\/\//.test(s['url']) || !/^\d{4}-\d{2}-\d{2}$/.test(String(s['accessed']))) return fail(`source ${id} needs a URL and an access date`);
    if (s['hideTitle'] !== undefined && !HIDDEN_REASONS.includes(String(s['hideTitle']))) return fail(`source ${id}: unknown hideTitle`);
  }
  const cites = (c: unknown, at: string): string | null => {
    if (!Array.isArray(c) || c.length === 0) return `${at} has no source`;
    for (const e of c) if (!isObj(e) || typeof e['source'] !== 'string' || !(e['source'] in sources)) return `${at} cites an unknown source`;
    return null;
  };
  const ids = new Set<string>();
  const shown: Scene[] = [];
  for (const [i, r] of (x['scenes'] as unknown[]).entries()) {
    if (!isObj(r) || typeof r['id'] !== 'string' || ids.has(r['id'])) return fail(`scenes[${i}] needs a unique id`);
    const at = `scene ${r['id']}`;
    ids.add(r['id']);
    const kind = r['kind'];
    if (kind !== 'A' && kind !== 'B' && kind !== 'C' && kind !== 'memorial') return fail(`${at}: kind must be A, B, C or memorial`);
    const lat = r['lat'];
    const lon = r['lon'];
    if (!num(lat) || !num(lon) || lat < 24.6 || lat > 25.4 || lon < 121.2 || lon > 122.1) return fail(`${at}: pin outside the two cities`);
    if (!districtCodes.has(String(r['district']))) return fail(`${at}: unknown district`);
    if (!isObj(r['status'])) return fail(`${at}: status missing`);
    for (const k of SCENE_TEXTS[kind]) {
      const p = localTextProblem(r[k]);
      if (p !== null) return fail(`${at}.${k}: ${p}`);
    }
    const tp = textProblem(r, at);
    if (tp !== null) return fail(tp);
    if (kind === 'A' || kind === 'memorial') {
      const e = cites(r['sources'], at);
      if (e !== null) return fail(e);
    }
    if (kind === 'B' || kind === 'C') {
      const steps = r['steps'];
      if (!Array.isArray(steps) || steps.length < 2 || steps.length > 5) return fail(`${at}: an Investigation needs 2 to 5 steps`);
      for (const [j, st] of steps.entries()) {
        if (!isObj(st) || typeof st['place'] !== 'string' || st['place'] === '') return fail(`${at} step ${j + 1}: place missing`);
        if (localTextProblem(st['fact']) !== null) return fail(`${at} step ${j + 1}: fact missing`);
        const e = cites(st['sources'], `${at} step ${j + 1}`);
        if (e !== null) return fail(e);
      }
    }
    if (kind === 'A' || kind === 'B') {
      const g = r['ghost'];
      if (!isObj(g) || typeof g['lines'] !== 'string') return fail(`${at}: ghost.lines missing`);
    } else if (r['ghost'] !== undefined) return fail(`${at}: a Kind C place or a memorial has no ghost`);
    if (kind === 'B') {
      const en = r['endings'];
      if (!isObj(en) || localTextProblem(en['inPlan']) !== null || localTextProblem(en['notInPlan']) !== null) return fail(`${at}: endings missing`);
    }
    if (kind === 'C' && typeof r['figure'] !== 'boolean') return fail(`${at}: figure must be true or false`);
    if (kind === 'memorial' && r['from'] !== undefined && !QUARTER.test(String(r['from']))) return fail(`${at}: from must be a game quarter`);
    if (approved(r['status'])) shown.push(r as unknown as Scene);
  }
  return { ok: true, value: { labels, sources: sources as unknown as Record<string, SceneSource>, scenes: shown } };
}

export const GHOST_MOMENTS = ['meet', 'idle', 'ask', 'met', 'notMet'] as const;
export type GhostMoment = (typeof GHOST_MOMENTS)[number];
export type GhostLineSet = Readonly<Partial<Record<GhostMoment, readonly LocalText[]>>>;
export interface GhostLineFile {
  readonly sets: Readonly<Record<string, GhostLineSet>>;
}

/**
 * ghost-lines.json (Requirement 5A): a `model` set and one set per Kind A or B ghost of the scenes; every set has
 * meet and idle lines, and a set whose ghost gives Missions (model, transit Kind A, Kind B) also ask, met and notMet;
 * no set for a Kind C place or a memorial; both languages with the same Placeholders; approved before it is shown.
 */
export function validateGhostLines(x: unknown, scenes: SceneFile): Result<GhostLineFile> {
  const fail = (error: string): Result<GhostLineFile> => ({ ok: false, error: `ghost-lines.json: ${error}` });
  if (!isObj(x) || x['schemaVersion'] !== 1 || !isObj(x['sets'])) return fail('schemaVersion 1 and sets needed');
  if (!approved(x['status'])) return fail('not approved in both languages');
  const sets = x['sets'];
  const byId = new Map(scenes.scenes.map((s) => [s.id, s]));
  const givers = new Set(['model']);
  for (const s of scenes.scenes) {
    if (s.kind === 'B' || (s.kind === 'A' && s.ghost.theme !== null)) givers.add(s.ghost.lines);
    if ((s.kind === 'A' || s.kind === 'B') && !(s.ghost.lines in sets)) return fail(`no set for the ghost of ${s.id}`);
  }
  for (const [id, set] of Object.entries(sets)) {
    const scene = byId.get(id);
    if (id !== 'model' && scene === undefined) return fail(`set ${id} has no Kind A or B place`);
    if (scene !== undefined && scene.kind !== 'A' && scene.kind !== 'B') return fail(`set ${id}: a Kind C place or a memorial has no Ghost_Line`);
    if (!isObj(set)) return fail(`set ${id} is not an object`);
    for (const k of Object.keys(set)) if (!(GHOST_MOMENTS as readonly string[]).includes(k)) return fail(`set ${id}: unknown moment ${k}`);
    const needed: readonly GhostMoment[] = givers.has(id) ? GHOST_MOMENTS : ['meet', 'idle'];
    for (const m of needed) {
      const lines = set[m];
      if (!Array.isArray(lines) || lines.length === 0) return fail(`set ${id}: ${m} needs at least one line`);
    }
    const p = textProblem(set, `set ${id}`);
    if (p !== null) return fail(p);
  }
  return { ok: true, value: { sets: sets as unknown as GhostLineFile['sets'] } };
}

export interface NightFiles {
  readonly config: MissionConfig;
  readonly texts: MissionTexts;
  readonly table: MissionTable;
  readonly scenes: SceneFile;
  readonly lines: GhostLineFile;
}

/** Fetches and validates the four night Data_Files (task 9); an error leaves the game without day and night. */
export async function loadNightFiles(fetchText: (url: string) => Promise<string>, baseUrl: string, districtCodes: ReadonlySet<string>): Promise<Result<NightFiles>> {
  try {
    const [m, t, s, g] = (await Promise.all(['missions.json', 'mission-table.json', 'scenes.json', 'ghost-lines.json'].map((n) => fetchText(`${baseUrl}data/${n}`)))).map(
      (x) => JSON.parse(x) as unknown,
    ) as [unknown, unknown, unknown, unknown];
    const config = validateMissionConfig(m);
    if (!config.ok) return config;
    const texts = validateMissionTexts(m, config.value);
    if (!texts.ok) return texts;
    const table = validateMissionTable(t, config.value);
    if (!table.ok) return table;
    const scenes = validateScenes(s, districtCodes);
    if (!scenes.ok) return scenes;
    const lines = validateGhostLines(g, scenes.value);
    if (!lines.ok) return lines;
    return { ok: true, value: { config: config.value, texts: texts.value, table: table.value, scenes: scenes.value, lines: lines.value } };
  } catch (e) {
    return { ok: false, error: `night files: ${(e as Error).message}` };
  }
}
