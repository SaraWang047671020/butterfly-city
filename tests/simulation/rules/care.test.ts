// Example tests for the childcare and long-term care rules (more-policies task 5).
// Fixture: population 100,000 per district, household size 2.5 (Taipei) → 40,000 households; income 720,000 a
// year → 60,000 a month; 1,500 children under 2 and 15,000 residents 65+ per district; need share 0.19 →
// 2,850 care households per district; 12 Taipei districts → 18,000 children and 34,200 care households.
// Childcare: allowance share 0.7, private fee 22,000, public fee 9,500, place cost 15,000.
// Care: value 12,000, copayment 0.16, private cost 25,000; real Taipei care users 20,000, top-up 0.

import { describe, expect, it } from 'vitest';
import { childcareRule, childcareSaving } from '../../../src/simulation/rules/childcare.ts';
import { careCostChange, elderCareRule } from '../../../src/simulation/rules/elder-care.ts';
import type { RuleContext, ToolSetting } from '../../../src/types/simulation.ts';
import { buildBaseline, buildCommuteMatrix, buildParams, buildRealTrack } from '../fixtures/index.ts';

const D0 = '63000010';
const NT0 = '65000010';

function context(): RuleContext {
  return {
    params: buildParams(),
    baseline: buildBaseline({ population: () => 100_000, householdIncome: () => 720_000, rent: () => 600 }),
    realTrack: buildRealTrack(),
    commute: buildCommuteMatrix(),
  };
}

describe('childcare rule', () => {
  it('saves allowance share × the allowance change, and the fee gap for the extra places', () => {
    const ctx = context();
    expect(childcareSaving(ctx, 'Taipei', '2018Q1', 1000, 0)).toBeCloseTo(700, 9);
    // 1,800 / 18,000 × (22,000 − 9,500) = 1,250
    expect(childcareSaving(ctx, 'Taipei', '2018Q1', 0, 1800)).toBeCloseTo(1250, 9);
  });

  it('lowers the cost-of-living burden by child households ÷ households × saving ÷ income', () => {
    const out = childcareRule.effects({ 'Taipei:allowance': 1000, 'Taipei:places': 0, 'New Taipei:allowance': 0, 'New Taipei:places': 0 }, '2018Q1', context());
    // −(1,500 / 40,000) × (700 / 60,000) × 100 = −0.04375
    expect(out.deltas['livingCostBurden']?.[D0]).toBeCloseTo(-0.04375, 12);
    expect(out.deltas['livingCostBurden']?.[NT0]).toBe(0);
  });

  it('charges the allowance on the children who receive it and the places', () => {
    const ctx = context();
    const real: ToolSetting = { allowance: { Taipei: 2500, 'New Taipei': 2500 }, places: { Taipei: 2000, 'New Taipei': 3000 } };
    const player: ToolSetting = { allowance: { Taipei: 3500, 'New Taipei': 2500 }, places: { Taipei: 2100, 'New Taipei': 3000 } };
    // 1,000 × 18,000 × 0.7 × 3 = 37,800,000; 100 × 15,000 × 3 = 4,500,000
    expect(childcareRule.charge(player, real, '2018Q1', ctx).difference).toBe(42_300_000);
    expect(childcareRule.charge(real, real, '2018Q1', ctx).difference).toBe(0);
  });
});

describe('long-term care rule', () => {
  it('lowers the care cost of a household with a need by the coverage gained', () => {
    // coverage gained 3,420 / 34,200 = 0.1; 0.1 × (0.16 × 12,000 − 25,000) = −2,308
    expect(careCostChange(context(), 'Taipei', '2018Q1', 3420, 0)).toBeCloseTo(-2308, 6);
    expect(careCostChange(context(), 'Taipei', '2018Q1', 0, 0)).toBe(0);
  });

  it('lowers the cost-of-living burden by care households ÷ households × change ÷ income', () => {
    const out = elderCareRule.effects({ 'Taipei:places': 3420, 'Taipei:topUp': 0, 'New Taipei:places': 0, 'New Taipei:topUp': 0 }, '2018Q1', context());
    // (2,850 / 40,000) × (−2,308 / 60,000) × 100 = −0.274075
    expect(out.deltas['livingCostBurden']?.[D0]).toBeCloseTo(-0.274075, 9);
  });

  it('charges the city share of the care value', () => {
    const real: ToolSetting = { places: { Taipei: 20000, 'New Taipei': 30000 }, copayTopUp: { Taipei: 0, 'New Taipei': 0 } };
    const player: ToolSetting = { places: { Taipei: 23420, 'New Taipei': 30000 }, copayTopUp: { Taipei: 0, 'New Taipei': 0 } };
    // 3,420 × 12,000 × 0.84 × 3 = 103,420,800
    expect(elderCareRule.charge(player, real, '2018Q1', context()).difference).toBe(103_420_800);
  });
});
