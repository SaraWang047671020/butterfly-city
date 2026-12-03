// city-memory task 1.2: file tests of data/config/city-memory.json — thresholds in range, the five stages, the
// invented names in both languages and not among the public persons of the Banned_Term_List, a status field, and
// the copy in public/data.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MEMORY_STAGES, validateMemoryConfig } from '../../src/data/memory-loader.ts';
import { BANNED_TERMS_FILE, parseTermList } from '../../scripts/pipeline/banned-terms.ts';

const ROOT = resolve(import.meta.dirname, '..', '..');
const RAW = JSON.parse(readFileSync(resolve(ROOT, 'data/config/city-memory.json'), 'utf8')) as Record<string, unknown>;
const clone = (): Record<string, unknown> => JSON.parse(JSON.stringify(RAW)) as Record<string, unknown>;

describe('city-memory.json (task 1)', () => {
  it('validates with the approved rules: 10 persons, a step of 0.1, 4 then 2 quarters, 4 quarters to count as ignored', () => {
    const r = validateMemoryConfig(RAW);
    if (!r.ok) throw new Error(r.error);
    expect(r.value).toMatchObject({ persons: 10, step: { rentBurden: 0.1, livingCostBurden: 0.1, commuteTime: 0.1 }, firstStage: 4, nextStage: 2, ignoredAfter: 4 });
    expect(r.value.stages).toEqual(MEMORY_STAGES);
    expect(r.value.rule['zh-Hant']).toBe('遊戲規則，不是政策目標。');
  });

  it('rejects thresholds out of range, other stages, a name in one language only and a missing status', () => {
    const bad = (f: (x: Record<string, unknown>) => void) => {
      const x = clone();
      f(x);
      return validateMemoryConfig(x).ok;
    };
    expect(bad((x) => void (x['persons'] = 0))).toBe(false);
    expect(bad((x) => void (x['persons'] = 2.5))).toBe(false);
    expect(bad((x) => void ((x['step'] as Record<string, number>)['commuteTime'] = 0))).toBe(false);
    expect(bad((x) => void (x['firstStage'] = 0))).toBe(false);
    expect(bad((x) => void (x['stages'] = ['normal', 'reveal']))).toBe(false);
    expect(bad((x) => void ((x['names'] as { list: Record<string, string>[] }).list[0]!['en'] = ''))).toBe(false);
    expect(bad((x) => void delete (x['names'] as Record<string, unknown>)['status'])).toBe(false);
  });

  it('keeps the invented names unshown until approved in both languages', () => {
    const r = validateMemoryConfig(RAW);
    if (!r.ok) throw new Error(r.error);
    expect(r.value.names.approved).toBe(false);
    const x = clone();
    (x['names'] as { status: Record<string, string> }).status = { en: 'approved', 'zh-Hant': 'approved' };
    const a = validateMemoryConfig(x);
    expect(a.ok && a.value.names.approved).toBe(true);
  });

  it('no invented name is the name of a public person of the Banned_Term_List', () => {
    const terms = parseTermList(readFileSync(resolve(ROOT, BANNED_TERMS_FILE), 'utf8')).map((t) => t.toLowerCase());
    const r = validateMemoryConfig(RAW);
    if (!r.ok) throw new Error(r.error);
    for (const n of r.value.names.list) {
      for (const t of terms) {
        expect(n['zh-Hant'].includes(t)).toBe(false);
        expect(n.en.toLowerCase().includes(t)).toBe(false);
      }
    }
    expect(new Set(r.value.names.list.map((n) => n['zh-Hant'])).size).toBe(r.value.names.list.length);
  });

  it('public/data has the same file (npm run story-files)', () => {
    expect(readFileSync(resolve(ROOT, 'public/data/city-memory.json'), 'utf8')).toBe(readFileSync(resolve(ROOT, 'data/config/city-memory.json'), 'utf8'));
  });
});
