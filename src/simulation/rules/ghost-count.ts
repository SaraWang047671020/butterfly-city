// Ghost count indicator rule (Requirement 10). Stage post-migration.
// Collects the ghostGroups of every registry tool from the quarter's effects and passes them to
// ghosts.ts, which builds the Baseline and the seven group Causes. The running Scenario's parameter
// table gives the Derived_Baseline count (Requirement 19.8).

import type { DistrictCode } from '../../types/data-files.ts';
import type {
  CauseDraft,
  GhostGroupContribution,
  IndicatorRule,
  ParameterSpec,
  QuarterWork,
} from '../../types/simulation.ts';
import { derivedMeanCommuteTime } from '../derived.ts';
import { ghostDraft } from '../ghosts.ts';
import { INCOME_SPREAD_ID, LIVING_LINE_ID, livingGhosts } from '../living-ghosts.ts';

const INDICATOR_ID = 'ghostCount';

function specs(): readonly ParameterSpec[] {
  return [
    { id: 'ghost.size', role: 'ghost-size', check: { kind: 'positive' } },
    { id: 'ghost.shareRent', role: 'derivation', check: { kind: 'share' } },
    { id: 'ghost.shareCommuteWithin', role: 'derivation', check: { kind: 'share' } },
    { id: 'ghost.shareBoth', role: 'derivation', check: { kind: 'share' } },
    { id: 'ghost.sensitivityRent', role: 'effect', check: { kind: 'share' } },
    { id: 'ghost.sensitivityCommute', role: 'effect', check: { kind: 'non-negative' } },
    { id: 'ghost.commuteThreshold', role: 'reference', check: { kind: 'positive' } },
    // Cited definition; more-policies: also the rent line that group L excludes (living-ghosts.ts).
    { id: 'ghost.rentThreshold', role: 'reference', check: { kind: 'positive' } },
    // more-policies: the cost-of-living line and the income spread of group L (also used in its formula).
    { id: LIVING_LINE_ID, role: 'reference', check: { kind: 'positive' } },
    { id: INCOME_SPREAD_ID, role: 'derivation', check: { kind: 'positive' } },
  ];
}

function baselineValue(work: QuarterWork, indicator: string, d: DistrictCode): number {
  const v = work.ctx.baseline.indicators[indicator]?.[d]?.[work.quarterIndex];
  return typeof v === 'number' ? v : Number.NaN;
}

/** Ghost inputs of one district; shared by `draft` and `ghostCountValue`. */
function build(d: DistrictCode, work: QuarterWork): { readonly count: number; readonly draft: CauseDraft } {
  const { params, baseline, commute } = work.ctx;

  const groups: GhostGroupContribution[] = [];
  for (const tool of Object.keys(work.effects)) {
    const list = work.effects[tool]?.ghostGroups?.[d];
    if (list !== undefined) groups.push(...list);
  }

  const baselineP = baselineValue(work, 'population', d);
  const t0 = derivedMeanCommuteTime(params, commute, d, baseline.quarters[work.quarterIndex] ?? work.quarter);
  const baselineT = t0.ok ? t0.value : Number.NaN;

  const population = work.values.population?.[d] ?? baselineP;
  const commuteTime = work.values.meanCommuteTime?.[d] ?? baselineT;
  const displaced = work.migration?.displaced[d] ?? 0;
  const living = livingGhosts(d, work);

  return ghostDraft(params, {
    population,
    commuteTime,
    displaced,
    groups,
    living: living.sim,
    baselineLiving: living.base,
    baselinePopulation: baselineP,
    baselineCommuteTime: baselineT,
  });
}

function draft(d: DistrictCode, work: QuarterWork): CauseDraft {
  return build(d, work).draft;
}

/**
 * The reported Ghost count of one district, `floor((R + C - O + D) / G)`. The engine passes it to
 * `finish` as `valueOverride`, so the floor, the clamp of R and the zero-population rule land in
 * the Bound_Adjustment.
 */
export function ghostCountValue(d: DistrictCode, work: QuarterWork): number {
  return build(d, work).count;
}

export const ghostCountRule: IndicatorRule = {
  id: INDICATOR_ID,
  unit: 'ghosts',
  valueKind: 'count',
  stage: 'post-migration',
  parameters: specs,
  draft,
  valueOverride: ghostCountValue,
};
