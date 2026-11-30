// Personal_Ledger (life-story Requirement 4.1): the Character's monthly money in one quarter on one track. Pure.
// income − rent (after the rent subsidy, or at the social housing rent) − transport (the commuter pass after its
// subsidy, WHEN the Character buys one and a pass is sold) = money left. Later specs add lines (Requirement 4.6).
// more-policies (Requirement 8.1): transport is the single fares of the track WHEN the Character has no pass; childcare
// (a child under 2: the public or private fee minus the allowance) and care (a parent who needs care: the copayment
// with a service, else the cost of arranging care privately) are subtracted too.
import { quarterIndex } from '../../simulation/quarter.ts';
import type { QuarterKey } from '../../types/data-files.ts';
import { subsidyMultiplier, type ApplicationSupply, type City } from './applications.ts';
import { hasCareNeed, hasYoungChild, type LifeState } from './life-state.ts';
import type { CharacterNumbers } from './numbers.ts';

export interface LedgerInputs {
  readonly state: LifeState;
  readonly quarter: QuarterKey;
  /** Character_Numbers of the state on this track: income and the market rent of the home. */
  readonly numbers: CharacterNumbers;
  readonly city: City | null;
  readonly supply: ApplicationSupply;
  /** The track's rent subsidy amount per household of the city, TWD per month; null when missing. */
  readonly subsidyAmount: number | null;
  /** The track's commuter pass price minus its subsidy, TWD per month; null or 0 when no pass is sold. */
  readonly passNet: number | null;
  /** more-policies: the costs of the track; null when unknown (the lines are then null). */
  readonly costs?: LivingCosts | null;
}

/** Monthly costs of a track in the city and quarter (more-policies; Parameter_Table and the tracks' policy values). */
export interface LivingCosts {
  /** Childcare allowance of the track, TWD per child per month. */
  readonly allowance: number;
  readonly privateFee: number;
  readonly publicFee: number;
  /** Share of the care value a general household pays, and the track's city top-up in percentage points. */
  readonly copayShare: number;
  readonly topUp: number;
  readonly careValue: number;
  /** Cost of arranging care privately, TWD per month. */
  readonly carePrivate: number;
  /** A month of single fares of the track (rides per month × the track's fares). */
  readonly singleFares: number;
  /** Single rides a month behind `singleFares`. */
  readonly rides: number;
}

export interface PersonalLedger {
  readonly housing: LifeState['tenure'];
  readonly income: number | null;
  /** Market rent of the home (play-loop Requirement 3.1). */
  readonly marketRent: number | null;
  /** Rent subsidy received this month (0 without one). */
  readonly subsidy: number;
  /** Rent paid. */
  readonly rent: number | null;
  readonly rentBurden: number | null;
  /** The pass after its subsidy, or (more-policies) a month of single fares; null when unknown. */
  readonly transport: number | null;
  readonly transportKind: 'pass' | 'single' | null;
  /** more-policies: childcare paid (null without a child under 2) and care paid (null without a parent who needs care). */
  readonly childcare: number | null;
  readonly care: number | null;
  /** The costs the lines were computed from (the 「為什麼？」 texts); null when unknown. */
  readonly costs: LivingCosts | null;
  readonly left: number | null;
  readonly commuteMinutes: number | null;
}

/** Whether the household receives the rent subsidy in `quarter`. */
export const subsidyActive = (s: LifeState, quarter: QuarterKey): boolean =>
  s.tenure === 'renting' && s.subsidyUntil !== undefined && quarterIndex(quarter) <= quarterIndex(s.subsidyUntil);

export function personalLedger(i: LedgerInputs): PersonalLedger {
  const { state, numbers } = i;
  const market = numbers.rent;
  let rent: number | null;
  let subsidy = 0;
  if (state.tenure === 'family') rent = 0;
  else if (market === null) rent = null;
  else if (state.tenure === 'social') rent = market * (i.city === null ? 1 : i.supply.socialHousing.rentShare[i.city]);
  else if (state.tenure === 'sublease') rent = market * i.supply.sublease.rentShare;
  else {
    if (subsidyActive(state, i.quarter) && i.subsidyAmount !== null) {
      subsidy = Math.min(market, i.subsidyAmount * subsidyMultiplier(i.supply, state, i.quarter));
    }
    rent = market - subsidy;
  }
  const c = i.costs ?? null;
  const pass = state.pass === true && i.passNet !== null && i.passNet > 0 ? i.passNet : null;
  const transport = pass ?? (c === null ? null : c.singleFares);
  const transportKind = pass !== null ? 'pass' : transport === null ? null : 'single';
  const childcare =
    c === null || !hasYoungChild(state, i.quarter) ? null : Math.max(0, (state.childcarePlace === true ? c.publicFee : c.privateFee) - c.allowance);
  const care =
    c === null || !hasCareNeed(state) ? null : state.carePlace === true ? Math.max(0, c.copayShare - c.topUp / 100) * c.careValue : c.carePrivate;
  const income = numbers.income;
  const left = income === null || rent === null ? null : income - rent - (transport ?? 0) - (childcare ?? 0) - (care ?? 0);
  const rentBurden = income === null || income <= 0 || rent === null ? null : (rent / income) * 100;
  return {
    housing: state.tenure,
    income,
    marketRent: market,
    subsidy,
    rent,
    rentBurden,
    transport,
    transportKind,
    childcare,
    care,
    costs: c,
    left,
    commuteMinutes: numbers.commuteMinutes,
  };
}
