// city-memory task 3.4: Policy_Records, Anomaly stages, Defensiveness and the Core_Report. No Anomaly without a
// Hidden_Cost; stages never go back; Defensiveness only from uninvestigated Anomalies and choices; records
// deterministic and from the Save; no Engine import beyond types and quarter arithmetic.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { anomaliesOf, defensiveness, stageOf, type DistrictAnomaly } from '../../src/game/memory/anomalies.ts';
import { coreReport } from '../../src/game/memory/core.ts';
import { hiddenCosts, type HiddenQuarter, type MemoryDistrict } from '../../src/game/memory/hidden.ts';
import { policyRecords } from '../../src/game/memory/records.ts';
import { quarterAt } from '../../src/simulation/quarter.ts';
import type { SimState } from '../../src/types/simulation.ts';
import { probeInputs } from '../../scripts/city-memory/probe.ts';
import { applyStrategy, STRATEGIES } from '../../scripts/city-memory/strategies.ts';
import { run } from '../../src/simulation/engine.ts';
import { RULE_REGISTRY } from '../../src/simulation/registry.ts';

const RULES = { firstStage: 4, nextStage: 2 };

/** Hidden_Costs where district `x` is hidden in the quarters marked 1. */
function costsOf(pattern: string): HiddenQuarter[] {
  return [...pattern].map((c, i) => ({
    quarter: quarterAt(i),
    averages: {},
    unchanged: {},
    districts: { x: { aboveLine: 20, movedOut: 0, persons: 20, hidden: c === '1' }, y: { aboveLine: 0, movedOut: 0, persons: 0, hidden: false } },
  }));
}

describe('Anomaly stages (task 3.2)', () => {
  it('reaches normal after 4 quarters and each next stage 2 quarters later, up to reveal', () => {
    expect([3, 4, 5, 6, 8, 10, 12, 30].map((n) => stageOf(n, RULES))).toEqual([null, 'normal', 'normal', 'dissonance', 'absence', 'echo', 'reveal', 'reveal']);
  });

  it('no Anomaly without a Hidden_Cost; the stage never goes back and stops advancing when the cost ends', () => {
    expect(anomaliesOf(costsOf('111000000'), ['x', 'y'], RULES)).toEqual([]);
    const a = anomaliesOf(costsOf('1111110001111'), ['x', 'y'], RULES);
    expect(a).toHaveLength(1);
    expect(a[0]).toMatchObject({ district: 'x', stage: 'dissonance', active: true, streak: 4, reached: { normal: '2015Q4', dissonance: '2016Q2' } });
    // A second, shorter run does not advance it; a longer one does.
    expect(anomaliesOf(costsOf('11111100011111111'), ['x'], RULES)[0]!.stage).toBe('absence');
  });
});

describe('Defensiveness (task 3.2)', () => {
  const an: DistrictAnomaly = { district: 'x', stage: 'normal', reached: { normal: '2016Q1' }, active: true, streak: 4 };
  it('rises by one for an Anomaly not opened within 4 quarters, never before the deadline', () => {
    expect(defensiveness([an], {}, '2016Q4', 4, [])).toBe(0);
    expect(defensiveness([an], {}, '2017Q1', 4, [])).toBe(1);
    expect(defensiveness([an], { x: '2016Q3' }, '2018Q1', 4, [])).toBe(0);
    expect(defensiveness([an], { x: '2017Q2' }, '2018Q1', 4, [])).toBe(1);
  });
  it('rises with "keep internal" (+1) and "leave it to CITY CORE" (+2), capped at 3, and with nothing else', () => {
    expect(defensiveness([], {}, '2020Q1', 4, ['public', 'compensate', 'replan'])).toBe(0);
    expect(defensiveness([], {}, '2020Q1', 4, ['internal'])).toBe(1);
    expect(defensiveness([an], {}, '2020Q1', 4, ['core', 'internal'])).toBe(3);
  });
});

describe('Policy_Records and the Core_Report on a real run (tasks 3.1, 3.3)', { timeout: 600_000 }, () => {
  const { inputs, real, config } = probeInputs();
  const s = STRATEGIES.find((x) => x.name === 'rent subsidy at 80 %')!;
  const r = run(applyStrategy(inputs.track, s), [], inputs.params, inputs.baseline, inputs.track, inputs.commute, quarterAt(43), { registry: RULE_REGISTRY, budgetMode: 'record' });
  if (!r.ok) throw new Error(r.error.code);
  const player: readonly SimState[] = r.states;
  const districts: MemoryDistrict[] = inputs.baseline.districts.map((d) => ({ code: d.code, city: d.city }));
  const costs = hiddenCosts(player, real, districts, config, 1000);
  const realOf = (tool: string, field: string, area: string, q: string) =>
    (inputs.track.find((x) => x.quarter === q)?.tools[tool as never] as Record<string, Record<string, number>> | undefined)?.[field]?.[area] ?? null;
  // The Policy_Differences of the strategy, as the Save stores them (value − real).
  const diffs = ['Taipei', 'New Taipei'].map((area) => ({
    tool: 'rentSubsidy' as const,
    field: 'amount',
    area,
    diffs: Array.from({ length: 44 }, (_, i) => {
      const v = realOf('rentSubsidy', 'amount', area, quarterAt(i)) ?? 0;
      return Math.round(v * 0.8) - v;
    }),
  }));

  it('keeps a record for every quarter whose setting changed, with the districts the tool reached', () => {
    const recs = policyRecords(diffs, realOf, player, real, costs, districts);
    expect(recs.length).toBeGreaterThanOrEqual(2);
    const first = recs.find((x) => x.quarter === '2015Q1' && x.area === 'Taipei')!;
    expect(first).toMatchObject({ tool: 'rentSubsidy', field: 'amount' });
    expect(first.change).toBeLessThan(0);
    expect(first.reached.length).toBeGreaterThan(0);
    expect(first.after).toHaveLength(44);
    expect(policyRecords(diffs, realOf, player, real, costs, districts)).toEqual(recs);
  });

  it('the Core_Report states the real values and leaves out exactly the districts with an Anomaly, unless public', () => {
    const anomalies = anomaliesOf(costs, districts.map((d) => d.code), config);
    expect(anomalies.length).toBeGreaterThan(0);
    const rep = coreReport(player, real, costs, anomalies, districts, [], 0)!;
    expect(rep.quarter).toBe('2025Q4');
    expect(rep.leftOut.map((x) => x.district)).toEqual(anomalies.map((a) => a.district));
    const one = anomalies[0]!.district;
    expect(coreReport(player, real, costs, anomalies, districts, [one], 0)!.leftOut.map((x) => x.district)).not.toContain(one);
    for (const city of ['Taipei', 'New Taipei']) for (const v of Object.values(rep.averages[city]!)) expect(Number.isFinite(v.player) && Number.isFinite(v.real)).toBe(true);
  });
});

describe('purity (task 3.4)', () => {
  it('the memory modules import nothing of the Engine but quarter arithmetic, and no UI', () => {
    for (const f of ['hidden', 'records', 'anomalies', 'core']) {
      const text = readFileSync(`src/game/memory/${f}.ts`, 'utf8');
      for (const m of text.matchAll(/from '([^']+)'/g)) {
        if (m[1]!.includes('simulation/')) expect(m[1]).toMatch(/simulation\/quarter\.ts$/);
        expect(m[1]).not.toContain('/ui/');
      }
    }
  });
});
