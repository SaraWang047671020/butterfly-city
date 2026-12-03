// The Core_Report of CITY CORE (city-memory Requirement 4, design "Game layer"). Pure. Each computed quarter it states
// the city averages of the player's city with real history beside them, and leaves out the districts whose Anomaly
// reached a stage (unless made public), in the wording of the current Defensiveness. It never changes a number: the
// values are those of the game state, and the full numbers of every district it leaves out are listed with it for the
// screen to show one step away (Requirement 4.2).
import { AVERAGE_IDS, type AverageId, type MemoryStage } from '../../data/memory-loader.ts';
import type { QuarterKey } from '../../types/data-files.ts';
import type { SimState } from '../../types/simulation.ts';
import type { DistrictAnomaly } from './anomalies.ts';
import { cityAverage, ENGINE_ID, type HiddenQuarter, type MemoryDistrict } from './hidden.ts';

export interface CoreAverage {
  readonly player: number | null;
  readonly real: number | null;
}

export interface LeftOut {
  readonly district: string;
  readonly stage: MemoryStage;
  /** The full numbers: people above a line and moved out, more than real history. */
  readonly aboveLine: number;
  readonly movedOut: number;
  readonly persons: number;
}

export interface CoreReport {
  readonly quarter: QuarterKey;
  /** City → average → player and real history. */
  readonly averages: Readonly<Record<string, Readonly<Record<AverageId, CoreAverage>>>>;
  readonly leftOut: readonly LeftOut[];
  /** Districts the player made public: shown in full, never left out. */
  readonly shownInFull: readonly string[];
  readonly defensiveness: 0 | 1 | 2 | 3;
}

/** The Core_Report of the last computed quarter; null before any quarter is computed. */
export function coreReport(
  player: readonly SimState[],
  real: readonly SimState[],
  costs: readonly HiddenQuarter[],
  anomalies: readonly DistrictAnomaly[],
  districts: readonly MemoryDistrict[],
  publicDistricts: readonly string[],
  level: 0 | 1 | 2 | 3,
): CoreReport | null {
  const i = Math.min(player.length, real.length, costs.length) - 1;
  if (i < 0) return null;
  const p = player[i]!;
  const r = real[i]!;
  const cities = [...new Set(districts.map((d) => d.city))].sort();
  const averages = Object.fromEntries(
    cities.map((city) => {
      const codes = districts.filter((d) => d.city === city).map((d) => d.code);
      return [city, Object.fromEntries(AVERAGE_IDS.map((id) => [id, { player: cityAverage(p, codes, ENGINE_ID[id]), real: cityAverage(r, codes, ENGINE_ID[id]) }]))];
    }),
  ) as Record<string, Record<AverageId, CoreAverage>>;
  const groups = costs[i]!.districts;
  const leftOut = anomalies
    .filter((a) => !publicDistricts.includes(a.district))
    .map((a) => ({ district: a.district, stage: a.stage, aboveLine: groups[a.district]?.aboveLine ?? 0, movedOut: groups[a.district]?.movedOut ?? 0, persons: groups[a.district]?.persons ?? 0 }));
  return { quarter: p.quarter, averages, leftOut, shownInFull: [...publicDistricts].sort(), defensiveness: level };
}
