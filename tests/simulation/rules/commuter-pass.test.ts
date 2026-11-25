// Example tests for the commuter pass rule (task 4.4; Requirements 17.8, 5.3, 5.4, 5.10).
// Pass price 1,280 from 2023Q1 (fixture). Expected values are hand-computed literals.

import { describe, expect, it } from 'vitest';
import { commuterPassRule } from '../../../src/simulation/rules/commuter-pass.ts';
import type { RuleContext, ToolSetting } from '../../../src/types/simulation.ts';
import {
  buildBaseline,
  buildCommuteMatrix,
  buildParams,
  buildRealTrack,
  scalar,
} from '../fixtures/index.ts';

const TAIPEI_DISTRICT = '63000010';
const NEW_TAIPEI_DISTRICT = '65000010';

function context(realSubsidy = 0): RuleContext {
  return {
    params: buildParams({ overrides: { 'commuterPass.lag': scalar(0, { unit: 'quarters' }) } }),
    baseline: buildBaseline({ mrtEntries: () => 1_000_000 }),
    realTrack: buildRealTrack({ subsidy: realSubsidy }),
    commute: buildCommuteMatrix(),
  };
}

function setting(subsidy: number, passesSold = 100_000): ToolSetting {
  return {
    subsidy: { Taipei: subsidy, 'New Taipei': subsidy },
    passesSold: { Taipei: passesSold, 'New Taipei': passesSold },
  };
}

describe('commuter pass rule', () => {
  it('raises MRT entries by 18,750 for a subsidy of 80 against a real subsidy of 0', () => {
    const ctx = context();
    // 1,000,000 x -0.3 x (-80 / 1,280) = 18,750
    const out = commuterPassRule.effects({ Taipei: 80, 'New Taipei': 0 }, '2023Q1', ctx);
    expect(out.deltas['mrtEntries']?.[TAIPEI_DISTRICT]).toBeCloseTo(18_750, 6);
    expect(out.deltas['mrtEntries']?.[NEW_TAIPEI_DISTRICT]).toBeCloseTo(0, 9);
    expect(out.commuteCostDelta?.[TAIPEI_DISTRICT]).toBe(80);
    expect(out.commuteCostDelta?.[NEW_TAIPEI_DISTRICT]).toBe(0);
  });

  it('charges the adjusted pass count: 80 x 101,875 x 3 per city', () => {
    const ctx = context();
    // rho = -0.0625, adjusted passes = 100,000 x (1 + -0.3 x -0.0625) = 101,875
    const c = commuterPassRule.charge(setting(80), ctx.realTrack[32]?.tools['commuterPass'] ?? {}, '2023Q1', ctx);
    expect(c.real).toBe(0);
    expect(c.difference).toBe(2 * 80 * 101_875 * 3);
  });

  it('is inactive before the pass has a price', () => {
    const ctx = context();
    const real = ctx.realTrack[31]?.tools['commuterPass'] ?? {};
    expect(commuterPassRule.checkSetting(setting(0), real, '2022Q4', ctx)).toBeNull();
    expect(commuterPassRule.checkSetting(setting(80), real, '2022Q4', ctx)).not.toBeNull();
    expect(commuterPassRule.difference(setting(0), real, '2022Q4', ctx)).toEqual({
      Taipei: 0,
      'New Taipei': 0,
      'Taipei:mrt': 0,
      'Taipei:bus': 0,
      'New Taipei:mrt': 0,
      'New Taipei:bus': 0,
    });
    expect(commuterPassRule.charge(setting(0), real, '2022Q4', ctx)).toEqual({ real: 0, difference: 0 });
  });

  it('reports real-net-price-zero when the real subsidy equals the price', () => {
    const ctx = context(1280);
    const real = ctx.realTrack[32]?.tools['commuterPass'] ?? {};
    const error = commuterPassRule.checkSetting(setting(0), real, '2023Q1', ctx);
    expect(error?.code).toBe('real-net-price-zero');
  });

  it('accepts a subsidy up to the price and rejects one above it', () => {
    const ctx = context();
    const real = ctx.realTrack[32]?.tools['commuterPass'] ?? {};
    expect(commuterPassRule.checkSetting(setting(1280), real, '2023Q1', ctx)).toBeNull();
    expect(commuterPassRule.checkSetting(setting(1281), real, '2023Q1', ctx)).not.toBeNull();
  });
});

// more-policies task 4: single-ride fares. Fixture: MRT elasticity -0.14, mean fare 26, bus base fare 15,
// no-pass share 0.6, 44 rides a month, MRT ride share 0.5, 90,000,000 bus rides per city and quarter.
describe('fare changes (more-policies Requirement 3)', () => {
  const withFares = (mrt: number, bus: number): ToolSetting => ({
    ...setting(0),
    mrtFareChange: { Taipei: mrt, 'New Taipei': 0 },
    busFareChange: { Taipei: bus, 'New Taipei': 0 },
  });

  it('puts the fare changes in their own areas of the difference, 0 when unchanged', () => {
    const d = commuterPassRule.difference(withFares(-5, -3), withFares(0, 0), '2023Q1', context());
    expect(d['Taipei:mrt']).toBe(-5);
    expect(d['Taipei:bus']).toBe(-3);
    expect(Object.is(d['New Taipei:mrt'], 0)).toBe(true);
  });

  it('raises MRT entries of single-fare riders and lowers the commute cost', () => {
    const out = commuterPassRule.effects({ Taipei: 0, 'New Taipei': 0, 'Taipei:mrt': -5, 'Taipei:bus': 0 }, '2023Q1', context());
    // 1,000,000 x 0.6 x -0.14 x (-5 / 26) = 16,153.85
    expect(out.deltas['mrtEntries']?.[TAIPEI_DISTRICT]).toBeCloseTo(16_153.846153, 4);
    // saving: -(0.5 x -5) x 44 x 0.6 = 66 TWD a month
    expect(out.commuteCostDelta?.[TAIPEI_DISTRICT]).toBeCloseTo(66, 9);
    expect(out.commuteCostDelta?.[NEW_TAIPEI_DISTRICT]).toBe(0);
  });

  it('charges the revenue lost on the bus rides after the change', () => {
    // rides 90,000,000 x 0.6 x (1 + -0.14 x (-5 / 15)) = 56,520,000; cost 5 x 56,520,000 = 282,600,000
    const c = commuterPassRule.charge(withFares(0, -5), withFares(0, 0), '2023Q1', context());
    expect(c.difference).toBe(282_600_000);
    expect(commuterPassRule.charge(withFares(0, 0), withFares(0, 0), '2023Q1', context()).difference).toBe(0);
  });
});
