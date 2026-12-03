// Hidden_Costs (city-memory Requirement 3, design "Game layer"; rule revised by the user on 2026-12-03). Pure.
// In a district and a computed quarter, the group behind the averages is the people more than in real history above a
// rent, commute or cost-of-living line, or moved out of the district (cumulative). The player run and the real run
// share the Baseline, the events and the parameters, so every difference between them comes from the player's
// policies. A district has a Hidden_Cost WHEN its group reaches `persons` while the city averages of its city (rent
// burden, cost-of-living burden, commute time, weighted by population) are no worse than real history by a shown step,
// so the report shows no change.
import { AVERAGE_IDS, type AverageId, type MemoryConfig } from '../../data/memory-loader.ts';
import type { QuarterKey } from '../../types/data-files.ts';
import type { SimState } from '../../types/simulation.ts';
import { ghostPersons } from '../night/outcomes.ts';

export interface DistrictGroup {
  /** Persons more than real history above a line (the ghost difference, which counts displaced residents too). */
  readonly aboveLine: number;
  /** Residents moved out of the district more than in real history, cumulative since 2015Q1. */
  readonly movedOut: number;
  /** The group: the larger of the two (the ghost count already includes displaced residents). */
  readonly persons: number;
  readonly hidden: boolean;
}

export interface HiddenQuarter {
  readonly quarter: QuarterKey;
  /** City averages, player minus real history, by city and average (positive is worse). */
  readonly averages: Readonly<Record<string, Readonly<Record<AverageId, number>>>>;
  /** Whether the averages of a city show no change at the reports' step. */
  readonly unchanged: Readonly<Record<string, boolean>>;
  readonly districts: Readonly<Record<string, DistrictGroup>>;
}

export type MemoryDistrict = { readonly code: string; readonly city: string };

/** The Engine indicator of each reported average (the commute average is `meanCommuteTime` in the Engine). */
export const ENGINE_ID: Readonly<Record<AverageId, string>> = { rentBurden: 'rentBurden', livingCostBurden: 'livingCostBurden', commuteTime: 'meanCommuteTime' };

/** Population-weighted average of an indicator over a city's districts; null when no population is known. */
export function cityAverage(s: SimState, codes: readonly string[], id: string): number | null {
  let sum = 0;
  let weight = 0;
  for (const c of codes) {
    const v = s.values[id]?.[c];
    const w = s.values['population']?.[c];
    if (typeof v !== 'number' || typeof w !== 'number' || !Number.isFinite(v) || !(w > 0)) continue;
    sum += v * w;
    weight += w;
  }
  return weight > 0 ? sum / weight : null;
}

const CACHE = new WeakMap<readonly SimState[], { readonly key: string; readonly result: readonly HiddenQuarter[] }>();

/**
 * The Hidden_Costs of every computed quarter (the player states, oldest first) against the real states of the same
 * quarters. Cached per player run and rules, so screens may call it on every publish (night-ghosts task 10 lesson).
 */
export function hiddenCosts(
  player: readonly SimState[],
  real: readonly SimState[],
  districts: readonly MemoryDistrict[],
  config: Pick<MemoryConfig, 'persons' | 'step'>,
  ghostSize: number,
): readonly HiddenQuarter[] {
  const key = `${real.length}:${config.persons}:${AVERAGE_IDS.map((id) => config.step[id]).join(',')}:${ghostSize}`;
  const hit = CACHE.get(player);
  if (hit !== undefined && hit.key === key) return hit.result;
  const cities = [...new Set(districts.map((d) => d.city))].sort();
  const codesOf = new Map(cities.map((c) => [c, districts.filter((d) => d.city === c).map((d) => d.code)]));
  const moved = new Map<string, number>();
  const out: HiddenQuarter[] = [];
  for (let i = 0; i < player.length; i++) {
    const p = player[i]!;
    const r = real[i];
    if (r === undefined || r.quarter !== p.quarter) break;
    const averages: Record<string, Record<AverageId, number>> = {};
    const unchanged: Record<string, boolean> = {};
    for (const city of cities) {
      const codes = codesOf.get(city)!;
      const row = {} as Record<AverageId, number>;
      let ok = true;
      for (const id of AVERAGE_IDS) {
        const a = cityAverage(p, codes, ENGINE_ID[id]);
        const b = cityAverage(r, codes, ENGINE_ID[id]);
        const d = a === null || b === null ? 0 : a - b;
        row[id] = d;
        if (d >= config.step[id]) ok = false;
      }
      averages[city] = row;
      unchanged[city] = ok;
    }
    const groups: Record<string, DistrictGroup> = {};
    for (const d of districts) {
      const m = (moved.get(d.code) ?? 0) + (p.migration.displaced[d.code] ?? 0) - (r.migration.displaced[d.code] ?? 0);
      moved.set(d.code, m);
      const aboveLine = ghostPersons(p, d.code, ghostSize);
      const persons = Math.max(aboveLine, m);
      groups[d.code] = { aboveLine, movedOut: m, persons, hidden: persons >= config.persons && unchanged[d.city] === true };
    }
    out.push({ quarter: p.quarter, averages, unchanged, districts: groups });
  }
  CACHE.set(player, { key, result: out });
  return out;
}

/** The longest unbroken run of quarters with a Hidden_Cost in a district, up to each quarter (index-aligned). */
export function streaks(costs: readonly HiddenQuarter[], code: string): number[] {
  const out: number[] = [];
  let n = 0;
  for (const q of costs) {
    n = q.districts[code]?.hidden === true ? n + 1 : 0;
    out.push(n);
  }
  return out;
}
