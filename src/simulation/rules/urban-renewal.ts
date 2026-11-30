// Urban renewal tool rule (more-policies Requirement 6). City level, stock effect.
// Fields: `projects` (projects approved per quarter, integer) and `bonusCap` (floor-area bonus cap, percent of the
// base floor area). The Policy_Difference of a quarter is the change of net dwellings its approvals add:
//   (projects × new(bonus) − projects_real × new(bonus_real)) − Δprojects × old
//   new(b) = dwellingsPerProject × (1 + b ÷ 100) ÷ (1 + 50 ÷ 100)   (dwellingsPerProject is at the real bonus of 50 %)
//   old    = oldDwellingsShare × dwellingsPerProject                  (the dwellings the project replaces)
// The dwellings arrive after `renewal.lag` quarters (review and construction) and stay (stock). The renter share of
// the net dwellings joins the rental market of the city's districts (by renter households) and lowers rent by
// `housing.rentFlexibility × added ÷ renter households` of its level. Residents of the old buildings live elsewhere
// during construction; the Engine does not move them (stated in the dialog and the design).
// Cost: the city's subsidy per project approved.

import type { CityName, DistrictCode, QuarterKey } from '../../types/data-files.ts';
import type { AreaKey, CauseLinks, EngineError, GhostGroupContribution, ParameterSpec, RuleContext, ToolEffects, ToolField, ToolRule, ToolSetting } from '../../types/simulation.ts';
import { CITY_ORDER, MAX_LAG } from '../constants.ts';
import { districtFacts, type DistrictFacts } from '../derived.ts';
import { policyValueInvalid, trackMissing } from '../errors.ts';
import { roundHalfUp } from '../numeric.ts';
import { expandId, scalar } from '../params.ts';

const TOOL_ID = 'urbanRenewal';
const PROJECTS = 'projects';
const BONUS = 'bonusCap';
export const RENEWAL_LAG_ID = 'renewal.lag';
export const RENEWAL_DWELLINGS_ID = 'renewal.dwellingsPerProject';
export const RENEWAL_OLD_ID = 'renewal.oldDwellingsShare';
export const RENEWAL_SUBSIDY_ID = 'renewal.subsidyPerProject';
const RENT_FLEX_ID = 'housing.rentFlexibility';
/** The floor-area bonus at which `renewal.dwellingsPerProject` was measured (the cap of the period, percent). */
export const REAL_BONUS_ID = 'renewal.realBonus';

const FIELDS: readonly ToolField[] = [
  { id: PROJECTS, area: 'city', integer: true, limitScope: 'quarter' },
  { id: BONUS, area: 'city', limitScope: 'quarter' },
];

function plain(x: number): number {
  return x === 0 ? 0 : x;
}

function value(setting: ToolSetting, field: string, city: CityName): number {
  const v = setting[field]?.[city];
  return typeof v === 'number' ? v : Number.NaN;
}

/** New dwellings of one project at a bonus cap `b` (percent). */
export function newPerProject(ctx: RuleContext, b: number): number {
  const ref = scalar(ctx.params, REAL_BONUS_ID);
  return (scalar(ctx.params, RENEWAL_DWELLINGS_ID) * (1 + b / 100)) / (1 + ref / 100);
}

/** Old dwellings one project replaces. */
export function oldPerProject(ctx: RuleContext): number {
  return scalar(ctx.params, RENEWAL_OLD_ID) * scalar(ctx.params, RENEWAL_DWELLINGS_ID);
}

/** Change of net dwellings from the approvals of one quarter in a city; exactly 0 when the settings are real. */
export function netDwellingChange(ctx: RuleContext, player: ToolSetting, real: ToolSetting, city: CityName): number {
  const pp = value(player, PROJECTS, city);
  const pr = value(real, PROJECTS, city);
  const bp = value(player, BONUS, city);
  const br = value(real, BONUS, city);
  if (pp === pr && bp === br) return 0;
  return plain(pp * newPerProject(ctx, bp) - pr * newPerProject(ctx, br) - (pp - pr) * oldPerProject(ctx));
}

function links(ctx: RuleContext): CauseLinks {
  const ids = new Set<string>([RENEWAL_LAG_ID, RENEWAL_DWELLINGS_ID, RENEWAL_OLD_ID, REAL_BONUS_ID, RENT_FLEX_ID, 'housing.dwellingSize']);
  for (const city of CITY_ORDER) {
    ids.add(expandId('housing.renterRate.<city>', { city }));
    ids.add(expandId('housing.householdSize.<city>', { city }));
  }
  const sources = new Set<string>([...(ctx.baseline.indicatorSources['rent'] ?? []), ...(ctx.baseline.indicatorSources['householdIncome'] ?? [])]);
  return { parameterIds: [...ids].sort(), sourceIds: [...sources].sort() };
}

function specs(): readonly ParameterSpec[] {
  const list: ParameterSpec[] = [
    { id: RENEWAL_LAG_ID, role: 'lag', check: { kind: 'integer', min: 0, max: MAX_LAG } },
    { id: RENEWAL_SUBSIDY_ID, role: 'cost', check: { kind: 'non-negative' } },
    { id: RENEWAL_DWELLINGS_ID, role: 'derivation', check: { kind: 'positive' } },
    { id: RENEWAL_OLD_ID, role: 'derivation', check: { kind: 'share' } },
    { id: REAL_BONUS_ID, role: 'derivation', check: { kind: 'non-negative' } },
    { id: RENT_FLEX_ID, role: 'effect', check: { kind: 'non-negative' } },
    { id: 'housing.dwellingSize', role: 'derivation', check: { kind: 'positive' } },
  ];
  for (const city of CITY_ORDER) {
    list.push({ id: expandId('housing.householdSize.<city>', { city }), role: 'derivation', check: { kind: 'positive' } });
    list.push({ id: expandId('housing.renterRate.<city>', { city }), role: 'derivation', check: { kind: 'share' } });
  }
  return list;
}

function checkSetting(player: ToolSetting, _real: ToolSetting, quarter: QuarterKey): EngineError | null {
  for (const city of CITY_ORDER) {
    for (const field of [PROJECTS, BONUS]) {
      const v = player[field]?.[city];
      if (typeof v !== 'number') return trackMissing('player timeline', `${TOOL_ID}.${field}.${city}`, quarter);
      if (!Number.isFinite(v) || v < 0) return policyValueInvalid(TOOL_ID, field, city, quarter, v, 'expected a finite number of at least 0');
    }
  }
  return null;
}

function difference(player: ToolSetting, real: ToolSetting, ctx: RuleContext): Readonly<Record<AreaKey, number>> {
  const out: Record<AreaKey, number> = {};
  for (const city of CITY_ORDER) out[city] = netDwellingChange(ctx, player, real, city);
  return out;
}

function charge(player: ToolSetting, real: ToolSetting, ctx: RuleContext): { readonly real: number; readonly difference: number } {
  const subsidy = scalar(ctx.params, RENEWAL_SUBSIDY_ID);
  let r = 0;
  let d = 0;
  for (const city of CITY_ORDER) {
    r += value(real, PROJECTS, city) * subsidy;
    d += (value(player, PROJECTS, city) - value(real, PROJECTS, city)) * subsidy;
  }
  return { real: roundHalfUp(r), difference: plain(roundHalfUp(d)) };
}

function effects(active: Readonly<Record<AreaKey, number>>, t: QuarterKey, ctx: RuleContext): ToolEffects {
  const rent: Record<DistrictCode, number> = {};
  const burden: Record<DistrictCode, number> = {};
  const groups: Record<DistrictCode, readonly GhostGroupContribution[]> = {};
  const idx = ctx.baseline.quarters.indexOf(t);
  const flex = scalar(ctx.params, RENT_FLEX_ID);
  const burdenLinks = links(ctx);
  for (const city of CITY_ORDER) {
    const added = active[city] ?? 0;
    const facts: DistrictFacts[] = [];
    let ok = idx >= 0;
    for (const d of ctx.baseline.districts) {
      if (d.city !== city || !ok) continue;
      const f = districtFacts(ctx.baseline, ctx.params, d.code, idx);
      if (!f.ok) ok = false;
      else facts.push(f.value);
    }
    const renters = facts.reduce((a, f) => a + f.renterHouseholds, 0);
    const rentalAdded = added * scalar(ctx.params, expandId('housing.renterRate.<city>', { city }));
    for (const d of ctx.baseline.districts) {
      if (d.city !== city) continue;
      const f = facts.find((x) => x.code === d.code);
      if (added === 0 || f === undefined || !(f.renterHouseholds > 0) || !(renters > 0)) {
        const bad = added !== 0 && (!ok || !(renters > 0));
        rent[d.code] = bad ? Number.NaN : 0;
        burden[d.code] = rent[d.code]!;
        groups[d.code] = [{ source: 'spillover', persons: 0, burdenChangePp: 0, personPp: 0, links: burdenLinks }];
        continue;
      }
      const here = (rentalAdded * f.renterHouseholds) / renters;
      const v = ctx.baseline.indicators['rent']?.[d.code]?.[idx];
      const r = typeof v === 'number' ? v : Number.NaN;
      const dRent = plain(-flex * (here / f.renterHouseholds) * r);
      rent[d.code] = dRent;
      const dBurden = plain(f.k * dRent);
      burden[d.code] = dBurden;
      groups[d.code] = [{ source: 'spillover', persons: f.renterPersons, burdenChangePp: dBurden, personPp: plain(dBurden * f.renterPersons), links: burdenLinks }];
    }
  }
  return { deltas: { rent, rentBurden: burden }, links: { rent: links(ctx), rentBurden: burdenLinks }, ghostGroups: groups };
}

export const urbanRenewalRule: ToolRule = {
  id: TOOL_ID,
  level: 'city',
  effect: 'stock',
  fields: FIELDS,
  trackOnlyFields: [],
  lagParameterId: RENEWAL_LAG_ID,
  modifiable: ['rent', 'rentBurden'],
  parameters: specs,
  checkSetting: (player, real, quarter) => checkSetting(player, real, quarter),
  difference: (player, real, _quarter, ctx) => difference(player, real, ctx),
  charge: (player, real, _quarter, ctx) => charge(player, real, ctx),
  effects,
};
