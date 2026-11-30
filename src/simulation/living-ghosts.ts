// Cost-of-living group L of the ghost count (more-policies Requirement 7.2). Pure.
//
// Residents of households with a child under 2 or a member who needs care whose monthly rent, childcare, care and
// transport take more than `ghost.livingCostThreshold` percent of income, and who are not already counted in the
// rent group (renters above `ghost.rentThreshold` on rent alone). Household income of the district is log-normal
// with median m (the householdIncome indicator, as the rent ghost parameters) and scale `ghost.incomeSpread`:
//   P(cost ÷ income > t) = Φ((ln(1200 × cost ÷ t) − ln m) ÷ σ)            (m and the 1200 are per year, in percent)
// per type (child, care) and tenure:
//   owners   n × (1 − renterRate) × P((x + transport) > t)
//   renters  n × renterRate × max(0, P((rent + x + transport) > t) − P(rent > rentThreshold))
// times the household size. A household with both a young child and a care need counts once per type (the two
// groups are small; stated). The simulated value uses the quarter's rent burden and the tools' childcare, care
// and transport changes; with zero differences it is the Derived_Baseline value.

import type { CityName, DistrictCode } from '../types/data-files.ts';
import type { QuarterKey } from '../types/data-files.ts';
import type { CauseLinks, QuarterWork, RuleContext } from '../types/simulation.ts';
import { careFacts } from './care.ts';
import { derivedRentBurden } from './derived.ts';
import { normalCdf } from './numeric.ts';
import { expandId, scalar } from './params.ts';
import { LIVING_COST } from './rules/childcare.ts';
import { realCityCosts } from './rules/living-cost.ts';

export const LIVING_LINE_ID = 'ghost.livingCostThreshold';
export const INCOME_SPREAD_ID = 'ghost.incomeSpread';
const MONTHS_PERCENT = 1200;

export interface LivingGhosts {
  /** Persons of group L at the Derived_Baseline. */
  readonly base: number;
  /** Persons of group L in the simulated quarter. */
  readonly sim: number;
}

export const LIVING_GHOST_LINKS: CauseLinks = {
  parameterIds: [LIVING_LINE_ID, INCOME_SPREAD_ID, 'ghost.rentThreshold', 'care.needShare', 'ghost.size'].sort(),
  sourceIds: [],
};

interface Costs {
  readonly rent: number;
  readonly child: number;
  readonly care: number;
  readonly transport: number;
}

function persons(
  p: QuarterWork['ctx']['params'],
  city: CityName,
  annualIncome: number,
  childHH: number,
  careHH: number,
  householdSize: number,
  c: Costs,
): number {
  const sigma = scalar(p, INCOME_SPREAD_ID);
  const t = scalar(p, LIVING_LINE_ID);
  const tR = scalar(p, 'ghost.rentThreshold');
  const r = scalar(p, expandId('housing.renterRate.<city>', { city }));
  const tail = (cost: number, threshold: number): number =>
    cost > 0 ? normalCdf((Math.log((MONTHS_PERCENT * cost) / threshold) - Math.log(annualIncome)) / sigma) : 0;
  const rentTail = tail(c.rent, tR);
  const share = (x: number): number =>
    (1 - r) * tail(x + c.transport, t) + r * Math.max(0, tail(c.rent + x + c.transport, t) - rentTail);
  return (childHH * share(c.child) + careHH * share(c.care)) * householdSize;
}

interface BaseInputs {
  readonly city: CityName;
  readonly f: NonNullable<ReturnType<typeof careFacts>>[number];
  readonly base: Costs;
}

/** District facts and the real costs of a quarter; null when an input is missing, 'empty' without households. */
function baseInputs(ctx: RuleContext, d: DistrictCode, quarter: QuarterKey, idx: number): BaseInputs | null | 'empty' {
  const city = ctx.baseline.districts.find((x) => x.code === d)?.city;
  if (city === undefined) return null;
  const f = careFacts(ctx, city, idx)?.find((x) => x.code === d);
  const costs = realCityCosts(ctx, city, quarter, idx);
  const rb = derivedRentBurden(ctx.baseline, ctx.params, d, idx);
  if (f === undefined || costs === null || !rb.ok) return null;
  if (!(f.households > 0) || !(f.monthlyIncome > 0)) return 'empty';
  return { city, f, base: { rent: (rb.value / 100) * f.monthlyIncome, child: costs.childcare, care: costs.care, transport: costs.transport } };
}

/** Persons of group L at the Derived_Baseline of a district and quarter; NaN when an input is missing. */
export function derivedLivingGhosts(ctx: RuleContext, d: DistrictCode, quarter: QuarterKey): number {
  const b = baseInputs(ctx, d, quarter, ctx.baseline.quarters.indexOf(quarter));
  if (b === null) return Number.NaN;
  if (b === 'empty') return 0;
  return persons(ctx.params, b.city, b.f.monthlyIncome * 12, b.f.childHouseholds, b.f.careHouseholds, b.f.householdSize, b.base);
}

/** Group L of one district at the Derived_Baseline and in the simulated quarter; NaN when an input is missing. */
export function livingGhosts(d: DistrictCode, work: QuarterWork): LivingGhosts {
  const { ctx } = work;
  const b = baseInputs(ctx, d, work.quarter, work.quarterIndex);
  if (b === null) return { base: Number.NaN, sim: Number.NaN };
  if (b === 'empty') return { base: 0, sim: 0 };
  const { city, f, base } = b;
  const income = f.monthlyIncome;

  // Tool changes: the childcare and care savings per household of their type, the transport saving, the rent.
  const own = (tool: string): number => work.effects[tool]?.deltas[LIVING_COST]?.[d] ?? 0;
  const perType = (delta: number, n: number): number => (delta === 0 || !(n > 0) ? 0 : (delta * f.households * income) / (100 * n));
  let transportSaving = 0;
  for (const e of Object.values(work.effects)) transportSaving += e.commuteCostDelta?.[d] ?? 0;
  const rentNow = work.values['rentBurden']?.[d];
  const sim: Costs = {
    rent: typeof rentNow === 'number' && Number.isFinite(rentNow) ? (rentNow / 100) * income : base.rent,
    child: Math.max(0, base.child + perType(own('childcare'), f.childHouseholds)),
    care: Math.max(0, base.care + perType(own('elderCare'), f.careHouseholds)),
    transport: Math.max(0, base.transport - transportSaving),
  };
  const annual = income * 12;
  return {
    base: persons(ctx.params, city, annual, f.childHouseholds, f.careHouseholds, f.householdSize, base),
    sim: persons(ctx.params, city, annual, f.childHouseholds, f.careHouseholds, f.householdSize, sim),
  };
}
