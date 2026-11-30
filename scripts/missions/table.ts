/**
 * Mission_Table (night-ghosts revision 2, design "Mission_Table"): what the Engine can move.
 *
 * For each Probe (one tool and field in one city, in its helping direction) and each start quarter q, the Engine runs
 * the real track with the Probe held from q on (`budgetMode: 'record'`, so the extra spending is recorded, not refused).
 * The Probe size costs about `budgetShare` of the Annual_Budget of q's year: the tool's own charge of one unit, scaled;
 * halved while it breaks a Documented_Limit. For every Mission type and area, the response is the difference from the
 * real track at the Deadline quarter q + deadline − 1, in the better direction. The target of an area and start quarter
 * is a share of the best Probe response (easy, hard), rounded down to the shown step; none when it rounds to 0. The
 * tools listed for a Mission are the Probes whose response is at least `toolShare` of the best.
 */
import { run } from '../../src/simulation/engine.ts';
import { planBudget } from '../../src/simulation/budget.ts';
import { QUARTER_COUNT } from '../../src/simulation/constants.ts';
import { quarterAt, quarterIndex } from '../../src/simulation/quarter.ts';
import { RULE_REGISTRY } from '../../src/simulation/registry.ts';
import type { CityName, DistrictCode, QuarterKey } from '../../src/types/data-files.ts';
import type { PolicySetting, PolicyTimeline, SimState, ToolSetting } from '../../src/types/simulation.ts';
import type { BacktestInputs } from '../backtest/adapt.ts';
import type { MissionConfig, MissionTable, MissionType, Probe, ProbeSize, TableEntry } from '../../src/data/night-loader.ts';

export type { MissionConfig, MissionTable } from '../../src/data/night-loader.ts';

const CITIES: readonly CityName[] = ['Taipei', 'New Taipei'];

/** Ghost difference of a district in persons: the Causes of the ghost count other than Baseline and bound. */
export function ghostPersons(state: SimState, code: DistrictCode, size: number): number {
  let ghosts = 0;
  for (const c of state.causes['ghostCount']?.[code]?.causes ?? []) if (c.id !== 'baseline' && c.id !== 'bound') ghosts += c.contribution;
  return ghosts * size;
}

/** The Outcome of a Mission type in an area, player minus real, in the better direction (positive is better). */
export function response(
  type: MissionType,
  area: string,
  player: SimState,
  real: SimState,
  districtsOf: (city: string) => readonly DistrictCode[],
  ghostSize: number,
): number {
  const sign = type.better === 'lower' ? -1 : 1;
  if (type.outcome === 'ghostPersons') return sign * ghostPersons(player, area, ghostSize);
  if (type.outcome === 'mrtEntries') {
    const sum = (s: SimState) => districtsOf(area).reduce((a, d) => a + Number(s.values['mrtEntries']?.[d] ?? 0), 0);
    const r = sum(real);
    return r > 0 ? sign * ((sum(player) - r) / r) * 100 : 0;
  }
  const p = Number(player.values[type.outcome]?.[area]);
  const r = Number(real.values[type.outcome]?.[area]);
  return Number.isFinite(p) && Number.isFinite(r) ? sign * (p - r) : 0;
}

/** A target: `share` of the best response, rounded down to the step (with a tolerance for binary fractions). */
export function targetOf(best: number, share: number, step: number): number {
  const n = Math.floor((best * share) / step + 1e-9);
  return n <= 0 ? 0 : Number((n * step).toFixed(6));
}

function withProbe(track: PolicyTimeline, p: Probe, city: CityName, from: number, delta: number): PolicyTimeline {
  return track.map((s): PolicySetting => {
    if (quarterIndex(s.quarter) < from) return s;
    const tool = s.tools[p.tool] as ToolSetting | undefined;
    const v = tool?.[p.field]?.[city];
    if (tool === undefined || typeof v !== 'number') return s;
    return { ...s, tools: { ...s.tools, [p.tool]: { ...tool, [p.field]: { ...tool[p.field], [city]: v + delta } } } };
  });
}

/** The Probe size of a tool field in a city from a start quarter: about `share` of the year's Annual_Budget. */
export function probeSize(inputs: BacktestInputs, p: Probe, city: CityName, start: QuarterKey, share: number, annual: number): number {
  const rule = RULE_REGISTRY.tools.find((t) => t.id === p.tool);
  const setting = inputs.track.find((s) => s.quarter === start);
  const real = setting?.tools[p.tool];
  const v = real?.[p.field]?.[city];
  if (rule === undefined || real === undefined || typeof v !== 'number') return 0;
  const ctx = { params: inputs.params, baseline: inputs.baseline, realTrack: inputs.track, commute: inputs.commute };
  const one = { ...real, [p.field]: { ...real[p.field], [city]: v + p.direction } };
  const unit = rule.charge(one, real, start, ctx).difference;
  if (!(unit > 0)) return 0;
  const integer = rule.fields.find((f) => f.id === p.field)?.integer === true;
  const raw = (share * annual) / (4 * unit);
  const n = integer || p.tool === 'commuterPass' ? Math.max(1, Math.round(raw)) : raw;
  return p.direction * n;
}

export function buildMissionTable(inputs: BacktestInputs, config: MissionConfig, log: (s: string) => void = () => {}): MissionTable {
  const opt = { registry: RULE_REGISTRY, budgetMode: 'record' as const };
  const base = run(inputs.track, [], inputs.params, inputs.baseline, inputs.track, inputs.commute, quarterAt(QUARTER_COUNT - 1), opt);
  if (!base.ok) throw new Error(`base run failed: ${base.error.code}`);
  const plan = planBudget(inputs.track, inputs.params, RULE_REGISTRY.tools);
  const size = inputs.params['ghost.size'];
  const ghostSize = size !== undefined && size.kind === 'scalar' ? size.value : 1000;
  const districtsOf = (city: string) => inputs.baseline.districts.filter((d) => d.city === city).map((d) => d.code);
  const maxDeadline = Math.max(...config.types.map((t) => t.deadlineQuarters));

  // responses[type][area][qi] = per probe key the response
  const responses: Record<string, Record<string, Record<number, Record<string, number>>>> = {};
  const probes: ProbeSize[] = [];
  let runs = 0;
  for (const p of config.probes) {
    for (const city of CITIES) {
      for (let qi = 0; qi < QUARTER_COUNT; qi += 1) {
        const start = quarterAt(qi);
        const year = Math.floor(qi / 4);
        let delta = probeSize(inputs, p, city, start, config.budgetShare, plan.annualBudget[year] ?? 0);
        if (delta === 0) continue;
        const target = quarterAt(Math.min(QUARTER_COUNT - 1, qi + maxDeadline - 1));
        let result = null;
        for (let attempt = 0; attempt < 4; attempt += 1) {
          runs += 1;
          const r = run(withProbe(inputs.track, p, city, qi, delta), [], inputs.params, inputs.baseline, inputs.track, inputs.commute, target, opt);
          if (r.ok) {
            result = r;
            break;
          }
          if (r.error.code !== 'limit-exceeded') throw new Error(`${p.tool}.${p.field} ${city} ${start}: ${r.error.code}`);
          const half = delta / 2;
          delta = p.tool === 'commuterPass' || Number.isInteger(delta) ? Math.trunc(half) : half;
          if (delta === 0) break;
        }
        if (result === null || !result.ok) continue;
        probes.push({ tool: p.tool, field: p.field, city, start, delta });
        const key = `${p.tool}.${p.field}`;
        for (const type of config.types) {
          const dq = qi + type.deadlineQuarters - 1;
          if (dq >= QUARTER_COUNT) continue;
          const player = result.states[dq];
          const real = base.states[dq];
          if (player === undefined || real === undefined) continue;
          const areas = type.area === 'city' ? CITIES : districtsOf(city);
          for (const area of areas) {
            if (type.area === 'city' && area !== city) continue;
            const v = response(type, area, player, real, districtsOf, ghostSize);
            ((((responses[type.id] ??= {})[area] ??= {})[qi] ??= {})[key] = v);
          }
        }
      }
      log(`${p.tool}.${p.field} ${city}: ${runs} runs`);
    }
  }

  const entries: Record<string, Record<string, Record<string, TableEntry>>> = {};
  for (const type of config.types) {
    const byArea = responses[type.id] ?? {};
    for (const [area, byQ] of Object.entries(byArea)) {
      for (const [qi, byProbe] of Object.entries(byQ)) {
        const sorted = Object.entries(byProbe).sort((a, b) => b[1] - a[1]);
        const [probe, measured] = sorted[0] ?? ['', 0];
        // The stored best is rounded; the targets come from the stored value so that the table is self-consistent.
        const best = Number(measured.toFixed(6));
        const easy = targetOf(best, config.targetShares.easy, type.step);
        const hard = targetOf(best, config.targetShares.hard, type.step);
        if (easy <= 0) continue;
        const tools = [...new Set(sorted.filter(([, v]) => v > 0 && v >= config.toolShare * best).map(([k]) => k.split('.')[0]!))];
        (((entries[type.id] ??= {})[area] ??= {})[qi] = { best, easy, hard, probe, tools });
      }
    }
  }
  return { schemaVersion: 1, entries, probes, runs };
}
