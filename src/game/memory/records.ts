// City_Memory: Policy_Records (city-memory Requirement 2, design "Game layer"). Pure, from the Save's Policy_Differences
// and the computed results; nothing new is stored (2.3). A record is kept for every quarter in which the player's setting
// of a tool, field and area differs from the previous quarter's (for 2015Q1: from real history). The districts a record
// reached are those whose rent burden, cost-of-living burden or commute time has a tool Cause that differs from real
// history in a later computed quarter. What followed is read from the Hidden_Costs: the city averages and the people
// behind them in those districts.
import { AVERAGE_IDS, type AverageId } from '../../data/memory-loader.ts';
import { quarterAt, quarterIndex } from '../../simulation/quarter.ts';
import type { QuarterKey } from '../../types/data-files.ts';
import type { PolicyDiffSeries } from '../../types/save.ts';
import type { SimState } from '../../types/simulation.ts';
import type { HiddenQuarter, MemoryDistrict } from './hidden.ts';

export interface RecordAfter {
  readonly quarter: QuarterKey;
  /** City averages of the record's cities, player minus real history (positive is worse). */
  readonly averages: Readonly<Record<string, Readonly<Record<AverageId, number>>>>;
  /** The people behind them in the districts reached: above a line or moved out, more than real history. */
  readonly persons: number;
}

export interface PolicyRecord {
  readonly quarter: QuarterKey;
  readonly tool: string;
  readonly field: string;
  readonly area: string;
  /** The player's value and real history's, when known. */
  readonly value: number | null;
  readonly real: number | null;
  /** The change from real history (the stored Policy_Difference). */
  readonly change: number;
  /** The change from the previous quarter's setting. */
  readonly step: number;
  /** Districts the tool reached (District_Codes, sorted). */
  readonly reached: readonly string[];
  /** Every computed quarter from the record's quarter on. */
  readonly after: readonly RecordAfter[];
}

const INDICATORS = ['rentBurden', 'livingCostBurden', 'meanCommuteTime'] as const;

function toolEffect(s: SimState | undefined, indicator: string, code: string, tool: string): number {
  let v = 0;
  for (const c of s?.causes[indicator]?.[code]?.causes ?? []) if (c.kind === 'tool' && c.id === tool) v += c.contribution;
  return v;
}

/** Districts where a tool's Causes in the three indicators differ from real history in some computed quarter from `from`. */
export function districtsReached(player: readonly SimState[], real: readonly SimState[], districts: readonly MemoryDistrict[], tool: string, from: number): string[] {
  const out: string[] = [];
  for (const d of districts) {
    let hit = false;
    for (let i = from; i < player.length && !hit; i++) {
      for (const ind of INDICATORS) {
        if (Math.abs(toolEffect(player[i], ind, d.code, tool) - toolEffect(real[i], ind, d.code, tool)) > 1e-9) {
          hit = true;
          break;
        }
      }
    }
    if (hit) out.push(d.code);
  }
  return out.sort();
}

/**
 * The Policy_Records of a game: `diffs` are the stored Policy_Differences, `realValue` reads the real track, `player`
 * and `real` the computed states, `costs` the Hidden_Costs of the same quarters. Sorted by quarter, tool, field, area.
 */
export function policyRecords(
  diffs: readonly PolicyDiffSeries[],
  realValue: (tool: string, field: string, area: string, q: QuarterKey) => number | null,
  player: readonly SimState[],
  real: readonly SimState[],
  costs: readonly HiddenQuarter[],
  districts: readonly MemoryDistrict[],
): PolicyRecord[] {
  const out: PolicyRecord[] = [];
  const last = Math.min(player.length, costs.length);
  for (const s of diffs) {
    for (let qi = 0; qi < s.diffs.length; qi++) {
      const now = s.diffs[qi] ?? 0;
      const before = qi === 0 ? 0 : (s.diffs[qi - 1] ?? 0);
      if (Math.abs(now - before) < 1e-9) continue;
      const q = quarterAt(qi);
      const r = realValue(s.tool, s.field, s.area, q);
      const reached = districtsReached(player, real, districts, s.tool, qi);
      const cities = [...new Set(districts.filter((d) => reached.includes(d.code) || d.code === s.area || d.city === s.area).map((d) => d.city))].sort();
      const after: RecordAfter[] = [];
      for (let i = qi; i < last; i++) {
        const c = costs[i]!;
        after.push({
          quarter: c.quarter,
          averages: Object.fromEntries(cities.map((city) => [city, c.averages[city] ?? (Object.fromEntries(AVERAGE_IDS.map((id) => [id, 0])) as Record<AverageId, number>)])),
          persons: reached.reduce((x, code) => x + (c.districts[code]?.persons ?? 0), 0),
        });
      }
      out.push({ quarter: q, tool: s.tool, field: s.field, area: s.area, value: r === null ? null : r + now, real: r, change: now, step: now - before, reached, after });
    }
  }
  return out.sort((a, b) => quarterIndex(a.quarter) - quarterIndex(b.quarter) || (a.tool < b.tool ? -1 : a.tool > b.tool ? 1 : 0) || (a.field < b.field ? -1 : 1) || (a.area < b.area ? -1 : 1));
}
