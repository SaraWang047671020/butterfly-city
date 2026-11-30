// Example tests for the urban renewal rule (more-policies task 6).
// Fixture: 225 dwellings per project at the real bonus of 50 %, old dwellings 0.67 × 225 = 150.75 per project,
// subsidy 5,000,000 per project, rent flexibility 1; 12 equal Taipei districts with 16,000 renter households each,
// renter rate 0.4, rent 600 TWD/m², dwelling 30 m², income 60,000 a month.

import { describe, expect, it } from 'vitest';
import { netDwellingChange, urbanRenewalRule } from '../../../src/simulation/rules/urban-renewal.ts';
import type { RuleContext, ToolSetting } from '../../../src/types/simulation.ts';
import { buildBaseline, buildCommuteMatrix, buildParams, buildRealTrack } from '../fixtures/index.ts';

const D0 = '63000010';

function context(): RuleContext {
  return {
    params: buildParams(),
    baseline: buildBaseline({ population: () => 100_000, householdIncome: () => 720_000, rent: () => 600 }),
    realTrack: buildRealTrack(),
    commute: buildCommuteMatrix(),
  };
}

const setting = (projects: number, bonus = 50): ToolSetting => ({
  projects: { Taipei: projects, 'New Taipei': 5 },
  bonusCap: { Taipei: bonus, 'New Taipei': 50 },
});

describe('urban renewal rule', () => {
  it('adds the new dwellings of the extra projects minus the old ones they replace', () => {
    // 12 × 225 − 10 × 225 − 2 × 150.75 = 148.5
    expect(netDwellingChange(context(), setting(12), setting(10), 'Taipei')).toBeCloseTo(148.5, 9);
    expect(netDwellingChange(context(), setting(10), setting(10), 'Taipei')).toBe(0);
  });

  it('scales the new dwellings of every project with the bonus cap', () => {
    // 10 × 225 × 1.3 / 1.5 − 10 × 225 = −300
    expect(netDwellingChange(context(), setting(10, 30), setting(10), 'Taipei')).toBeCloseTo(-300, 9);
  });

  it('lowers rent through the renter share of the added dwellings', () => {
    const out = urbanRenewalRule.effects({ Taipei: 1200, 'New Taipei': 0 }, '2018Q1', context());
    // 1,200 × 0.4 = 480 rental homes, 40 per district: −1 × 40 / 16,000 × 600 = −1.5 TWD/m²; burden 0.05 × −1.5
    expect(out.deltas['rent']?.[D0]).toBeCloseTo(-1.5, 9);
    expect(out.deltas['rentBurden']?.[D0]).toBeCloseTo(-0.075, 9);
  });

  it('charges the subsidy of the extra projects', () => {
    expect(urbanRenewalRule.charge(setting(12), setting(10), '2018Q1', context()).difference).toBe(10_000_000);
  });
});
