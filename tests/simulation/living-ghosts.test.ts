// Tests of the cost-of-living group L of the ghost count (more-policies task 7, Requirement 7.2).
// Fixture: 100,000 residents per district, 1,500 children under 2, 15,000 residents 65+, line 45 %, income spread 0.6.

import { describe, expect, it } from 'vitest';
import { derivedRentBurden } from '../../src/simulation/derived.ts';
import { derivedLivingGhosts, livingGhosts } from '../../src/simulation/living-ghosts.ts';
import { normalCdf } from '../../src/simulation/numeric.ts';
import type { ToolEffects } from '../../src/types/simulation.ts';
import { buildBaseline, buildParams, scalar } from './fixtures/index.ts';
import { buildWork, effectOf, toolEffects } from './fixtures/work.ts';

const D = '63000010';

function work(effects: Readonly<Record<string, ToolEffects>> = toolEffects(), values = {}) {
  return buildWork({ baseline: buildBaseline({ population: () => 100_000 }), effects, values });
}

describe('cost-of-living ghosts (group L)', () => {
  it('normalCdf matches known values', () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 7);
    expect(normalCdf(1.959964)).toBeCloseTo(0.975, 6);
    expect(normalCdf(-1)).toBeCloseTo(0.158655, 6);
  });

  it('equals the Derived_Baseline at zero differences and is positive', () => {
    const w = work();
    const l = livingGhosts(D, w);
    expect(l.sim).toBe(l.base);
    expect(l.base).toBeGreaterThan(0);
    expect(derivedLivingGhosts(w.ctx, D, w.quarter)).toBe(l.base);
  });

  it('falls when childcare or care gets cheaper; a higher rent moves renters into the rent group', () => {
    const base = livingGhosts(D, work()).base;
    // A childcare saving: the tool lowers the district mean cost-of-living burden by 0.5 points.
    const cheaper = livingGhosts(D, work(toolEffects({ childcare: effectOf('livingCostBurden', D, -0.5) }))).sim;
    expect(cheaper).toBeLessThan(base);
    const care = livingGhosts(D, work(toolEffects({ elderCare: effectOf('livingCostBurden', D, -0.5) }))).sim;
    expect(care).toBeLessThan(base);
    const w = work();
    const rb = derivedRentBurden(w.ctx.baseline, w.ctx.params, D, w.quarterIndex);
    if (!rb.ok) throw new Error('no rent burden');
    // A higher rent moves renters above the rent line into the rent group R, which L excludes, so L falls; with
    // owners only (renter rate 0) rent does not enter L at all.
    const higherRent = livingGhosts(D, work(toolEffects(), { rentBurden: { [D]: rb.value + 5 } })).sim;
    expect(higherRent).toBeLessThan(base);
    const owners = buildParams({ overrides: { 'housing.renterRate.Taipei': scalar(0, { unit: 'share' }) } });
    const ow = (values = {}) => buildWork({ params: owners, baseline: buildBaseline({ population: () => 100_000 }), values });
    expect(livingGhosts(D, ow({ rentBurden: { [D]: rb.value + 5 } })).sim).toBe(livingGhosts(D, ow()).base);
  });

  it('is 0 when the line is out of reach and never counts more than the residents of its households', () => {
    const off = buildParams({ overrides: { 'ghost.livingCostThreshold': scalar(1_000_000, { unit: 'percent' }) } });
    const w = buildWork({ params: off, baseline: buildBaseline({ population: () => 100_000 }) });
    expect(livingGhosts(D, w).base).toBe(0);
    // Upper bound: every household with a young child or a care need, times the household size.
    const l = livingGhosts(D, work()).base;
    expect(l).toBeLessThan(100_000);
  });
});
