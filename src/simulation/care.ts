// Shared facts of the care tools (more-policies Requirements 4, 5, 7.1): households with a child under 2 and
// households with an older member who needs care, per district and quarter. Pure.
//
// Assumptions (stated in the parameters' sources and the design):
// - one child under 2 per household with a young child, so these households = residents aged 0 or 1;
// - one member who needs care per household with a care need, so these households = residents 65+ × the need share.

import type { CityName, DistrictCode, QuarterKey } from '../types/data-files.ts';
import type { RuleContext, ToolSetting } from '../types/simulation.ts';
import { districtFacts, type DistrictFacts } from './derived.ts';
import { scalar } from './params.ts';

export const CHILDREN = 'childrenUnder2';
export const OLDER = 'residents65Plus';
export const CARE_NEED_SHARE_ID = 'care.needShare';

export interface CareFacts extends DistrictFacts {
  /** Households with a child under 2. */
  readonly childHouseholds: number;
  /** Households with an older member who needs care. */
  readonly careHouseholds: number;
}

function indicator(ctx: RuleContext, id: string, code: DistrictCode, idx: number): number {
  const v = ctx.baseline.indicators[id]?.[code]?.[idx];
  return typeof v === 'number' && Number.isFinite(v) ? v : Number.NaN;
}

/** Facts of every district of a city in quarter index `idx`; null WHEN a district has no facts. */
// Facts of a city and quarter are read for every district by several rules; one run keeps them per RuleContext.
const FACTS_CACHE = new WeakMap<RuleContext, Map<string, CareFacts[] | null>>();

export function careFacts(ctx: RuleContext, city: CityName, idx: number): CareFacts[] | null {
  let byKey = FACTS_CACHE.get(ctx);
  if (byKey === undefined) {
    byKey = new Map();
    FACTS_CACHE.set(ctx, byKey);
  }
  const key = `${city}|${idx}`;
  if (byKey.has(key)) return byKey.get(key) ?? null;
  const out = computeCareFacts(ctx, city, idx);
  byKey.set(key, out);
  return out;
}

function computeCareFacts(ctx: RuleContext, city: CityName, idx: number): CareFacts[] | null {
  if (idx < 0) return null;
  const need = scalar(ctx.params, CARE_NEED_SHARE_ID);
  const out: CareFacts[] = [];
  for (const d of ctx.baseline.districts) {
    if (d.city !== city) continue;
    const f = districtFacts(ctx.baseline, ctx.params, d.code, idx);
    if (!f.ok) return null;
    out.push({ ...f.value, childHouseholds: indicator(ctx, CHILDREN, d.code, idx), careHouseholds: indicator(ctx, OLDER, d.code, idx) * need });
  }
  return out;
}

export const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0);

export function quarterIdx(ctx: RuleContext, quarter: QuarterKey): number {
  return ctx.baseline.quarters.indexOf(quarter);
}

/** The value of a field of a tool setting for a city; NaN when missing. */
export function fieldOf(setting: ToolSetting | undefined, field: string, city: CityName): number {
  const v = setting?.[field]?.[city];
  return typeof v === 'number' ? v : Number.NaN;
}

/** The real setting of a tool in a quarter. */
export function realSettingOf(ctx: RuleContext, tool: string, quarter: QuarterKey): ToolSetting | undefined {
  return ctx.realTrack.find((s) => s.quarter === quarter)?.tools[tool];
}

export function plain(x: number): number {
  return x === 0 ? 0 : x;
}
