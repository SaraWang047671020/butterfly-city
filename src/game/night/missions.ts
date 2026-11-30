// Outcome Missions (night-ghosts revision 2, Requirement 4, design "Missions"). Pure.
// A Mission names an Outcome in a place, a target and a Deadline; never a tool field or a setting (4.2). Targets come
// from the Mission_Table measured with the Engine (task 3). At most 2 Missions are open; an offer of 3 is made at the
// start of a day WHEN fewer than 2 are open, and the player may accept one or decline. The status of an accepted Mission
// (open, met, not met) is a pure function of the Mission and the computed results, so it never needs storing and
// never changes an Engine input or result (4.7).
import { quarterAt, quarterIndex } from '../../simulation/quarter.ts';
import type { QuarterKey } from '../../types/data-files.ts';
import type { MissionConfig, MissionTable, MissionType } from '../../data/night-loader.ts';
import { hashSeed, mulberry32 } from '../random.ts';

export const MAX_OPEN = 2;
export const OFFER_SIZE = 3;

export type MissionTypeId = 'fewerAbove' | 'rentBurden' | 'livingCost' | 'metroRiders';

/** A ghost that can ask for Missions: a Kind A or B scene, with the theme it speaks about. */
export interface GiverScene {
  readonly scene: string;
  readonly kind: 'A' | 'B';
  readonly district: string;
  readonly city: string;
  readonly theme: 'rent' | 'transit';
}

/** Who asks (Requirement 4.4): never Kind C or a Memorial_Point. Citizens ask through their talks (task 5). */
export type Giver =
  | { readonly kind: 'model'; readonly district: string }
  | { readonly kind: 'A' | 'B'; readonly scene: string }
  | { readonly kind: 'citizen'; readonly persona: string };

export interface Mission {
  readonly id: string;
  readonly type: MissionTypeId;
  /** A District_Code, or a city name for a city type. */
  readonly area: string;
  /** The quarter the Mission was offered and accepted (the Planning_Quarter of that day). */
  readonly accepted: QuarterKey;
  /** The last quarter in which it can be met. */
  readonly deadline: QuarterKey;
  /** In the unit of the type, as a difference from real history in the better direction (always positive). */
  readonly target: number;
  readonly difficulty: 'easy' | 'hard';
  /** Policy_Tool ids whose Causes move this Outcome here (shown as names only, never a field or a setting). */
  readonly tools: readonly string[];
  readonly giver: Giver;
}

/** What Missions read from the game. */
export interface MissionWorld {
  readonly districts: readonly { readonly code: string; readonly city: string }[];
  readonly givers: readonly GiverScene[];
  /** Computed quarters, oldest first. */
  readonly computed: readonly QuarterKey[];
  /** The Outcome of a type in an area in a computed quarter: player − real in the better direction; null when missing. */
  outcome(type: MissionTypeId, area: string, quarter: QuarterKey): number | null;
}

export type MissionStatus =
  | { readonly state: 'open'; readonly value: number | null; readonly quartersLeft: number }
  | { readonly state: 'met'; readonly quarter: QuarterKey; readonly value: number }
  | { readonly state: 'notMet'; readonly quarter: QuarterKey; readonly value: number | null };

const typeOf = (config: MissionConfig, id: MissionTypeId): MissionType | undefined => config.types.find((t) => t.id === id);

/**
 * The status of an accepted Mission after the computed quarters (Requirement 4.5): met in the first computed quarter
 * from its acceptance to its Deadline whose Outcome reaches the target; not met WHEN the Deadline is computed without it;
 * open otherwise, with the latest value and the quarters left.
 */
export function missionStatus(m: Mission, w: MissionWorld): MissionStatus {
  const from = quarterIndex(m.accepted);
  const to = quarterIndex(m.deadline);
  let latest: number | null = null;
  for (const q of w.computed) {
    const qi = quarterIndex(q);
    if (qi < from || qi > to) continue;
    const v = w.outcome(m.type, m.area, q);
    latest = v;
    if (v !== null && v >= m.target - 1e-9) return { state: 'met', quarter: q, value: v };
  }
  if (w.computed.some((q) => quarterIndex(q) === to)) return { state: 'notMet', quarter: m.deadline, value: latest };
  const last = w.computed.length === 0 ? from - 1 : quarterIndex(w.computed[w.computed.length - 1]!);
  return { state: 'open', value: latest, quartersLeft: to - Math.max(from - 1, last) };
}

/** The accepted Missions still open. */
export const openMissions = (accepted: readonly Mission[], w: MissionWorld): Mission[] =>
  accepted.filter((m) => missionStatus(m, w).state === 'open');

/** Whether a Mission may be accepted now: fewer than 2 open and not the same type and area as an open one. */
export function canAccept(m: Mission, accepted: readonly Mission[], w: MissionWorld): boolean {
  const open = openMissions(accepted, w);
  return open.length < MAX_OPEN && !open.some((o) => o.type === m.type && o.area === m.area) && !accepted.some((a) => a.id === m.id);
}

function giverFor(w: MissionWorld, type: MissionTypeId, area: string, rand: () => number): Giver {
  if (type === 'metroRiders') {
    const inCity = w.givers.filter((g) => g.theme === 'transit' && g.city === area);
    const pool = inCity.length > 0 ? inCity : w.givers.filter((g) => g.theme === 'transit');
    if (pool.length > 0) {
      const g = pool[Math.floor(rand() * pool.length)]!;
      return { kind: g.kind, scene: g.scene };
    }
    return { kind: 'model', district: w.districts.find((d) => d.city === area)?.code ?? area };
  }
  // fewerAbove and rentBurden: a Kind B ghost of the district half of the time; livingCost: a Model_Ghost.
  const b = type === 'livingCost' ? [] : w.givers.filter((g) => g.kind === 'B' && g.district === area);
  if (b.length > 0 && rand() < 0.5) {
    const g = b[Math.floor(rand() * b.length)]!;
    return { kind: g.kind, scene: g.scene };
  }
  return { kind: 'model', district: area };
}

/** A Mission of a type in an area accepted in quarter `q`, or null WHEN the table has no target there. */
export function missionAt(
  config: MissionConfig,
  table: MissionTable,
  type: MissionTypeId,
  area: string,
  q: QuarterKey,
  difficulty: 'easy' | 'hard',
  giver: Giver,
): Mission | null {
  const t = typeOf(config, type);
  const qi = quarterIndex(q);
  const e = table.entries[type]?.[area]?.[String(qi)];
  if (t === undefined || e === undefined) return null;
  return {
    id: `${type}:${area}:${q}`,
    type,
    area,
    accepted: q,
    deadline: quarterAt(qi + t.deadlineQuarters - 1),
    target: difficulty === 'easy' ? e.easy : e.hard,
    difficulty,
    tools: e.tools,
    giver,
  };
}

/**
 * The Mission_Offer of the day starting in `q` (Requirement 4.4): none WHEN 2 Missions are open; otherwise up to 3
 * Missions of at least two types (when two have a target), the first easy and the others hard, from areas with a
 * target, none of the same type and area as an open Mission. Seeded by the seed and the quarter.
 */
export function missionOffer(config: MissionConfig, table: MissionTable, w: MissionWorld, accepted: readonly Mission[], seed: number, q: QuarterKey): Mission[] {
  const open = openMissions(accepted, w);
  if (open.length >= MAX_OPEN) return [];
  const rand = mulberry32(hashSeed(`${seed}:missions:${q}`));
  const qi = String(quarterIndex(q));
  const areasOf = (type: MissionTypeId): string[] =>
    Object.keys(table.entries[type] ?? {})
      .filter((a) => table.entries[type]?.[a]?.[qi] !== undefined && !open.some((o) => o.type === type && o.area === a))
      .sort();
  const types = (config.types.map((t) => t.id) as MissionTypeId[]).filter((t) => areasOf(t).length > 0);
  if (types.length === 0) return [];
  // Shuffle the types (Fisher-Yates with the seeded generator); the first two differ, the third is any type.
  const order = [...types];
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  const picks: MissionTypeId[] = [order[0]!, order[1 % order.length]!, order[Math.floor(rand() * order.length)]!];
  const out: Mission[] = [];
  picks.forEach((type, k) => {
    const areas = areasOf(type).filter((a) => !out.some((m) => m.type === type && m.area === a));
    if (areas.length === 0) return;
    const area = areas[Math.floor(rand() * areas.length)]!;
    const m = missionAt(config, table, type, area, q, k === 0 ? 'easy' : 'hard', giverFor(w, type, area, rand));
    if (m !== null) out.push(m);
  });
  return out.slice(0, OFFER_SIZE);
}

/** The Missions whose Deadline passed unmet in quarter `q` (their Mission_Ghosts come that night). */
export function failedIn(accepted: readonly Mission[], w: MissionWorld, q: QuarterKey): Mission[] {
  return accepted.filter((m) => {
    const s = missionStatus(m, w);
    return s.state === 'notMet' && s.quarter === q;
  });
}
