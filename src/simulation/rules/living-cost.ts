// Cost-of-living burden indicator (more-policies Requirement 7.1). Bounded 0 to 100, percent of household income,
// the mean over the households of the district. Stage pre-migration.
//
// Start (Derived_Baseline), per household of the district:
//   rent       renter rate × the rent burden of renters (rentBurden's Derived_Baseline; owners pay no rent)
//   childcare  (households with a child under 2 ÷ households) × the real childcare cost of such a household
//              = privateFee − allowanceShare × allowance − places ÷ children × (privateFee − publicFee), at least 0
//   care       (households with a care need ÷ households) × the real care cost of such a household
//              = coverage × (copayShare − topUp ÷ 100) × value + (1 − coverage) × privateCost
//   transport  one commuter per household: single fares for the no-pass share, the net pass price for the others
//              (single fares only before the pass existed)
// all divided by the monthly household income × 100.
// Tool Causes: each tool's `livingCostBurden` delta, plus the renter rate × its `rentBurden` delta, minus its
// commute cost offset ÷ monthly income × 100 (fares and the pass subsidy). Exactly 0 at the real track.

import type { CityName, DistrictCode, QuarterKey } from '../../types/data-files.ts';
import type { CauseDraft, CauseLinks, Contribution, IndicatorRule, ParameterSpec, QuarterWork, RuleContext } from '../../types/simulation.ts';
import { derivedRentBurden } from '../derived.ts';
import { expandId, optionalScalar, scalar } from '../params.ts';
import { careFacts, fieldOf, plain, realSettingOf, sum } from '../care.ts';
import { CHILDCARE_PRIVATE_ID, CHILDCARE_PUBLIC_ID, CHILDCARE_SHARE_ID, LIVING_COST } from './childcare.ts';
import { CARE_COPAY_ID, CARE_PRIVATE_ID, CARE_VALUE_ID } from './elder-care.ts';

const NO_LINKS: CauseLinks = { parameterIds: [], sourceIds: [] };

interface CityCosts {
  readonly childcare: number;
  readonly care: number;
  readonly transport: number;
}

const COSTS_CACHE = new WeakMap<RuleContext, Map<string, CityCosts | null>>();

/** Real monthly costs per household type of a city in a quarter (childcare, care, transport); kept per RuleContext. */
export function realCityCosts(ctx: RuleContext, city: CityName, quarter: QuarterKey, idx: number): CityCosts | null {
  let byKey = COSTS_CACHE.get(ctx);
  if (byKey === undefined) {
    byKey = new Map();
    COSTS_CACHE.set(ctx, byKey);
  }
  const key = `${city}|${quarter}|${idx}`;
  if (byKey.has(key)) return byKey.get(key) ?? null;
  const out = computeCityCosts(ctx, city, quarter, idx);
  byKey.set(key, out);
  return out;
}

function computeCityCosts(ctx: RuleContext, city: CityName, quarter: QuarterKey, idx: number): CityCosts | null {
  const facts = careFacts(ctx, city, idx);
  if (facts === null) return null;
  const p = ctx.params;
  const children = sum(facts.map((f) => f.childHouseholds));
  const need = sum(facts.map((f) => f.careHouseholds));
  const cc = realSettingOf(ctx, 'childcare', quarter);
  const allowance = fieldOf(cc, 'allowance', city);
  const places = fieldOf(cc, 'places', city);
  const priv = scalar(p, CHILDCARE_PRIVATE_ID);
  const childcare = Math.max(
    0,
    priv - scalar(p, CHILDCARE_SHARE_ID) * (Number.isFinite(allowance) ? allowance : 0) - (children > 0 && Number.isFinite(places) ? (places / children) * (priv - scalar(p, CHILDCARE_PUBLIC_ID)) : 0),
  );
  const ec = realSettingOf(ctx, 'elderCare', quarter);
  const carePlaces = fieldOf(ec, 'places', city);
  const topUp = fieldOf(ec, 'copayTopUp', city);
  const cover = need > 0 && Number.isFinite(carePlaces) ? Math.min(1, carePlaces / need) : 0;
  const care = cover * (scalar(p, CARE_COPAY_ID) - (Number.isFinite(topUp) ? topUp : 0) / 100) * scalar(p, CARE_VALUE_ID) + (1 - cover) * scalar(p, CARE_PRIVATE_ID);
  const mrtShare = scalar(p, 'fare.mrtRideShare');
  const fareMix = mrtShare * scalar(p, 'fare.mrtMeanFare') + (1 - mrtShare) * scalar(p, 'fare.busBaseFare');
  const singles = scalar(p, 'fare.ridesPerMonth') * fareMix;
  const price = optionalScalar(p, expandId('commuterPass.price.<city>.<quarter>', { city, quarter })) ?? 0;
  const subsidy = fieldOf(realSettingOf(ctx, 'commuterPass', quarter), 'subsidy', city);
  const noPass = scalar(p, 'fare.noPassShare');
  const transport = price > 0 ? noPass * singles + (1 - noPass) * (price - (Number.isFinite(subsidy) ? subsidy : 0)) : singles;
  return { childcare, care, transport };
}

function startOf(d: DistrictCode, work: QuarterWork): number {
  const { ctx } = work;
  const city = ctx.baseline.districts.find((x) => x.code === d)?.city;
  if (city === undefined) return Number.NaN;
  const facts = careFacts(ctx, city, work.quarterIndex);
  const f = facts?.find((x) => x.code === d);
  const costs = realCityCosts(ctx, city, work.quarter, work.quarterIndex);
  const rent = derivedRentBurden(ctx.baseline, ctx.params, d, work.quarterIndex);
  if (f === undefined || costs === null || !rent.ok || !(f.monthlyIncome > 0)) return Number.NaN;
  // A district without households has no cost of living.
  if (!(f.households > 0)) return 0;
  const renterRate = scalar(ctx.params, expandId('housing.renterRate.<city>', { city }));
  const perHousehold =
    (f.childHouseholds / f.households) * costs.childcare + (f.careHouseholds / f.households) * costs.care + costs.transport;
  return Math.min(100, Math.max(0, renterRate * rent.value + (perHousehold / f.monthlyIncome) * 100));
}

function draft(d: DistrictCode, work: QuarterWork): CauseDraft {
  const { ctx } = work;
  const city = ctx.baseline.districts.find((x) => x.code === d)?.city;
  const f = city === undefined ? undefined : careFacts(ctx, city, work.quarterIndex)?.find((x) => x.code === d);
  const income = f?.monthlyIncome ?? Number.NaN;
  const renterRate = city === undefined ? Number.NaN : scalar(ctx.params, expandId('housing.renterRate.<city>', { city }));
  const start: Contribution = {
    value: startOf(d, work),
    links: {
      parameterIds: [CHILDCARE_PRIVATE_ID, CHILDCARE_PUBLIC_ID, CHILDCARE_SHARE_ID, CARE_COPAY_ID, CARE_PRIVATE_ID, CARE_VALUE_ID, 'care.needShare', 'fare.noPassShare'].sort(),
      sourceIds: [
        ...(ctx.baseline.indicatorSources['rent'] ?? []),
        ...(ctx.baseline.indicatorSources['householdIncome'] ?? []),
        ...(ctx.baseline.indicatorSources['childrenUnder2'] ?? []),
        ...(ctx.baseline.indicatorSources['residents65Plus'] ?? []),
      ].sort(),
    },
  };
  const tools: (Contribution & { readonly tool: string })[] = [];
  for (const [tool, effects] of Object.entries(work.effects)) {
    const own = effects.deltas[LIVING_COST]?.[d] ?? 0;
    const rentPart = effects.deltas['rentBurden']?.[d] ?? 0;
    const commute = effects.commuteCostDelta?.[d] ?? 0;
    const value = own + (rentPart === 0 ? 0 : renterRate * rentPart) - (commute === 0 || !(f !== undefined && f.households > 0) ? 0 : (commute / income) * 100);
    tools.push({ tool, value: plain(value), links: effects.links[LIVING_COST] ?? effects.links['rentBurden'] ?? effects.links['mrtEntries'] ?? NO_LINKS });
  }
  return { kind: 'bounded', start, tools, events: [], migration: { value: 0, links: NO_LINKS } };
}

function parameters(): readonly ParameterSpec[] {
  // Every parameter read here is declared by the tool rules that use it.
  return [];
}

export const livingCostRule: IndicatorRule = {
  id: LIVING_COST,
  unit: 'percent',
  valueKind: 'bounded',
  stage: 'pre-migration',
  parameters,
  draft,
};
