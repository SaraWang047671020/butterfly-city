/**
 * Real tracks of the more-policies fields (more-policies Requirement 2.1), from `data/config/more-policies-track.csv`.
 *
 * Each row is a point of one series and city: `period` is a quarter (`2019Q4`) or, for mode `annual`, a year.
 *   step    the value of the latest point at or before the quarter; quarters before the first point take it.
 *   linear  points joined linearly; quarters before the first and after the last point take the nearest point.
 *   annual  the year's value split over its four quarters by the largest remainder rule.
 * A record is estimated WHEN its point says so, or WHEN it is not on a point (interpolated, carried, or split),
 * with the method `more-policies-table`. Count series are rounded to whole numbers.
 */
import type { Quarter } from '../../lib/time.ts';
import { parseCsv } from '../../lib/csv.ts';
import { DataError } from '../errors.ts';
import { apportion } from '../numeric.ts';
import { cityTrack, estimatedRecord, observed, type CityTrack, type TrackCity } from './track.ts';
import type { TrackRecord } from '../../../src/types/data-files.ts';

export const MORE_POLICIES_TABLE = 'data/config/more-policies-track.csv';
export const MORE_POLICIES_METHOD = 'more-policies-table';

export const MORE_POLICIES_SERIES = [
  'mrtFareChange',
  'busFareChange',
  'childcareAllowance',
  'childcarePlaces',
  'carePlaces',
  'careCopayTopUp',
  'renewalProjects',
  'renewalBonusCap',
] as const;
export type MorePoliciesSeriesId = (typeof MORE_POLICIES_SERIES)[number];

const COUNT_SERIES: ReadonlySet<string> = new Set(['childcarePlaces', 'carePlaces', 'renewalProjects']);

interface Point {
  readonly series: string;
  readonly city: string;
  readonly mode: 'step' | 'linear' | 'annual';
  readonly period: string;
  readonly value: number;
  readonly estimated: boolean;
  readonly source: string;
}

export function parseMorePoliciesTrack(text: string, file: string): Point[] {
  const [header, ...rows] = parseCsv(text);
  const names = (header ?? []).map((h) => h.replace(/^﻿/, '').trim());
  const col = (n: string): number => {
    const i = names.indexOf(n);
    if (i < 0) throw new DataError('missing-column', file, [`column ${n}`]);
    return i;
  };
  const [cs, cc, cm, cp, cv, ce, cso] = ['series', 'city', 'mode', 'period', 'value', 'estimated', 'source'].map(col) as number[];
  return rows
    .filter((r) => r.length > 1)
    .map((r, i) => {
      const mode = r[cm!] as Point['mode'];
      const value = Number(r[cv!]);
      if (!['step', 'linear', 'annual'].includes(mode) || !Number.isFinite(value)) {
        throw new DataError('invalid-row', `${file} row ${i + 2}`, [`mode ${r[cm!]}, value ${r[cv!]}`]);
      }
      return { series: r[cs!]!, city: r[cc!]!, mode, period: r[cp!]!, value, estimated: r[ce!] === 'yes', source: r[cso!]! };
    });
}

const qIndex = (q: string, quarters: readonly Quarter[]): number => quarters.indexOf(q as Quarter);

function buildOne(points: readonly Point[], quarters: readonly Quarter[], series: string, city: TrackCity): TrackRecord[] {
  const own = points.filter((p) => p.series === series && p.city === city);
  if (own.length === 0) throw new DataError('missing-table-rows', `${series} ${city}`, [`no row in ${MORE_POLICIES_TABLE}`]);
  const round = (x: number): number => (COUNT_SERIES.has(series) ? Math.round(x) : x);
  const mode = own[0]!.mode;
  if (mode === 'annual') {
    return quarters.map((q) => {
      const p = own.find((x) => x.period === q.slice(0, 4));
      if (p === undefined) throw new DataError('missing-year', `${series} ${city} ${q}`, [`no ${q.slice(0, 4)} row`]);
      const v = apportion(Math.round(p.value), [1, 1, 1, 1])[Number(q.slice(5)) - 1]!;
      return estimatedRecord(v, p.source, MORE_POLICIES_METHOD);
    });
  }
  const sorted = [...own].sort((a, b) => qIndex(a.period, quarters) - qIndex(b.period, quarters));
  for (const p of sorted) if (qIndex(p.period, quarters) < 0) throw new DataError('unknown-quarter', `${series} ${city}`, [p.period]);
  return quarters.map((q, i) => {
    const at = sorted.find((p) => qIndex(p.period, quarters) === i);
    if (at !== undefined) return at.estimated ? estimatedRecord(round(at.value), at.source, MORE_POLICIES_METHOD) : observed(round(at.value), at.source);
    const before = [...sorted].reverse().find((p) => qIndex(p.period, quarters) < i);
    const after = sorted.find((p) => qIndex(p.period, quarters) > i);
    // A step value is in force until the next point, so it stays observed; carried back or forward it is estimated.
    if (mode === 'step' && before !== undefined) {
      return before.estimated ? estimatedRecord(round(before.value), before.source, MORE_POLICIES_METHOD) : observed(round(before.value), before.source);
    }
    if (mode === 'step' || after === undefined || before === undefined) {
      const p = before ?? after!;
      return estimatedRecord(round(p.value), p.source, MORE_POLICIES_METHOD);
    }
    const a = qIndex(before.period, quarters);
    const b = qIndex(after.period, quarters);
    const v = before.value + ((after.value - before.value) * (i - a)) / (b - a);
    return estimatedRecord(round(v), after.source, MORE_POLICIES_METHOD);
  });
}

export function buildMorePoliciesTracks(points: readonly Point[], quarters: readonly Quarter[]): Record<MorePoliciesSeriesId, CityTrack> {
  const out = {} as Record<MorePoliciesSeriesId, CityTrack>;
  for (const series of MORE_POLICIES_SERIES) out[series] = cityTrack((city) => buildOne(points, quarters, series, city));
  return out;
}
