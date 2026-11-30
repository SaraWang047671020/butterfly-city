// night-ghosts: Day_Timer, Missions and the night (Requirements 3, 4, 5, 13.1). Pure.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import type { MissionConfig, MissionTable } from '../../src/data/night-loader.ts';
import { canAccept, failedIn, MAX_OPEN, missionAt, missionOffer, missionStatus, openMissions, type Mission, type MissionTypeId, type MissionWorld } from '../../src/game/night/missions.ts';
import { MISSION_GHOSTS, missionGhosts, nextDay, nightOf, SWALLOW_AT } from '../../src/game/night/night.ts';
import { announceAt, clock, DEFAULT_LENGTH, extend, MIN_LENGTH, newDay, pause, resume, tick, turnOff } from '../../src/game/night/timer.ts';
import { quarterAt, quarterIndex } from '../../src/simulation/quarter.ts';
import type { QuarterKey } from '../../src/types/data-files.ts';

const CONFIG: MissionConfig = {
  budgetShare: 0.015,
  targetShares: { easy: 0.4, hard: 0.7 },
  toolShare: 0.1,
  types: [
    { id: 'fewerAbove', outcome: 'ghostPersons', area: 'district', deadlineQuarters: 6, step: 10, unit: 'persons', better: 'lower', sources: ['h'] },
    { id: 'rentBurden', outcome: 'rentBurden', area: 'district', deadlineQuarters: 8, step: 0.01, unit: 'percentage points', better: 'lower', sources: ['h'] },
    { id: 'livingCost', outcome: 'livingCostBurden', area: 'district', deadlineQuarters: 4, step: 0.01, unit: 'percentage points', better: 'lower', sources: ['h'] },
    { id: 'metroRiders', outcome: 'mrtEntries', area: 'city', deadlineQuarters: 4, step: 0.1, unit: 'percent', better: 'higher', sources: ['h'] },
  ],
  probes: [],
};

const DISTRICTS = [
  { code: '63000070', city: 'Taipei' },
  { code: '63000030', city: 'Taipei' },
  { code: '65000010', city: 'New Taipei' },
];

/** Every district (and city) has an entry of every type in every quarter whose Deadline is within the game. */
function tableOf(): MissionTable {
  const entries: Record<string, Record<string, Record<string, unknown>>> = {};
  for (const t of CONFIG.types) {
    const areas = t.area === 'city' ? ['Taipei', 'New Taipei'] : DISTRICTS.map((d) => d.code);
    for (const area of areas) {
      for (let q = 0; q + t.deadlineQuarters - 1 <= 43; q += 1) {
        ((entries[t.id] ??= {})[area] ??= {})[String(q)] = { best: 100, easy: 40, hard: 70, probe: 'elderCare.places', tools: ['elderCare', 'childcare'] };
      }
    }
  }
  return { schemaVersion: 1, entries: entries as MissionTable['entries'], probes: [], runs: 0 };
}
const TABLE = tableOf();

/** A world whose Outcome is `value(type, area, quarter)` in every computed quarter up to `last`. */
function world(last: number, value: (type: MissionTypeId, area: string, q: QuarterKey) => number | null = () => 0): MissionWorld {
  return {
    districts: DISTRICTS,
    givers: [
      { scene: '5.2', kind: 'A', district: '63000030', city: 'Taipei', theme: 'transit' },
      { scene: '4.3', kind: 'B', district: '63000070', city: 'Taipei', theme: 'rent' },
    ],
    computed: Array.from({ length: last + 1 }, (_, i) => quarterAt(i)),
    outcome: value,
  };
}

const mission = (type: MissionTypeId, area: string, q: QuarterKey, difficulty: 'easy' | 'hard' = 'hard'): Mission =>
  missionAt(CONFIG, TABLE, type, area, q, difficulty, { kind: 'model', district: area })!;

describe('Day_Timer (Requirement 3)', () => {
  it('a new game starts at 5 minutes and counts down to Next quarter', () => {
    let t = newDay(DEFAULT_LENGTH, 0, false);
    expect(t).toEqual({ length: 300, left: 300, running: true, off: false });
    const r = tick(t, 299);
    expect(r.expired).toBe(false);
    t = r.timer;
    const end = tick(t, 5);
    expect(end).toEqual({ timer: { length: 300, left: 0, running: false, off: false }, expired: true });
    expect(tick(end.timer, 1).expired).toBe(false);
  });

  it('pause, more time and off (WCAG 2.2.1)', () => {
    const t = newDay(300, 0, false);
    expect(tick(pause(t), 100).timer.left).toBe(300);
    expect(tick(resume(pause(t)), 100).timer.left).toBe(200);
    expect(extend(t).left).toBe(420);
    expect(tick(turnOff(t), 1000)).toEqual({ timer: turnOff(t), expired: false });
  });

  it('Mission_Ghosts shorten the next day, never below the minimum; off means no shortening', () => {
    fc.assert(
      fc.property(fc.constantFrom(180, 300, 480), fc.integer({ min: 0, max: 50 }), (len, groups) => {
        const t = newDay(len, groups, false);
        expect(t.length).toBeGreaterThanOrEqual(Math.min(len, MIN_LENGTH));
        expect(t.length).toBeLessThanOrEqual(len);
        expect(newDay(len, groups, true).length).toBe(len);
      }),
    );
    expect(newDay(300, 1, false).length).toBe(270);
  });

  it('shows minutes and seconds; announces at 1 minute and 30 seconds only', () => {
    expect(clock(252)).toBe('4:12');
    expect(clock(0)).toBe('0:00');
    expect(announceAt(61, 60)).toBe(60);
    expect(announceAt(31, 30)).toBe(30);
    expect(announceAt(45, 44)).toBeNull();
  });
});

describe('outcome Missions (revision 2, Requirement 4)', () => {
  it('an offer has 3 Missions of at least 2 types, the first easy, never from Kind C, and names no tool field or setting', () => {
    fc.assert(
      fc.property(fc.integer(), fc.integer({ min: 1, max: 36 }), (seed, i) => {
        const q = quarterAt(i);
        const offer = missionOffer(CONFIG, TABLE, world(i - 1), [], seed, q);
        expect(offer).toHaveLength(3);
        expect(new Set(offer.map((m) => m.type)).size).toBeGreaterThanOrEqual(2);
        expect(offer[0]!.difficulty).toBe('easy');
        for (const m of offer) {
          expect(['model', 'A', 'B']).toContain(m.giver.kind);
          expect(quarterIndex(m.deadline) - quarterIndex(m.accepted) + 1).toBe(CONFIG.types.find((t) => t.id === m.type)!.deadlineQuarters);
          const text = JSON.stringify(m);
          for (const field of ['places', 'unitsMatched', 'amount', 'households', 'mrtFareChange', 'unitsStarted', 'Rate']) expect(text).not.toContain(field);
        }
      }),
    );
  });

  it('is deterministic for the same seed, quarter and open Missions', () => {
    fc.assert(
      fc.property(fc.integer(), fc.integer({ min: 1, max: 36 }), (seed, i) => {
        const q = quarterAt(i);
        expect(missionOffer(CONFIG, TABLE, world(i - 1), [], seed, q)).toEqual(missionOffer(CONFIG, TABLE, world(i - 1), [], seed, q));
      }),
    );
  });

  it('never more than 2 open: no offer with 2 open, no third accepted, no same type and area twice', () => {
    const a = mission('livingCost', '63000070', '2018Q1');
    const b = mission('rentBurden', '63000030', '2018Q1');
    const w = world(quarterIndex('2017Q4'));
    expect(missionOffer(CONFIG, TABLE, w, [a, b], 1, '2018Q1')).toEqual([]);
    expect(canAccept(mission('fewerAbove', '65000010', '2018Q1'), [a, b], w)).toBe(false);
    expect(canAccept(mission('livingCost', '63000070', '2018Q2'), [a], w)).toBe(false);
    expect(canAccept(mission('livingCost', '63000030', '2018Q1'), [a], w)).toBe(true);
    for (let s = 0; s < 50; s += 1) {
      for (const m of missionOffer(CONFIG, TABLE, w, [a], s, '2018Q1')) expect(m.type === a.type && m.area === a.area).toBe(false);
    }
    expect(MAX_OPEN).toBe(2);
  });

  it('offers no Mission whose Deadline is after 2025Q4', () => {
    for (let s = 0; s < 30; s += 1) {
      for (const m of missionOffer(CONFIG, TABLE, world(40), [], s, '2025Q2')) expect(quarterIndex(m.deadline)).toBeLessThanOrEqual(43);
    }
    expect(missionAt(CONFIG, TABLE, 'rentBurden', '63000070', '2025Q1', 'hard', { kind: 'model', district: '63000070' })).toBeNull();
  });

  it('is met in the first computed quarter that reaches the target, not met at the Deadline, open before', () => {
    const m = mission('livingCost', '63000070', '2018Q1'); // Deadline 2018Q4, target 70
    const at = (q: QuarterKey, v: number) => (_t: MissionTypeId, _a: string, x: QuarterKey) => (x === q ? v : 10);
    expect(missionStatus(m, world(quarterIndex('2017Q4')))).toEqual({ state: 'open', value: null, quartersLeft: 4 });
    expect(missionStatus(m, world(quarterIndex('2018Q2'), at('2018Q2', 30)))).toEqual({ state: 'open', value: 30, quartersLeft: 2 });
    expect(missionStatus(m, world(quarterIndex('2018Q3'), at('2018Q3', 70)))).toEqual({ state: 'met', quarter: '2018Q3', value: 70 });
    expect(missionStatus(m, world(quarterIndex('2019Q2'), at('2018Q3', 70))).state).toBe('met');
    const late = world(quarterIndex('2019Q2'), at('2019Q1', 99));
    expect(missionStatus(m, late)).toEqual({ state: 'notMet', quarter: '2018Q4', value: 10 });
    expect(failedIn([m], late, '2018Q4')).toEqual([m]);
    expect(failedIn([m], late, '2019Q1')).toEqual([]);
    expect(openMissions([m], late)).toEqual([]);
  });
});

describe('the night (Requirement 5, revision 2)', () => {
  const failed = (area: string): Mission => mission(area === 'Taipei' ? 'metroRiders' : 'livingCost', area, '2018Q1');

  it('a Mission whose Deadline passed unmet adds 3 Mission_Ghosts to its district, or 1 to each of the 3 most haunted districts of a city', () => {
    expect(missionGhosts([], () => [], () => 0)).toEqual([]);
    expect(missionGhosts([failed('63000070')], () => [], () => 0)).toEqual([{ district: '63000070', count: MISSION_GHOSTS }]);
    const city = missionGhosts([failed('Taipei')], () => ['a', 'b', 'c', 'd'], (d) => ({ a: 1, b: 5, c: 5, d: 9 })[d] ?? 0);
    expect(city).toEqual([
      { district: 'd', count: 1 },
      { district: 'b', count: 1 },
      { district: 'c', count: 1 },
    ]);
  });

  it('a district is swallowed at the threshold; the two kinds stay apart', () => {
    const n = nightOf(['x', 'y'], (d) => (d === 'x' ? SWALLOW_AT - 3 : 1), [{ district: 'x', count: 3 }]);
    expect(n).toEqual([
      { district: 'x', modelGhosts: SWALLOW_AT - 3, missionGhosts: 3, swallowed: true },
      { district: 'y', modelGhosts: 1, missionGhosts: 0, swallowed: false },
    ]);
  });

  it('the next day is shorter for each Mission that failed that night; off means no shortening', () => {
    expect(nextDay(300, [failed('63000070')], false).length).toBe(270);
    expect(nextDay(300, [failed('63000070'), failed('63000030')], false).length).toBe(240);
    expect(nextDay(300, [], false).length).toBe(300);
    expect(nextDay(300, [failed('63000070')], true).length).toBe(300);
  });
});

import { pickLine } from '../../src/game/night/lines.ts';
import { canAddToHeritage, complete, findStep, lookOf, nextStep } from '../../src/game/night/scenes.ts';

describe('Ghost_Lines (Requirement 5A.1)', () => {
  it('picks a line per moment, the same for the same occasion', () => {
    const set = { meet: ['a', 'b', 'c'], ask: ['x'], met: [], notMet: ['n'], idle: ['i'] };
    expect(pickLine(set, 'met', 1, 'q')).toBeNull();
    expect(pickLine(set, 'ask', 1, 'q')).toBe('x');
    fc.assert(
      fc.property(fc.integer(), fc.string(), (seed, key) => {
        expect(pickLine(set, 'meet', seed, key)).toBe(pickLine(set, 'meet', seed, key));
      }),
    );
  });
});

describe('scenes (Requirements 6 to 9)', () => {
  it('ghosts of Kind A and B and the signs of Kind C appear at night only; a Memorial_Point is only a plaque', () => {
    expect(lookOf('A', 'day', false)).toEqual({ ghost: false, signs: false, plaque: false, investigate: false });
    expect(lookOf('A', 'night', false)).toMatchObject({ ghost: true, investigate: false });
    expect(lookOf('B', 'night', false)).toMatchObject({ ghost: true, investigate: true });
    expect(lookOf('C', 'night', false)).toEqual({ ghost: false, signs: true, plaque: false, investigate: true });
    expect(lookOf('C', 'day', true).plaque).toBe(true);
    expect(lookOf('memorial', 'night', false)).toEqual({ ghost: false, signs: false, plaque: true, investigate: false });
  });

  it('an Investigation unlocks step by step; the Heritage_Plan opens at its end', () => {
    const s = { id: '1.11', kind: 'C' as const, steps: ['place', 'event', 'people', 'today'] };
    let p: { found: readonly string[] } = { found: [] };
    expect(findStep(s, p, 'event')).toBe(p);
    for (const step of s.steps) {
      expect(canAddToHeritage(s, p)).toBe(false);
      expect(nextStep(s, p)).toBe(step);
      p = findStep(s, p, step);
    }
    expect(complete(s, p)).toBe(true);
    expect(canAddToHeritage(s, p)).toBe(true);
    expect(canAddToHeritage({ id: 'x', kind: 'A', steps: [] }, { found: [] })).toBe(false);
  });
});

describe('Missions never touch the Engine (revision 2, Requirement 4.7)', () => {
  it('missions.ts, night.ts, outcomes.ts and the NightController import nothing of the Engine but quarter arithmetic', async () => {
    const { readFileSync } = await import('node:fs');
    for (const f of ['src/game/night/missions.ts', 'src/game/night/night.ts', 'src/game/night/outcomes.ts', 'src/game/night/controller.ts']) {
      const imports = [...readFileSync(f, 'utf8').matchAll(/from '([^']+)'/g)].map((m) => m[1]!);
      for (const i of imports) if (i.includes('simulation/')) expect(i).toMatch(/simulation\/quarter\.ts$/);
    }
  });

  it('leaves its inputs unchanged (deep-frozen table, world and accepted list)', () => {
    const freeze = <T>(o: T): T => {
      if (o !== null && typeof o === 'object') {
        Object.freeze(o);
        for (const v of Object.values(o as object)) freeze(v);
      }
      return o;
    };
    const table = freeze(structuredClone(TABLE));
    const accepted = freeze([mission('livingCost', '63000070', '2018Q1')]);
    const w = freeze(world(quarterIndex('2018Q2')));
    expect(() => missionOffer(CONFIG, table, w, accepted, 3, '2018Q3')).not.toThrow();
    expect(() => missionStatus(accepted[0]!, w)).not.toThrow();
  });
});
