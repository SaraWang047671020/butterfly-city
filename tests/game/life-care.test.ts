// more-policies task 7 (Requirement 8): the childcare and care lines of the Personal_Ledger, single fares, and the
// childcare and care Applications (one draw, odds = places ÷ demand on each track).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateApplicationSupply } from '../../src/data/life-story-loader.ts';
import type { ApplicationSupply, City } from '../../src/game/life/applications.ts';
import { personalLedger, type LivingCosts } from '../../src/game/life/ledger.ts';
import { applyDecision, lifeStateAt, type Character, type LifeState, type Member } from '../../src/game/life/life-state.ts';
import type { CharacterNumbers } from '../../src/game/life/numbers.ts';
import { applicationOdds, resolveTracks, trackState, type SupplyView } from '../../src/game/life/tracks.ts';
import { quarterAt } from '../../src/simulation/quarter.ts';

const ROOT = resolve(import.meta.dirname, '..', '..');
const parsed = validateApplicationSupply(JSON.parse(readFileSync(resolve(ROOT, 'data/config/application-supply.json'), 'utf8')) as unknown);
if (!parsed.ok) throw new Error('application-supply.json invalid');
const S: ApplicationSupply = parsed.value;

const look = { body: 'b', hair: 'short', colour: 'teal' };
const self: Member = { kind: 'self', occupation: 'food', workCode: '63000050', pronouns: 'they', look };
const start: LifeState = { home: '63000070', tenure: 'renting', members: [self], married: false };
const character: Character = { name: 'Yu', origin: 'elsewhere', start };
const taipei = (code: string): City | null => (code.startsWith('63') ? 'Taipei' : null);

const costs: LivingCosts = {
  allowance: 5000,
  privateFee: 22000,
  publicFee: 9500,
  copayShare: 0.16,
  topUp: 0,
  careValue: 12000,
  carePrivate: 25000,
  singleFares: 1500,
  rides: 44,
};
const numbers: CharacterNumbers = { income: 60000, rent: 15000, commuteMinutes: 30, size: 30 } as CharacterNumbers;
const ledgerOf = (state: LifeState, quarter = quarterAt(4)) =>
  personalLedger({ state, quarter, numbers, city: 'Taipei', supply: S, subsidyAmount: null, passNet: null, costs });

describe('Personal_Ledger lines (Requirement 8.1)', () => {
  it('charges single fares without a pass and no childcare or care line without a young child or a parent', () => {
    const l = ledgerOf(start);
    expect(l.transport).toBe(1500);
    expect(l.transportKind).toBe('single');
    expect(l.childcare).toBeNull();
    expect(l.care).toBeNull();
    expect(l.left).toBe(60000 - 15000 - 1500);
  });

  it('charges private childcare minus the allowance for two years, and the public fee with a place', () => {
    const born = applyDecision(start, { kind: 'childJoins', look, pronouns: 'they' }, quarterAt(4));
    expect(born.youngChildUntil).toBe(quarterAt(11));
    expect(ledgerOf(born, quarterAt(4)).childcare).toBe(17000);
    expect(ledgerOf(born, quarterAt(11)).childcare).toBe(17000);
    expect(ledgerOf(born, quarterAt(12)).childcare).toBeNull();
    const placed = applyDecision(born, { kind: 'childcarePlace' }, quarterAt(5));
    expect(ledgerOf(placed, quarterAt(5)).childcare).toBe(4500);
    expect(ledgerOf(placed, quarterAt(5)).left).toBe(60000 - 15000 - 1500 - 4500);
  });

  it('charges private care for a parent without a service and the copayment with one; a top-up lowers it', () => {
    const joined = applyDecision(start, { kind: 'parentJoins', look, pronouns: 'they' }, quarterAt(4));
    expect(ledgerOf(joined).care).toBe(25000);
    const served = applyDecision(joined, { kind: 'carePlace' }, quarterAt(5));
    expect(ledgerOf(served).care).toBeCloseTo(1920, 9);
    const topped = personalLedger({ state: served, quarter: quarterAt(5), numbers, city: 'Taipei', supply: S, subsidyAmount: null, passNet: null, costs: { ...costs, topUp: 6 } });
    expect(topped.care).toBeCloseTo(1200, 9);
    const left = applyDecision(served, { kind: 'parentLeaves' }, quarterAt(6));
    expect(left.carePlace).toBeUndefined();
    expect(ledgerOf(left).care).toBeNull();
  });
});

describe('childcare and care Applications (Requirement 8.2)', () => {
  // Taipei: 30,000 children under 2 and 100,000 residents who need care; the player has twice the real places.
  const view: SupplyView = {
    supply: (b, _c, _q, t) => (b === 'childcarePlace' ? 2400 : 20000) * (t === 'player' ? 2 : 1),
    demand: (b) => (b === 'childcarePlace' ? 30000 : 100000),
    meanSupplyReal: () => 0,
    socialDistrict: () => '63000060',
    subleaseDistrict: () => '63000040',
  };

  it('has odds of places ÷ demand on each track', () => {
    const c = applicationOdds(S, view, 'childcarePlace', 'Taipei', quarterAt(8));
    expect(c.odds.real).toBeCloseTo(0.08, 12);
    expect(c.odds.player).toBeCloseTo(0.16, 12);
    const e = applicationOdds(S, view, 'carePlace', 'Taipei', quarterAt(8));
    expect(e.odds).toEqual({ player: 0.4, real: 0.2 });
  });

  it('draws once; a success gives the place from the next quarter on that track only', () => {
    // Find a seed whose draw falls between the two tracks' odds (0.08 ≤ draw < 0.16).
    for (let seed = 1; seed < 500; seed++) {
      const timeline = [
        { quarter: quarterAt(8), decision: { kind: 'childJoins' as const, look, pronouns: 'they' as const } },
        { quarter: quarterAt(8), decision: { kind: 'apply' as const, benefit: 'childcarePlace' as const } },
      ];
      const r = resolveTracks(character, timeline, { supply: S, view, seed, cityOf: taipei, incomeMonth: () => 60000 });
      const o = r.outcomes[0]!;
      if (!(o.draw >= 0.08 && o.draw < 0.16)) continue;
      expect(o.success).toEqual({ player: true, real: false });
      expect(trackState(character, r, 'player', quarterAt(8)).childcarePlace).toBeUndefined();
      expect(trackState(character, r, 'player', quarterAt(9)).childcarePlace).toBe(true);
      expect(trackState(character, r, 'real', quarterAt(9)).childcarePlace).toBeUndefined();
      // One draw only: no later Application is added for the waiting list.
      expect(r.outcomes).toHaveLength(1);
      return;
    }
    throw new Error('no seed with a draw between the odds');
  });

  it('a care Application without a parent at home gains nothing', () => {
    const timeline = [{ quarter: quarterAt(8), decision: { kind: 'apply' as const, benefit: 'carePlace' as const } }];
    const always: SupplyView = { ...view, supply: () => 1e9 };
    const r = resolveTracks(character, timeline, { supply: S, view: always, seed: 3, cityOf: taipei, incomeMonth: () => 60000 });
    expect(r.outcomes[0]!.success).toEqual({ player: false, real: false });
    expect(lifeStateAt(character, r.timelines.player, quarterAt(9)).carePlace).toBeUndefined();
  });
});
