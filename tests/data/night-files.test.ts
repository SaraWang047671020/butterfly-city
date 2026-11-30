// night-ghosts task 7.1: file tests of the night Data_Files (scenes.json, ghost-lines.json, the Mission texts in
// missions.json and the Citizen texts in citizens.json): both languages with the same Placeholders, sources, status,
// no Ghost_Line for Kind C or a Memorial_Point, only approved records shown, the approved list of places, the user's
// decisions on hidden headlines, and no banned term in any shown text.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  validateGhostLines,
  validateMissionConfig,
  validateMissionTexts,
  validateScenes,
  type Scene,
  type SceneFile,
} from '../../src/data/night-loader.ts';
import { CONCERNS, validateCitizenFile } from '../../src/data/story-loader.ts';
import { BANNED_TERMS_EXEMPT_FILE, BANNED_TERMS_FILE, checkBannedTerms, parseTermList } from '../../scripts/pipeline/banned-terms.ts';
import { nightFilesProblem, renderNightSources } from '../../scripts/story/night-sources.ts';

const ROOT = resolve(import.meta.dirname, '..', '..');
const json = (p: string): Record<string, unknown> => JSON.parse(readFileSync(resolve(ROOT, p), 'utf8')) as Record<string, unknown>;
const SCENES = json('data/config/scenes.json');
const LINES = json('data/config/ghost-lines.json');
const MISSIONS = json('data/config/missions.json');
const CITIZENS = json('data/config/citizens.json');
type District = { code: string; city: string; geometry: { type: string; coordinates: number[][][] | number[][][][] } };
const DISTRICTS = (json('public/data/districts.json') as { districts: District[] }).districts;
const CODES = new Set(DISTRICTS.map((d) => d.code));
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

function scenes(x: unknown = SCENES): SceneFile {
  const r = validateScenes(x, CODES);
  if (!r.ok) throw new Error(r.error);
  return r.value;
}

/** Point in a district polygon (ray casting; holes respected). */
function districtOf(lat: number, lon: number): string | null {
  const inRing = (ring: number[][]): boolean => {
    let c = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [x1, y1] = ring[i] as [number, number];
      const [x2, y2] = ring[j] as [number, number];
      if (y1 > lat !== y2 > lat && lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) c = !c;
    }
    return c;
  };
  for (const d of DISTRICTS) {
    const polys = (d.geometry.type === 'MultiPolygon' ? d.geometry.coordinates : [d.geometry.coordinates]) as number[][][][];
    for (const p of polys) if (inRing(p[0]!) && !p.slice(1).some(inRing)) return d.code;
  }
  return null;
}

describe('scenes.json (task 7.1, Requirements 1.2, 6, 9)', () => {
  const file = scenes();

  it('holds the 50 approved places with the approved kinds (batch 3)', () => {
    const byKind = (k: Scene['kind']) => file.scenes.filter((s) => s.kind === k).map((s) => s.id);
    expect(file.scenes).toHaveLength(50);
    expect(byKind('A')).toEqual(['5.1', '5.2', '5.3.4', '5.3.6', '5.3.7', '5.3.13', '5.3.19', '5.3.20', '5.3.21', '5.3.22', '5.3.23', '5.3.24', '5.3.25']);
    expect(byKind('B')).toEqual(['4.3', '4.5', '4.6']);
    expect(byKind('C')).toHaveLength(27);
    expect(byKind('memorial')).toEqual(['1.18', '2.14', '2.15', '3.2', '3.5', '3.7', '3.8']);
  });

  it('keeps the fading figure only where the user approved it (batches 3, 7, 8)', () => {
    const noFigure = file.scenes.filter((s) => s.kind === 'C' && !s.figure).map((s) => s.id);
    expect(noFigure.sort()).toEqual(['1.19', '1.21', '1.3', '1.4', '1.5', '1.6', '1.7', '2.12', '4.2'].sort());
  });

  it('pins every place inside its district, except where the district comes from the address', () => {
    for (const s of file.scenes) {
      const raw = (SCENES['scenes'] as Record<string, unknown>[]).find((r) => r['id'] === s.id)!;
      if (raw['districtFrom'] === 'address') continue;
      expect([s.id, districtOf(s.lat, s.lon)]).toEqual([s.id, s.district]);
    }
    expect(file.scenes.find((s) => s.id === '1.12')!.district).toBe('65000190'); // 石碇區 by the address
    expect(file.scenes.find((s) => s.id === '4.1')!.district).toBe('63000030'); // 大安區 (batch 8, proposal 2)
  });

  it('gives game-period Memorial_Points their first quarter, and approximate pins their note', () => {
    const m = Object.fromEntries(file.scenes.filter((s) => s.kind === 'memorial').map((s) => [s.id, s]));
    expect(Object.fromEntries(Object.entries(m).filter(([, s]) => s.kind === 'memorial' && s.from !== undefined).map(([id, s]) => [id, (s as { from: string }).from]))).toEqual({
      '2.14': '2015Q1',
      '2.15': '2015Q2',
      '3.7': '2016Q1',
      '3.8': '2025Q4',
    });
    for (const id of ['3.2', '3.5', '3.7']) expect(m[id]).toMatchObject({ approximate: true, approximateRef: expect.any(Object) });
  });

  it('hides the headlines the user chose not to show (batches 4 and 9 and the task-7 fetch)', () => {
    const hidden = Object.values(file.sources).filter((s) => s.hideTitle !== undefined);
    const byReason = (r: string) => hidden.filter((s) => s.hideTitle === r).map((s) => s.url).sort();
    expect(byReason('death')).toEqual(
      ['https://news.tvbs.com.tw/life/2622991', 'https://news.tvbs.com.tw/life/798355', 'https://www.nownews.com/news/2587949', 'https://www.setn.com/news/414988'].sort(),
    );
    expect(byReason('person')).toHaveLength(7);
    expect(byReason('detail')).toHaveLength(4);
  });

  it('names no person in a Memorial_Point title', () => {
    for (const s of file.scenes.filter((x) => x.kind === 'memorial')) {
      for (const name of ['白曉燕', '林宅', '林義雄', '小燈泡', '陳文成', '鄭南榕']) expect(s.name['zh-Hant']).not.toContain(name);
      expect(s.name['zh-Hant']).toMatch(/^\d{4} 年/);
    }
  });

  it('rejects a missing language, a different Placeholder, a fact without a source, an unknown kind, and a ghost at Kind C', () => {
    const at = (f: (x: { scenes: Record<string, unknown>[]; sources: Record<string, unknown> }) => void) => {
      const x = clone(SCENES) as { scenes: Record<string, unknown>[]; sources: Record<string, unknown> };
      f(x);
      return validateScenes(x, CODES).ok;
    };
    expect(at(() => undefined)).toBe(true);
    expect(at((x) => void ((x.scenes[0]!['legend'] as Record<string, string>)['en'] = ''))).toBe(false);
    expect(at((x) => void ((x.scenes[0]!['legend'] as Record<string, string>)['en'] += ' {district}'))).toBe(false);
    expect(at((x) => void ((x.scenes[20]!['steps'] as Record<string, unknown>[])[0]!['sources'] = []))).toBe(false);
    expect(at((x) => void (x.scenes[20]!['kind'] = 'D'))).toBe(false);
    expect(at((x) => void (x.scenes[20]!['ghost'] = { lines: '1.5' }))).toBe(false);
    expect(at((x) => void delete (Object.values(x.sources)[0] as Record<string, unknown>)['publisher'])).toBe(false);
  });

  it('shows only records approved in both languages', () => {
    const x = clone(SCENES) as { scenes: Record<string, unknown>[] };
    x.scenes[0]!['status'] = { en: 'approved', 'zh-Hant': 'draft' };
    expect(scenes(x).scenes.map((s) => s.id)).not.toContain('5.1');
  });
});

describe('ghost-lines.json (task 7.1, Requirement 5A)', () => {
  const file = scenes();

  it('has the model set and one set per Kind A and B ghost; givers have every moment', () => {
    const r = validateGhostLines(LINES, file);
    if (!r.ok) throw new Error(r.error);
    const sets = r.value.sets;
    expect(Object.keys(sets).sort()).toEqual(['model', ...file.scenes.filter((s) => s.kind === 'A' || s.kind === 'B').map((s) => s.id)].sort());
    for (const id of ['model', '5.2', '5.3.23', '5.3.24', '5.3.25', '4.3', '4.5', '4.6']) {
      for (const m of ['meet', 'idle', 'ask', 'met', 'notMet'] as const) expect(sets[id]![m]!.length).toBeGreaterThan(0);
    }
    for (const id of ['model', '5.2', '4.3']) for (const l of sets[id]!.ask!) expect(l.en).toContain('{mission}');
  });

  it('rejects a set for a Kind C place or a Memorial_Point, a missing set, and a line in one language only', () => {
    const at = (f: (x: { sets: Record<string, Record<string, Record<string, string>[]>> }) => void) => {
      const x = clone(LINES) as { sets: Record<string, Record<string, Record<string, string>[]>> };
      f(x);
      return validateGhostLines(x, file).ok;
    };
    expect(at((x) => void (x.sets['1.11'] = { meet: [{ en: 'a', 'zh-Hant': '甲' }], idle: [{ en: 'a', 'zh-Hant': '甲' }] }))).toBe(false);
    expect(at((x) => void (x.sets['3.7'] = { meet: [{ en: 'a', 'zh-Hant': '甲' }], idle: [{ en: 'a', 'zh-Hant': '甲' }] }))).toBe(false);
    expect(at((x) => void delete x.sets['5.3.21'])).toBe(false);
    expect(at((x) => void (x.sets['5.1']!['meet']![0]!['zh-Hant'] = ''))).toBe(false);
    expect(at((x) => void (x.sets['5.2']!['ask']![0]!['zh-Hant'] = '請你：{mission}'))).toBe(false); // {deadline} missing
  });
});

describe('Mission and Citizen texts (task 7.1)', () => {
  it('missions.json has an approved title and two value forms per type and every label', () => {
    const config = validateMissionConfig(MISSIONS);
    if (!config.ok) throw new Error(config.error);
    const t = validateMissionTexts(MISSIONS, config.value);
    if (!t.ok) throw new Error(t.error);
    expect(Object.keys(t.value.titles).sort()).toEqual(['fewerAbove', 'livingCost', 'metroRiders', 'rentBurden']);
    for (const title of Object.values(t.value.titles)) expect(title.en).toContain('{target}');
    const x = clone(MISSIONS) as { texts: { status: Record<string, string> } };
    x.texts.status['en'] = 'draft';
    expect(validateMissionTexts(x, config.value).ok).toBe(false);
  });

  it('citizens.json has talk lines for every Concern and state, the requests, and Huang with a child under 2', () => {
    const r = validateCitizenFile(CITIZENS, CODES, 'zh-Hant');
    if (!r.ok) throw new Error(r.error);
    for (const c of CONCERNS) {
      for (const m of ['better', 'same', 'worse'] as const) expect(r.value.talk[c][m].length).toBe(2);
      expect(r.value.requests[c].ask).toContain('{deadline}');
    }
    expect(r.value.personas.find((p) => p.id === 'huang-banqiao')!.intro).toContain('2 歲');
    const x = clone(CITIZENS) as { talk: Record<string, unknown> };
    delete x.talk['elderCare'];
    expect(validateCitizenFile(x, CODES).ok).toBe(false);
  });
});

describe('neutrality and the source list (tasks 6.5 and 7.1)', () => {
  it('no shown text of the four files contains a banned term', () => {
    const terms = parseTermList(readFileSync(resolve(ROOT, BANNED_TERMS_FILE), 'utf8'));
    const exempt = parseTermList(readFileSync(resolve(ROOT, BANNED_TERMS_EXEMPT_FILE), 'utf8'));
    const texts: string[] = [];
    const walk = (n: unknown): void => {
      if (typeof n === 'object' && n !== null && 'en' in n && 'zh-Hant' in n) texts.push(String((n as { en: unknown }).en), String((n as Record<string, unknown>)['zh-Hant']));
      else if (Array.isArray(n)) n.forEach(walk);
      else if (typeof n === 'object' && n !== null) for (const [k, v] of Object.entries(n)) if (k !== 'status' && k !== 'sources') walk(v);
    };
    walk(SCENES);
    walk(LINES);
    walk(MISSIONS['texts']);
    walk({ talk: CITIZENS['talk'], requests: CITIZENS['requests'] });
    // Shown source titles (hidden ones are replaced by a note).
    for (const s of Object.values(scenes().sources)) if (s.hideTitle === undefined) texts.push(s.title);
    expect(texts.length).toBeGreaterThan(600);
    expect(texts.flatMap((t) => checkBannedTerms(t, terms, exempt).map((h) => `${h.term}: ${t.slice(0, 40)}`))).toEqual([]);
  });

  it('npm run story-files would accept the files, and NIGHT-SOURCES.md is up to date', () => {
    const r = nightFilesProblem(MISSIONS, SCENES, LINES, CITIZENS, CODES);
    if (typeof r === 'string') throw new Error(r);
    const doc = renderNightSources(r);
    expect(readFileSync(resolve(ROOT, 'data/NIGHT-SOURCES.md'), 'utf8').replace(/\r\n/g, '\n')).toBe(doc);
    for (const s of Object.values(r.sources)) if (s.hideTitle !== undefined) expect(doc).not.toContain(s.title);
    for (const name of ['public/data/scenes.json', 'public/data/ghost-lines.json', 'public/data/missions.json', 'public/data/citizens.json']) {
      expect(readFileSync(resolve(ROOT, name), 'utf8')).toBe(readFileSync(resolve(ROOT, name.replace('public/data', 'data/config')), 'utf8'));
    }
  });
});
