// Anomaly stages and CITY CORE's Defensiveness (city-memory Requirements 3.2, 3.4, 4.4; design "Game layer"). Pure.
// A district reaches the first stage (normal) after `firstStage` quarters of an unbroken Hidden_Cost and each next stage
// `nextStage` quarters later. The stage never goes back; WHEN the Hidden_Cost ends it stops advancing, and a new run
// advances it only once it is longer than before. Defensiveness (0 to 3) grows with Anomalies left uninvestigated for
// `ignoredAfter` quarters and with two of the Truth_Choices; it changes only CITY CORE's wording.
import { MEMORY_STAGES, type MemoryConfig, type MemoryStage } from '../../data/memory-loader.ts';
import { quarterIndex } from '../../simulation/quarter.ts';
import type { QuarterKey } from '../../types/data-files.ts';
import { streaks, type HiddenQuarter } from './hidden.ts';

export type StageRules = Pick<MemoryConfig, 'firstStage' | 'nextStage'>;

/** The stage of an unbroken Hidden_Cost of `streak` quarters; null below the first. */
export function stageOf(streak: number, rules: StageRules): MemoryStage | null {
  if (streak < rules.firstStage) return null;
  return MEMORY_STAGES[Math.min(MEMORY_STAGES.length - 1, Math.floor((streak - rules.firstStage) / rules.nextStage))]!;
}

export interface DistrictAnomaly {
  readonly district: string;
  /** The stage after the last computed quarter (never lower than before). */
  readonly stage: MemoryStage;
  /** The quarter each stage was first reached, in stage order. */
  readonly reached: Readonly<Partial<Record<MemoryStage, QuarterKey>>>;
  /** Whether the Hidden_Cost still holds in the last computed quarter. */
  readonly active: boolean;
  /** The length of the current Hidden_Cost (0 when it ended). */
  readonly streak: number;
}

/** The Anomalies of every district that reached a stage, sorted by District_Code. */
export function anomaliesOf(costs: readonly HiddenQuarter[], districts: readonly string[], rules: StageRules): DistrictAnomaly[] {
  const out: DistrictAnomaly[] = [];
  for (const code of [...districts].sort()) {
    const s = streaks(costs, code);
    let best = -1;
    const reached: Partial<Record<MemoryStage, QuarterKey>> = {};
    s.forEach((n, i) => {
      const st = stageOf(n, rules);
      if (st === null) return;
      const k = MEMORY_STAGES.indexOf(st);
      for (let j = best + 1; j <= k; j++) reached[MEMORY_STAGES[j]!] = costs[i]!.quarter;
      best = Math.max(best, k);
    });
    if (best < 0) continue;
    const now = s.length === 0 ? 0 : s[s.length - 1]!;
    out.push({ district: code, stage: MEMORY_STAGES[best]!, reached, active: now > 0, streak: now });
  }
  return out;
}

export type TruthOption = 'public' | 'compensate' | 'replan' | 'internal' | 'core';

/** What raises Defensiveness: each Anomaly not opened within `ignoredAfter` quarters of its first stage, and two choices. */
export function defensiveness(
  anomalies: readonly DistrictAnomaly[],
  opened: Readonly<Record<string, QuarterKey>>,
  last: QuarterKey | null,
  ignoredAfter: number,
  choices: readonly TruthOption[],
): 0 | 1 | 2 | 3 {
  let n = 0;
  if (last !== null) {
    for (const a of anomalies) {
      const first = a.reached.normal;
      if (first === undefined) continue;
      const deadline = quarterIndex(first) + ignoredAfter;
      const seen = opened[a.district];
      const seenInTime = seen !== undefined && quarterIndex(seen) <= deadline;
      if (!seenInTime && quarterIndex(last) >= deadline) n += 1;
    }
  }
  for (const c of choices) n += c === 'internal' ? 1 : c === 'core' ? 2 : 0;
  return Math.min(3, n) as 0 | 1 | 2 | 3;
}
