// night-ghosts revision 2, tasks 3.3 and 3.4: the Mission file, the Mission_Table and reachability (Requirement 4.3).
// Reads public/data/mission-table.json (npm run missions) and runs the Engine on the real files.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { validateMissionConfig, validateMissionTable, type MissionConfig, type MissionTable } from '../../../src/data/night-loader.ts';
import { run } from '../../../src/simulation/engine.ts';
import { quarterAt, quarterIndex } from '../../../src/simulation/quarter.ts';
import { RULE_REGISTRY } from '../../../src/simulation/registry.ts';
import type { PolicySetting, PolicyTimeline, SimState, ToolSetting } from '../../../src/types/simulation.ts';
import { adaptInputs, type BacktestInputs } from '../../../scripts/backtest/adapt.ts';
import { response, targetOf } from '../../../scripts/missions/table.ts';

const ROOT = resolve(import.meta.dirname, '..', '..', '..');
const read = (p: string): unknown => JSON.parse(readFileSync(resolve(ROOT, p), 'utf8'));

const cfg = validateMissionConfig(read('data/config/missions.json'));
if (!cfg.ok) throw new Error(cfg.error);
const config: MissionConfig = cfg.value;
const tbl = validateMissionTable(read('public/data/mission-table.json'), config);
if (!tbl.ok) throw new Error(tbl.error);
const table: MissionTable = tbl.value;

describe('Mission file and Mission_Table (task 3.3)', () => {
  it('has the four approved types with Deadlines of 4 to 8 quarters', () => {
    expect(config.types.map((t) => [t.id, t.deadlineQuarters])).toEqual([
      ['fewerAbove', 6],
      ['rentBurden', 8],
      ['livingCost', 4],
      ['metroRiders', 4],
    ]);
  });

  it('has entries for every type, and every target is at most 70 % of its measured response and at least one step', () => {
    for (const type of config.types) {
      const byArea = table.entries[type.id] ?? {};
      expect(Object.keys(byArea).length, type.id).toBeGreaterThan(0);
      for (const byQ of Object.values(byArea)) {
        for (const [qi, e] of Object.entries(byQ)) {
          expect(e.hard).toBeLessThanOrEqual(e.best * config.targetShares.hard + 1e-9);
          expect(e.easy).toBeGreaterThanOrEqual(type.step - 1e-9);
          expect(e.easy).toBe(targetOf(e.best, config.targetShares.easy, type.step));
          expect(Number(qi) + type.deadlineQuarters - 1).toBeLessThanOrEqual(43);
          expect(e.tools.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('rejects a target above 70 % of the response and a Deadline after 2025Q4', () => {
    const bad = { schemaVersion: 1, probes: [], runs: 0, entries: { livingCost: { '63000010': { '2': { best: 1, easy: 0.4, hard: 0.9, probe: 'x.y', tools: ['x'] } } } } };
    expect(validateMissionTable(bad, config).ok).toBe(false);
    const late = { schemaVersion: 1, probes: [], runs: 0, entries: { livingCost: { '63000010': { '41': { best: 1, easy: 0.4, hard: 0.7, probe: 'x.y', tools: ['x'] } } } } };
    expect(validateMissionTable(late, config).ok).toBe(false);
  });
});

// ---------------------------------------------------------------- reachability (task 3.4)

let inputs: BacktestInputs;
beforeAll(() => {
  const a = adaptInputs();
  if (!a.ok) throw new Error(a.reason);
  inputs = a.inputs;
});

function setField(s: PolicySetting, tool: string, field: string, area: string, f: (v: number) => number): PolicySetting {
  const t = s.tools[tool] as ToolSetting | undefined;
  const v = t?.[field]?.[area];
  if (t === undefined || typeof v !== 'number') return s;
  return { ...s, tools: { ...s.tools, [tool]: { ...t, [field]: { ...t[field], [area]: f(v) } } } };
}

/**
 * The Probe of an entry held from `from` to the Deadline, funded inside the city: on each budget-exceeded error, 20 %
 * of that year's remaining social housing starts of the city are cut; WHEN the city starts no social housing that
 * year (Taipei 2015), 20 % of a city tool that does not move this Outcome (not in the entry's tools) is cut instead.
 */
function fundedRun(probeKey: string, city: string, from: number, deadline: number, moving: readonly string[]): SimState[] {
  const [tool, field] = probeKey.split('.') as [string, string];
  const size = table.probes.find((p) => p.tool === tool && p.field === field && p.city === city && p.start === quarterAt(from));
  if (size === undefined) throw new Error(`no probe ${probeKey} ${city} ${from}`);
  const districts = inputs.baseline.districts.filter((d) => d.city === city).map((d) => d.code);
  const fallbacks = [
    ['elderCare', 'places'],
    ['childcare', 'places'],
    ['rentSubsidy', 'households'],
    ['sublease', 'unitsMatched'],
  ].filter(([t]) => t !== tool && !moving.includes(t!)) as [string, string][];
  let track: PolicyTimeline = inputs.track.map((s) => {
    const q = quarterIndex(s.quarter);
    return q >= from && q <= deadline ? setField(s, tool, field, city, (v) => v + size.delta) : s;
  });
  const cutYear = (year: number, cutOne: (s: PolicySetting, mark: () => void) => PolicySetting): boolean => {
    let cut = false;
    track = track.map((s) => {
      const q = quarterIndex(s.quarter);
      if (Number(s.quarter.slice(0, 4)) !== year || q < from) return s;
      return cutOne(s, () => {
        cut = true;
      });
    });
    return cut;
  };
  const down = (mark: () => void) => (v: number): number => {
    const next = Math.floor(v * 0.8);
    if (next !== v) mark();
    return next;
  };
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const r = run(track, [], inputs.params, inputs.baseline, inputs.track, inputs.commute, quarterAt(deadline), { registry: RULE_REGISTRY });
    if (r.ok) return [...r.states];
    if (r.error.code !== 'budget-exceeded') throw new Error(`${probeKey} ${city} ${from}: ${r.error.code} ${r.error.message}`);
    const year = Number((r.error.details as { year: number }).year);
    let cut = cutYear(year, (s, mark) => districts.reduce((o, d) => setField(o, 'socialHousing', 'unitsStarted', d, down(mark)), s));
    for (const [t, f] of fallbacks) {
      if (cut) break;
      cut = cutYear(year, (s, mark) => setField(s, t, f, city, down(mark)));
    }
    if (!cut) throw new Error(`${probeKey} ${city} ${from}: year ${year} cannot be funded inside the city`);
  }
  throw new Error(`${probeKey} ${city} ${from}: no funded plan`);
}

describe('reachability with the budget enforced (task 3.4, Requirement 4.3)', () => {
  const size = (): number => {
    const s = inputs.params['ghost.size'];
    return s !== undefined && s.kind === 'scalar' ? s.value : 1000;
  };
  for (const type of config.types) {
    for (const [label, around] of [['early', 6], ['middle', 20], ['late', 34]] as const) {
      it(`${type.id}: the hard target of the best ${label} entry is met by its Deadline`, () => {
        // The best entry of the type within ±4 quarters of `around`.
        let best: { area: string; qi: number; hard: number; probe: string; tools: readonly string[] } | null = null;
        for (const [area, byQ] of Object.entries(table.entries[type.id] ?? {})) {
          for (const [qi, e] of Object.entries(byQ)) {
            const q = Number(qi);
            if (Math.abs(q - around) > 4) continue;
            if (best === null || e.best > (table.entries[type.id]![best.area]![String(best.qi)]!.best)) best = { area, qi: q, hard: e.hard, probe: e.probe, tools: e.tools };
          }
        }
        expect(best, `no entry near ${around}`).not.toBeNull();
        if (best === null) return;
        const city = type.area === 'city' ? best.area : inputs.baseline.districts.find((d) => d.code === best!.area)!.city;
        const deadline = best.qi + type.deadlineQuarters - 1;
        const states = fundedRun(best.probe, city, best.qi, deadline, best.tools);
        const realRun = run(inputs.track, [], inputs.params, inputs.baseline, inputs.track, inputs.commute, quarterAt(deadline), { registry: RULE_REGISTRY });
        if (!realRun.ok) throw new Error('real run');
        const districtsOf = (c: string) => inputs.baseline.districts.filter((d) => d.city === c).map((d) => d.code);
        let met = false;
        for (let q = best.qi; q <= deadline; q += 1) {
          if (response(type, best.area, states[q]!, realRun.states[q]!, districtsOf, size()) >= best.hard - 1e-9) met = true;
        }
        expect(met).toBe(true);
      }, 300_000);
    }
  }
});
