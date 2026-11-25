// Childcare tool rule (more-policies Requirement 4). City level, flow effect.
// Fields: `allowance` (TWD per child under 2 per month) and `places` (public childcare places, integer).
// The Policy_Difference carries `<city>:allowance` and `<city>:places`.
//
// A household with a child under 2 saves `allowanceShare × Δallowance` a month, and, spread over all of them,
// `Δplaces ÷ children × (privateFee − publicFee)` for the children who get a public place. The saving lowers the
// cost-of-living burden of the district by (child households ÷ households) × saving ÷ monthly income × 100.
// Cost: the allowance paid (allowance × children × allowanceShare) and the places (places × placeCost), per month.
// The tool changes costs only (Requirement 4.3): no effect on employment or births is computed.

import type { CityName, DistrictCode, QuarterKey } from '../../types/data-files.ts';
import type { AreaKey, CauseLinks, EngineError, ParameterSpec, RuleContext, ToolEffects, ToolField, ToolRule, ToolSetting } from '../../types/simulation.ts';
import { CITY_ORDER, MAX_LAG } from '../constants.ts';
import { policyValueInvalid, trackMissing } from '../errors.ts';
import { roundHalfUp } from '../numeric.ts';
import { expandId, scalar } from '../params.ts';
import { CARE_NEED_SHARE_ID, careFacts, fieldOf, plain, quarterIdx, sum } from '../care.ts';

const TOOL_ID = 'childcare';
const ALLOWANCE = 'allowance';
const PLACES = 'places';
export const CHILDCARE_LAG_ID = 'childcare.lag';
export const CHILDCARE_SHARE_ID = 'childcare.allowanceShare';
export const CHILDCARE_PRIVATE_ID = 'childcare.privateFee';
export const CHILDCARE_PUBLIC_ID = 'childcare.publicFee';
export const CHILDCARE_PLACE_COST_ID = 'childcare.placeCost';
export const LIVING_COST = 'livingCostBurden';

const FIELDS: readonly ToolField[] = [
  { id: ALLOWANCE, area: 'city', limitScope: 'quarter' },
  { id: PLACES, area: 'city', integer: true, limitScope: 'quarter' },
];

/** Children under 2 of a city in the quarter; 0 without Baseline data (a charge without a Baseline). */
export function cityChildren(ctx: RuleContext, city: CityName, quarter: QuarterKey): number {
  const facts = careFacts(ctx, city, quarterIdx(ctx, quarter));
  if (facts === null) return 0;
  const n = sum(facts.map((f) => f.childHouseholds));
  return Number.isFinite(n) ? n : 0;
}

/** The monthly saving of a household with a child under 2 for a change of allowance and places in a city. */
export function childcareSaving(ctx: RuleContext, city: CityName, quarter: QuarterKey, dAllowance: number, dPlaces: number): number {
  if (dAllowance === 0 && dPlaces === 0) return 0;
  const children = cityChildren(ctx, city, quarter);
  const gap = scalar(ctx.params, CHILDCARE_PRIVATE_ID) - scalar(ctx.params, CHILDCARE_PUBLIC_ID);
  const fromPlaces = children > 0 ? (dPlaces / children) * gap : 0;
  return plain(scalar(ctx.params, CHILDCARE_SHARE_ID) * dAllowance + fromPlaces);
}

function links(ctx: RuleContext): CauseLinks {
  const ids = new Set<string>([CHILDCARE_LAG_ID, CHILDCARE_SHARE_ID, CHILDCARE_PRIVATE_ID, CHILDCARE_PUBLIC_ID, CARE_NEED_SHARE_ID]);
  for (const city of CITY_ORDER) ids.add(expandId('housing.householdSize.<city>', { city }));
  const sources = new Set<string>([...(ctx.baseline.indicatorSources['childrenUnder2'] ?? []), ...(ctx.baseline.indicatorSources['householdIncome'] ?? [])]);
  return { parameterIds: [...ids].sort(), sourceIds: [...sources].sort() };
}

function specs(): readonly ParameterSpec[] {
  const list: ParameterSpec[] = [
    { id: CHILDCARE_LAG_ID, role: 'lag', check: { kind: 'integer', min: 0, max: MAX_LAG } },
    { id: CHILDCARE_PLACE_COST_ID, role: 'cost', check: { kind: 'positive' } },
    { id: CHILDCARE_SHARE_ID, role: 'derivation', check: { kind: 'share' } },
    { id: CHILDCARE_PRIVATE_ID, role: 'derivation', check: { kind: 'positive' } },
    { id: CHILDCARE_PUBLIC_ID, role: 'derivation', check: { kind: 'non-negative' } },
    { id: CARE_NEED_SHARE_ID, role: 'derivation', check: { kind: 'share' } },
  ];
  for (const city of CITY_ORDER) {
    list.push({ id: expandId('housing.householdSize.<city>', { city }), role: 'derivation', check: { kind: 'positive' } });
    list.push({ id: expandId('housing.renterRate.<city>', { city }), role: 'derivation', check: { kind: 'share' } });
  }
  return list;
}

function checkSetting(player: ToolSetting, _real: ToolSetting, quarter: QuarterKey): EngineError | null {
  for (const city of CITY_ORDER) {
    for (const field of [ALLOWANCE, PLACES]) {
      const v = player[field]?.[city];
      if (typeof v !== 'number') return trackMissing('player timeline', `${TOOL_ID}.${field}.${city}`, quarter);
      if (!Number.isFinite(v) || v < 0) return policyValueInvalid(TOOL_ID, field, city, quarter, v, 'expected a finite number of at least 0');
    }
  }
  return null;
}

function difference(player: ToolSetting, real: ToolSetting): Readonly<Record<AreaKey, number>> {
  const out: Record<AreaKey, number> = {};
  for (const city of CITY_ORDER) {
    out[`${city}:${ALLOWANCE}`] = plain(fieldOf(player, ALLOWANCE, city) - fieldOf(real, ALLOWANCE, city));
    out[`${city}:${PLACES}`] = plain(fieldOf(player, PLACES, city) - fieldOf(real, PLACES, city));
  }
  return out;
}

function monthly(setting: ToolSetting, city: CityName, children: number, ctx: RuleContext): number {
  return fieldOf(setting, ALLOWANCE, city) * children * scalar(ctx.params, CHILDCARE_SHARE_ID) + fieldOf(setting, PLACES, city) * scalar(ctx.params, CHILDCARE_PLACE_COST_ID);
}

function charge(player: ToolSetting, real: ToolSetting, quarter: QuarterKey, ctx: RuleContext): { readonly real: number; readonly difference: number } {
  let r = 0;
  let d = 0;
  for (const city of CITY_ORDER) {
    const children = cityChildren(ctx, city, quarter);
    const realMonth = monthly(real, city, children, ctx);
    r += realMonth * 3;
    d += (monthly(player, city, children, ctx) - realMonth) * 3;
  }
  return { real: roundHalfUp(r), difference: plain(roundHalfUp(d)) };
}

function effects(active: Readonly<Record<AreaKey, number>>, t: QuarterKey, ctx: RuleContext): ToolEffects {
  const burden: Record<DistrictCode, number> = {};
  const idx = quarterIdx(ctx, t);
  for (const city of CITY_ORDER) {
    const dA = active[`${city}:${ALLOWANCE}`] ?? 0;
    const dP = active[`${city}:${PLACES}`] ?? 0;
    const facts = careFacts(ctx, city, idx);
    for (const d of ctx.baseline.districts) {
      if (d.city !== city) continue;
      if (dA === 0 && dP === 0) {
        burden[d.code] = 0;
        continue;
      }
      const f = facts?.find((x) => x.code === d.code);
      if (f === undefined || !(f.monthlyIncome > 0)) {
        burden[d.code] = Number.NaN;
        continue;
      }
      // A district without households has no households to help.
      if (!(f.households > 0)) {
        burden[d.code] = 0;
        continue;
      }
      const saving = childcareSaving(ctx, city, t, dA, dP);
      burden[d.code] = plain(-(f.childHouseholds / f.households) * (saving / f.monthlyIncome) * 100);
    }
  }
  return { deltas: { [LIVING_COST]: burden }, links: { [LIVING_COST]: links(ctx) } };
}

export const childcareRule: ToolRule = {
  id: TOOL_ID,
  level: 'city',
  effect: 'flow',
  fields: FIELDS,
  trackOnlyFields: [],
  lagParameterId: CHILDCARE_LAG_ID,
  modifiable: [LIVING_COST],
  parameters: specs,
  checkSetting: (player, real, quarter) => checkSetting(player, real, quarter),
  difference: (player, real) => difference(player, real),
  charge: (player, real, quarter, ctx) => charge(player, real, quarter, ctx),
  effects,
};
