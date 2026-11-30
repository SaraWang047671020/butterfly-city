// night-ghosts revision 2, task 5 (Requirement 10A): Concerns, their state, Citizen_Line picks and Citizen requests.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { MissionConfig, MissionTable } from '../../src/data/night-loader.ts';
import { CONCERNS, validateCitizenFile } from '../../src/data/story-loader.ts';
import { CONCERN_TYPE, citizenRequest, concernArea, concernState, pickCitizenLine, type CitizenRef } from '../../src/game/night/citizens.ts';
import { missionAt, MAX_OPEN, type Mission, type MissionTypeId, type MissionWorld } from '../../src/game/night/missions.ts';
import { quarterAt, quarterIndex } from '../../src/simulation/quarter.ts';
import type { QuarterKey } from '../../src/types/data-files.ts';

const ROOT = resolve(import.meta.dirname, '..', '..');
const districts = (JSON.parse(readFileSync(resolve(ROOT, 'public/data/districts.json'), 'utf8')) as { districts: { code: string }[] }).districts;
const CODES = new Set(districts.map((d) => d.code));
const RAW = JSON.parse(readFileSync(resolve(ROOT, 'data/config/citizens.json'), 'utf8')) as Record<string, unknown>;

const CONFIG: MissionConfig = {
  budgetShare: 0.015,
  targetShares: { easy: 0.4, hard: 0.7 },
  toolShare: 0.1,
  types: [
    { id: 'rentBurden', outcome: 'rentBurden', area: 'district', deadlineQuarters: 8, step: 0.01, unit: 'pp', better: 'lower', sources: ['h'] },
    { id: 'livingCost', outcome: 'livingCostBurden', area: 'district', deadlineQuarters: 4, step: 0.01, unit: 'pp', better: 'lower', sources: ['h'] },
    { id: 'metroRiders', outcome: 'mrtEntries', area: 'city', deadlineQuarters: 4, step: 0.1, unit: '%', better: 'higher', sources: ['h'] },
  ],
  probes: [],
};
const entry = { best: 1, easy: 0.4, hard: 0.7, probe: 'x.y', tools: ['elderCare'] };
const all = (n: number) => Object.fromEntries(Array.from({ length: 44 - n + 1 }, (_, q) => [String(q), entry]));
const TABLE: MissionTable = {
  schemaVersion: 1,
  probes: [],
  runs: 0,
  entries: {
    rentBurden: { '65000020': all(8), '63000050': all(8) },
    livingCost: { '63000050': all(4), '65000010': all(4) },
    metroRiders: { Taipei: all(4), 'New Taipei': all(4) },
  },
};

const LIN: CitizenRef = { id: 'lin-wanhua', concern: 'elderCare', homeCode: '63000050', city: 'Taipei' };
const TING: CitizenRef = { id: 'ting-zhonghe', concern: 'commute', homeCode: '65000030', city: 'New Taipei' };
const HAO: CitizenRef = { id: 'hao-sanchong', concern: 'rent', homeCode: '65000020', city: 'New Taipei' };
const BANDS = { rent: 0.01, commute: 0.1, childcare: 0.01, elderCare: 0.01 };

function world(last: number, value: (t: MissionTypeId, area: string, q: QuarterKey) => number | null = () => 0): MissionWorld {
  return { districts: [], givers: [], computed: Array.from({ length: last + 1 }, (_, i) => quarterAt(i)), outcome: value };
}

describe('citizens.json Concerns (task 5.1)', () => {
  it('validates; every persona has a Concern and the six cover all four', () => {
    const r = validateCitizenFile(RAW, CODES);
    if (!r.ok) throw new Error(r.error);
    expect(Object.fromEntries(r.value.personas.map((p) => [p.id, p.concern]))).toEqual({
      'ting-zhonghe': 'commute',
      'lin-wanhua': 'elderCare',
      'huang-banqiao': 'childcare',
      'kai-tamsui': 'commute',
      'mei-daan': 'rent',
      'hao-sanchong': 'rent',
    });
    expect(new Set(r.value.personas.map((p) => p.concern))).toEqual(new Set(CONCERNS));
  });

  it('rejects a missing or unknown Concern, a Concern nobody has, and a missing band', () => {
    const clone = () => JSON.parse(JSON.stringify(RAW)) as { personas: Record<string, unknown>[]; concernBands: Record<string, unknown> };
    const a = clone();
    delete a.personas[0]!['concern'];
    expect(validateCitizenFile(a, CODES).ok).toBe(false);
    const b = clone();
    b.personas[1]!['concern'] = 'parks';
    expect(validateCitizenFile(b, CODES).ok).toBe(false);
    const c = clone();
    c.personas[2]!['concern'] = 'rent'; // Huang was the only childcare Concern
    expect(validateCitizenFile(c, CODES).ok).toBe(false);
    const d = clone();
    delete d.concernBands['rent'];
    expect(validateCitizenFile(d, CODES).ok).toBe(false);
  });
});

describe('Concern state (task 5.2)', () => {
  it('reads the Outcome of its type in its area: the home city for commute, the home district otherwise', () => {
    expect(CONCERN_TYPE).toEqual({ rent: 'rentBurden', commute: 'metroRiders', childcare: 'livingCost', elderCare: 'livingCost' });
    expect(concernArea(TING)).toBe('New Taipei');
    expect(concernArea(LIN)).toBe('63000050');
  });

  it('is better at or above the band, worse at or below minus the band, else about the same; null before computing', () => {
    const at = (v: number) => world(10, () => v);
    expect(concernState(LIN, at(0.01), quarterAt(10), BANDS)).toEqual({ state: 'better', value: 0.01 });
    expect(concernState(LIN, at(0.005), quarterAt(10), BANDS)?.state).toBe('same');
    expect(concernState(LIN, at(-0.02), quarterAt(10), BANDS)?.state).toBe('worse');
    expect(concernState(TING, at(0.05), quarterAt(10), BANDS)?.state).toBe('same');
    expect(concernState(LIN, at(1), quarterAt(11), BANDS)).toBeNull();
    expect(concernState(LIN, world(10, () => null), quarterAt(10), BANDS)).toBeNull();
  });

  it('picks the same line for the same citizen, occasion and quarter', () => {
    fc.assert(
      fc.property(fc.integer(), fc.integer({ min: 0, max: 43 }), (seed, q) => {
        const lines = ['a', 'b', 'c', 'd'];
        const one = pickCitizenLine(lines, seed, 'lin-wanhua', 'talk', quarterAt(q));
        expect(pickCitizenLine(lines, seed, 'lin-wanhua', 'talk', quarterAt(q))).toBe(one);
        expect(lines).toContain(one);
      }),
    );
    expect(pickCitizenLine([], 1, 'x', 'talk', '2018Q1')).toBeNull();
  });
});

describe('Citizen requests (task 5.3, Requirement 10A.3)', () => {
  it('is an easy Mission of the Concern type in its area, with the Citizen as giver', () => {
    const m = citizenRequest(CONFIG, TABLE, HAO, [], world(9), '2017Q3')!;
    expect(m).toMatchObject({ type: 'rentBurden', area: '65000020', difficulty: 'easy', target: 0.4, giver: { kind: 'citizen', persona: 'hao-sanchong' } });
    expect(quarterIndex(m.deadline) - quarterIndex(m.accepted)).toBe(7);
    expect(citizenRequest(CONFIG, TABLE, TING, [], world(9), '2017Q3')).toMatchObject({ type: 'metroRiders', area: 'New Taipei' });
  });

  it('is never a third open Mission, nor the same type and area as an open one; none without a target', () => {
    const open = (t: MissionTypeId, area: string): Mission => missionAt(CONFIG, TABLE, t, area, '2017Q2', 'hard', { kind: 'model', district: area })!;
    const w = world(9);
    const two = [open('livingCost', '65000010'), open('metroRiders', 'Taipei')];
    expect(two).toHaveLength(MAX_OPEN);
    expect(citizenRequest(CONFIG, TABLE, HAO, two, w, '2017Q3')).toBeNull();
    expect(citizenRequest(CONFIG, TABLE, LIN, [open('livingCost', '63000050')], w, '2017Q3')).toBeNull();
    expect(citizenRequest(CONFIG, TABLE, HAO, [open('livingCost', '63000050')], w, '2017Q3')).not.toBeNull();
    const huang: CitizenRef = { id: 'huang-banqiao', concern: 'childcare', homeCode: '65000010', city: 'New Taipei' };
    expect(citizenRequest(CONFIG, { ...TABLE, entries: {} }, huang, [], w, '2017Q3')).toBeNull();
    // The Deadline would be after 2025Q4: no request.
    expect(citizenRequest(CONFIG, TABLE, HAO, [], world(38), '2025Q2')).toBeNull();
  });
});
