// Citizens and their Concerns (night-ghosts revision 2, Requirement 10A, design "Citizens"). Pure.
// Each Citizen has one Concern; its Outcome is read in the home district (rent, childcare, elder care) or the home city
// (commute) on the Player_Version against real history, through the same Outcomes as the Missions. The state (better,
// about the same, worse) chooses the Citizen_Line; a Citizen may ask for a Mission of its Concern's type in its area,
// which counts toward the 2 open Missions like any other. Lines are picked seeded, so the same game repeats them.
import type { MissionConfig, MissionTable } from '../../data/night-loader.ts';
import type { Concern } from '../../data/story-loader.ts';
import type { QuarterKey } from '../../types/data-files.ts';
import { hashSeed, mulberry32 } from '../random.ts';
import { canAccept, missionAt, type Mission, type MissionTypeId, type MissionWorld } from './missions.ts';

export type ConcernState = 'better' | 'same' | 'worse';

/** The Mission type that measures a Concern. */
export const CONCERN_TYPE: Readonly<Record<Concern, MissionTypeId>> = {
  rent: 'rentBurden',
  commute: 'metroRiders',
  childcare: 'livingCost',
  elderCare: 'livingCost',
};

/** What a Citizen needs here: its id, Concern and home district with its city. */
export interface CitizenRef {
  readonly id: string;
  readonly concern: Concern;
  readonly homeCode: string;
  readonly city: string;
}

/** The area of a Citizen's Concern: the home city for commute, else the home district. */
export const concernArea = (c: CitizenRef): string => (CONCERN_TYPE[c.concern] === 'metroRiders' ? c.city : c.homeCode);

/**
 * The state of a Citizen's Concern in a computed quarter: the Outcome (player − real, positive is better) against the
 * band of the Concern; null before any computed quarter or WHEN the Outcome is missing.
 */
export function concernState(
  c: CitizenRef,
  w: MissionWorld,
  quarter: QuarterKey,
  bands: Readonly<Record<Concern, number>>,
): { readonly state: ConcernState; readonly value: number } | null {
  if (!w.computed.includes(quarter)) return null;
  const v = w.outcome(CONCERN_TYPE[c.concern], concernArea(c), quarter);
  if (v === null || !Number.isFinite(v)) return null;
  const band = bands[c.concern];
  return { state: v >= band ? 'better' : v <= -band ? 'worse' : 'same', value: v };
}

/** One line of a list, seeded by the Citizen, the occasion and the quarter (the same game gives the same line). */
export function pickCitizenLine<T>(lines: readonly T[], seed: number, citizen: string, occasion: string, quarter: QuarterKey): T | null {
  if (lines.length === 0) return null;
  return lines[Math.floor(mulberry32(hashSeed(`${seed}:citizen:${citizen}:${occasion}:${quarter}`))() * lines.length)]!;
}

/**
 * The Mission a Citizen asks for in the day starting in `q` (Requirement 10A.3): the type of its Concern in its area,
 * easy, with the Citizen as giver; null WHEN the table has no target there or it cannot be accepted (2 open, or the
 * same type and area already open).
 */
export function citizenRequest(
  config: MissionConfig,
  table: MissionTable,
  c: CitizenRef,
  accepted: readonly Mission[],
  w: MissionWorld,
  q: QuarterKey,
): Mission | null {
  const m = missionAt(config, table, CONCERN_TYPE[c.concern], concernArea(c), q, 'easy', { kind: 'citizen', persona: c.id });
  return m !== null && canAccept(m, accepted, w) ? m : null;
}
