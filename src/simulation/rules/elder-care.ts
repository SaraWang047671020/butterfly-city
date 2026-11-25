// Long-term care tool rule (more-policies Requirement 5). City level, flow effect.
// Fields: `places` (home and day care users, integer) and `copayTopUp` (percentage points of the care value the city
// pays above the central rule). The Policy_Difference carries `<city>:places` and `<city>:topUp`.
//
// Of the households with a care need (residents 65+ × the need share), a share `coverage = places ÷ need households`
// gets a service and pays `(copayShare − topUp ÷ 100) × value`; the others pay the private cost. The change of the
// mean care cost of a household with a care need lowers the cost-of-living burden of the district by
// (care households ÷ households) × change ÷ monthly income × 100.
// Cost: places × value × (1 − copayShare + topUp ÷ 100), per month.

import type { CityName, DistrictCode, QuarterKey } from '../../types/data-files.ts';
import type { AreaKey, CauseLinks, EngineError, ParameterSpec, RuleContext, ToolEffects, ToolField, ToolRule, ToolSetting } from '../../types/simulation.ts';
import { CITY_ORDER, MAX_LAG } from '../constants.ts';
import { policyValueInvalid, trackMissing } from '../errors.ts';
import { roundHalfUp } from '../numeric.ts';
import { expandId, scalar } from '../params.ts';
import { CARE_NEED_SHARE_ID, careFacts, fieldOf, plain, quarterIdx, realSettingOf, sum } from '../care.ts';
import { LIVING_COST } from './childcare.ts';

const TOOL_ID = 'elderCare';
const PLACES = 'places';
const TOP_UP = 'copayTopUp';
export const CARE_LAG_ID = 'care.lag';
export const CARE_VALUE_ID = 'care.valuePerUserMonth';
export const CARE_COPAY_ID = 'care.copayShare';
export const CARE_PRIVATE_ID = 'care.privateCost';

const FIELDS: readonly ToolField[] = [
  { id: PLACES, area: 'city', integer: true, limitScope: 'quarter' },
  { id: TOP_UP, area: 'city', limitScope: 'quarter' },
];

/** Households with a care need in a city in the quarter; 0 without Baseline data. */
export function cityCareHouseholds(ctx: RuleContext, city: CityName, quarter: QuarterKey): number {
  const facts = careFacts(ctx, city, quarterIdx(ctx, quarter));
  if (facts === null) return 0;
  const n = sum(facts.map((f) => f.careHouseholds));
  return Number.isFinite(n) ? n : 0;
}

/**
 * The change of the mean monthly care cost of a household with a care need, for a change of places and top-up in a
 * city (negative WHEN care gets cheaper). Exactly 0 when both changes are 0.
 */
export function careCostChange(ctx: RuleContext, city: CityName, quarter: QuarterKey, dPlaces: number, dTopUp: number): number {
  if (dPlaces === 0 && dTopUp === 0) return 0;
  const need = cityCareHouseholds(ctx, city, quarter);
  if (!(need > 0)) return 0;
  const real = realSettingOf(ctx, TOOL_ID, quarter);
  const places = fieldOf(real, PLACES, city);
  const topUp = fieldOf(real, TOP_UP, city);
  const value = scalar(ctx.params, CARE_VALUE_ID);
  const copay = scalar(ctx.params, CARE_COPAY_ID);
  const cover = Math.min(1, (Number.isFinite(places) ? places : 0) / need);
  const dCover = Math.min(1, cover + dPlaces / need) - cover;
  const servicePay = (copay - (Number.isFinite(topUp) ? topUp : 0) / 100) * value;
  return plain(dCover * (servicePay - scalar(ctx.params, CARE_PRIVATE_ID)) - (cover + dCover) * (dTopUp / 100) * value);
}

function links(ctx: RuleContext): CauseLinks {
  const ids = new Set<string>([CARE_LAG_ID, CARE_VALUE_ID, CARE_COPAY_ID, CARE_PRIVATE_ID, CARE_NEED_SHARE_ID]);
  for (const city of CITY_ORDER) ids.add(expandId('housing.householdSize.<city>', { city }));
  const sources = new Set<string>([...(ctx.baseline.indicatorSources['residents65Plus'] ?? []), ...(ctx.baseline.indicatorSources['householdIncome'] ?? [])]);
  return { parameterIds: [...ids].sort(), sourceIds: [...sources].sort() };
}

function specs(): readonly ParameterSpec[] {
  const list: ParameterSpec[] = [
    { id: CARE_LAG_ID, role: 'lag', check: { kind: 'integer', min: 0, max: MAX_LAG } },
    { id: CARE_VALUE_ID, role: 'cost', check: { kind: 'positive' } },
    { id: CARE_COPAY_ID, role: 'derivation', check: { kind: 'share' } },
    { id: CARE_PRIVATE_ID, role: 'derivation', check: { kind: 'positive' } },
    { id: CARE_NEED_SHARE_ID, role: 'derivation', check: { kind: 'share' } },
  ];
  for (const city of CITY_ORDER) list.push({ id: expandId('housing.householdSize.<city>', { city }), role: 'derivation', check: { kind: 'positive' } });
  return list;
}

function checkSetting(player: ToolSetting, _real: ToolSetting, quarter: QuarterKey): EngineError | null {
  for (const city of CITY_ORDER) {
    for (const field of [PLACES, TOP_UP]) {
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
    out[`${city}:places`] = plain(fieldOf(player, PLACES, city) - fieldOf(real, PLACES, city));
    out[`${city}:topUp`] = plain(fieldOf(player, TOP_UP, city) - fieldOf(real, TOP_UP, city));
  }
  return out;
}

function monthly(setting: ToolSetting, city: CityName, ctx: RuleContext): number {
  const share = 1 - scalar(ctx.params, CARE_COPAY_ID) + fieldOf(setting, TOP_UP, city) / 100;
  return fieldOf(setting, PLACES, city) * scalar(ctx.params, CARE_VALUE_ID) * share;
}

function charge(player: ToolSetting, real: ToolSetting, ctx: RuleContext): { readonly real: number; readonly difference: number } {
  let r = 0;
  let d = 0;
  for (const city of CITY_ORDER) {
    const realMonth = monthly(real, city, ctx);
    r += realMonth * 3;
    d += (monthly(player, city, ctx) - realMonth) * 3;
  }
  return { real: roundHalfUp(r), difference: plain(roundHalfUp(d)) };
}

function effects(active: Readonly<Record<AreaKey, number>>, t: QuarterKey, ctx: RuleContext): ToolEffects {
  const burden: Record<DistrictCode, number> = {};
  const idx = quarterIdx(ctx, t);
  for (const city of CITY_ORDER) {
    const dP = active[`${city}:places`] ?? 0;
    const dT = active[`${city}:topUp`] ?? 0;
    const facts = careFacts(ctx, city, idx);
    const change = careCostChange(ctx, city, t, dP, dT);
    for (const d of ctx.baseline.districts) {
      if (d.city !== city) continue;
      if (change === 0) {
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
      burden[d.code] = plain((f.careHouseholds / f.households) * (change / f.monthlyIncome) * 100);
    }
  }
  return { deltas: { [LIVING_COST]: burden }, links: { [LIVING_COST]: links(ctx) } };
}

export const elderCareRule: ToolRule = {
  id: TOOL_ID,
  level: 'city',
  effect: 'flow',
  fields: FIELDS,
  trackOnlyFields: [],
  lagParameterId: CARE_LAG_ID,
  modifiable: [LIVING_COST],
  parameters: specs,
  checkSetting: (player, real, quarter) => checkSetting(player, real, quarter),
  difference: (player, real) => difference(player, real),
  charge: (player, real, _quarter, ctx) => charge(player, real, ctx),
  effects,
};
