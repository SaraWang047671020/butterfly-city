// The Mystery_Line and the Truth_Choice (city-memory Requirements 5 and 6, design "Game layer"). Pure.
// The line opens on the district whose Anomaly reached "absence" or later, highest stage first, then the longest current
// Hidden_Cost, ties by District_Code; once found the subject is fixed. Its 6 steps unlock in order. At the end the player
// chooses one of five options, named by what they do; "compensate" and "replan" list the Policy_Tools that reach the
// district (no value preset), "make public" shows the district in full in the Core_Report, the last two raise
// Defensiveness (anomalies.ts). No choice changes an Engine input or result.
import { MEMORY_STAGES } from '../../data/memory-loader.ts';
import type { SimState } from '../../types/simulation.ts';
import type { DistrictAnomaly, TruthOption } from './anomalies.ts';

export const MYSTERY_STEPS = ['report', 'records', 'values', 'memo', 'letters', 'people'] as const;
export type MysteryStep = (typeof MYSTERY_STEPS)[number];
export const TRUTH_OPTIONS: readonly TruthOption[] = ['public', 'compensate', 'replan', 'internal', 'core'];

/** Support for the people of a district, and the plans that shape it (design "Game layer", choice). */
export const COMPENSATE_TOOLS = ['rentSubsidy', 'sublease', 'childcare', 'elderCare'] as const;
export const REPLAN_TOOLS = ['socialHousing', 'urbanRenewal', 'holdingTax', 'commuterPass'] as const;

const ABSENCE = MEMORY_STAGES.indexOf('absence');

/** The subject of the Mystery_Line: the fixed one, else the strongest Anomaly at absence or later, else null. */
export function mysterySubject(anomalies: readonly DistrictAnomaly[], fixed: string | null): string | null {
  if (fixed !== null) return fixed;
  const open = anomalies.filter((a) => MEMORY_STAGES.indexOf(a.stage) >= ABSENCE);
  if (open.length === 0) return null;
  const rank = (a: DistrictAnomaly) => MEMORY_STAGES.indexOf(a.stage);
  return [...open].sort((a, b) => rank(b) - rank(a) || b.streak - a.streak || (a.district < b.district ? -1 : 1))[0]!.district;
}

/** The next step to find, or null when all 6 are found. */
export const nextMysteryStep = (found: number): MysteryStep | null => MYSTERY_STEPS[found] ?? null;

const INDICATORS = ['rentBurden', 'livingCostBurden', 'meanCommuteTime'] as const;

/** The tools with a Cause in the district's rent burden, cost-of-living burden or commute time (player's version). */
export function toolsReaching(state: SimState | undefined, district: string): string[] {
  const out = new Set<string>();
  for (const ind of INDICATORS) {
    for (const c of state?.causes[ind]?.[district]?.causes ?? []) if (c.kind === 'tool' && Math.abs(c.contribution) > 1e-9) out.add(c.id);
  }
  return [...out].sort();
}

/** The tools a Truth_Choice opens: for compensate and replan, its list limited to the tools reaching the district. */
export function toolsFor(option: TruthOption, reaching: readonly string[]): string[] {
  const list: readonly string[] = option === 'compensate' ? COMPENSATE_TOOLS : option === 'replan' ? REPLAN_TOOLS : [];
  return list.filter((t) => reaching.includes(t));
}
