// city-memory task 2.3: Hidden_Costs. Hand-worked cases of the rule, purity and the cache, and the measurement of
// 2026-12-03 as a real test: moderate cuts leave people behind while the city averages show no change; only adding
// never does.
import { describe, expect, it } from 'vitest';
import { hiddenCosts, streaks, type MemoryDistrict } from '../../src/game/memory/hidden.ts';
import { quarterAt } from '../../src/simulation/quarter.ts';
import type { SimState } from '../../src/types/simulation.ts';
import { probeInputs, probeStrategy } from '../../scripts/city-memory/probe.ts';
import { STRATEGIES } from '../../scripts/city-memory/strategies.ts';

const D: MemoryDistrict[] = [
  { code: 'a', city: 'Taipei' },
  { code: 'b', city: 'Taipei' },
  { code: 'c', city: 'New Taipei' },
];
const CONFIG = { persons: 10, step: { rentBurden: 0.1, livingCostBurden: 0.1, commuteTime: 0.1 } };

/** A state: every district 30 % rent burden, 6 % cost of living, 40 min, 1000 people; overrides per district. */
function state(i: number, o: { rent?: Record<string, number>; ghosts?: Record<string, number>; displaced?: Record<string, number> } = {}): SimState {
  const per = (v: number, over?: Record<string, number>) => Object.fromEntries(D.map((d) => [d.code, over?.[d.code] ?? v]));
  const causes = Object.fromEntries(
    D.map((d) => [d.code, { causes: [{ kind: 'ghost-group', id: 'ghost-rent-housed', contribution: o.ghosts?.[d.code] ?? 0, parameterIds: [], sourceIds: [], parameters: [] }] }]),
  );
  return {
    quarter: quarterAt(i),
    values: { rentBurden: per(30, o.rent), livingCostBurden: per(6), meanCommuteTime: per(40), population: per(1000) },
    causes: { ghostCount: causes },
    migration: { displaced: per(0, o.displaced), movedIn: per(0), exits: 0 },
  } as unknown as SimState;
}
const realRun = Array.from({ length: 8 }, (_, i) => state(i));

describe('Hidden_Costs (task 2.1)', () => {
  it('counts a group of 10 or more while the city averages show no change, and only then', () => {
    // District a: 0.02 ghosts × 1000 = 20 persons above a line; rent burden +0.15 there, so the Taipei average
    // (a and b, equal population) is +0.075, under the step of 0.1: hidden.
    const player = Array.from({ length: 8 }, (_, i) => state(i, { ghosts: { a: 0.02 }, rent: { a: 30.15 } }));
    const q = hiddenCosts(player, realRun, D, CONFIG, 1000);
    expect(q[0]!.districts['a']).toMatchObject({ aboveLine: 20, persons: 20, hidden: true });
    expect(q[0]!.averages['Taipei']!.rentBurden).toBeCloseTo(0.075);
    expect(q[0]!.districts['b']!.hidden).toBe(false);
    expect(streaks(q, 'a')).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('is not hidden when the city average moves by a shown step, nor under 10 persons', () => {
    const visible = Array.from({ length: 4 }, (_, i) => state(i, { ghosts: { a: 0.05 }, rent: { a: 30.3 } }));
    expect(hiddenCosts(visible, realRun, D, CONFIG, 1000)[0]!.districts['a']!.hidden).toBe(false);
    const small = Array.from({ length: 4 }, (_, i) => state(i, { ghosts: { a: 0.009 } }));
    expect(hiddenCosts(small, realRun, D, CONFIG, 1000)[0]!.districts['a']!.hidden).toBe(false);
  });

  it('counts residents moved out cumulatively, and the group is the larger of the two', () => {
    const player = Array.from({ length: 4 }, (_, i) => state(i, { displaced: { c: 4 } }));
    const q = hiddenCosts(player, realRun, D, CONFIG, 1000);
    expect(q.map((x) => x.districts['c']!.movedOut)).toEqual([4, 8, 12, 16]);
    expect(q.map((x) => x.districts['c']!.hidden)).toEqual([false, false, true, true]);
    expect(streaks(q, 'c')).toEqual([0, 0, 1, 2]);
  });

  it('is pure and cached: frozen inputs, the same array for the same run', () => {
    const freeze = <T>(o: T): T => {
      if (o !== null && typeof o === 'object' && !Object.isFrozen(o)) {
        Object.freeze(o);
        for (const v of Object.values(o as object)) freeze(v);
      }
      return o;
    };
    const player = freeze(Array.from({ length: 4 }, (_, i) => state(i, { ghosts: { a: 0.02 } })));
    const a = hiddenCosts(player, freeze(realRun), D, CONFIG, 1000);
    expect(hiddenCosts(player, realRun, D, CONFIG, 1000)).toBe(a);
    expect(hiddenCosts(player, realRun, D, { ...CONFIG, persons: 50 }, 1000)).not.toBe(a);
  });
});

describe('the measurement of 2026-12-03 as a test (task 2.3)', { timeout: 600_000 }, () => {
  const { inputs, real, config } = probeInputs();
  it('a rent subsidy at 50 % leaves a Hidden_Cost of at least 4 quarters in some district', () => {
    const r = probeStrategy(inputs, real, config, STRATEGIES.find((s) => s.name === 'rent subsidy at 50 %')!);
    expect(r.error).toBeNull();
    expect(Object.keys(r.districts).length).toBeGreaterThan(0);
  });
  it('only adding leaves none', () => {
    for (const s of STRATEGIES.filter((x) => x.onlyAdds)) {
      const r = probeStrategy(inputs, real, config, s);
      expect([s.name, r.error, r.districts]).toEqual([s.name, null, {}]);
    }
  });
});
