// NightController (night-ghosts task 7.2, design "Modules"): the day and the night of a quarter next to the
// Game_Controller. It keeps the phase, the accepted Missions (open and closed), the declined offers, the
// Investigations, the Heritage_Plan, the scenes seen at night and the Day_Timer settings in the night record
// (src/save/night-store.ts through main.ts). Like the LifeController it reads the game session and never changes it,
// an Engine input or the Save: Mission statuses are pure functions of the computed results (Requirement 4.7).
import type { MissionConfig, MissionTable, SceneFile } from '../../data/night-loader.ts';
import { quarterIndex } from '../../simulation/quarter.ts';
import type { QuarterKey } from '../../types/data-files.ts';
import type { SimState } from '../../types/simulation.ts';
import type { GameSession } from '../core/session.ts';
import { citizenRequest, type CitizenRef } from './citizens.ts';
import { canAccept, failedIn, missionOffer, missionStatus, type GiverScene, type Mission, type MissionStatus, type MissionTypeId, type MissionWorld } from './missions.ts';
import { missionGhosts, nextDay, nightOf, type DistrictNight, type MissionGhost } from './night.ts';
import { response } from './outcomes.ts';
import { canAddToHeritage, type SceneSteps } from './scenes.ts';
import { DEFAULT_LENGTH, LENGTHS, type DayTimer } from './timer.ts';

/** The night record as the controller writes it (the store checks only its shape). */
export interface NightState {
  readonly seed: number;
  readonly phase: 'day' | 'night';
  readonly night: QuarterKey | null;
  readonly missions: readonly Mission[];
  readonly declined: readonly QuarterKey[];
  readonly investigations: Readonly<Record<string, number>>;
  readonly heritage: readonly string[];
  readonly seen: readonly string[];
  readonly timer: { readonly length: number; readonly off: boolean };
}

export interface NightStorePort {
  read(): (Omit<NightState, 'missions' | 'night' | 'declined'> & { readonly missions: readonly unknown[]; readonly night: string | null; readonly declined: readonly string[] }) | null;
  write(state: NightState & { readonly schemaVersion: 1 }): boolean;
}

export interface NightControllerDeps {
  readonly config: MissionConfig;
  readonly table: MissionTable;
  readonly scenes: SceneFile;
  /** District codes and their cities. */
  readonly districts: readonly { readonly code: string; readonly city: string }[];
  readonly session: () => Readonly<GameSession> | null;
  /** Central Sim_States of the real track (zero difference), by quarter index; null when the run failed. */
  readonly realStates: () => readonly SimState[] | null;
  /** Persons per ghost (`ghost.size`). */
  readonly ghostSize: number;
  readonly store: NightStorePort;
  readonly subscribeGame: (listener: () => void) => () => void;
  readonly newSeed?: () => number;
  /** Model_Ghosts shown in a district at night (the City_View figures); default: the ghost count of the state. */
  readonly modelGhosts?: (district: string) => number;
}

export interface MissionView {
  readonly mission: Mission;
  readonly status: MissionStatus;
}

export interface NightView {
  readonly phase: 'day' | 'night';
  /** The Planning_Quarter by day; the quarter of the night at night. Null before a game or after 2025Q4 by day. */
  readonly quarter: QuarterKey | null;
  /** Today's offer (empty at night, when 2 are open, when declined today or when nothing has a target). */
  readonly offer: readonly Mission[];
  readonly open: readonly MissionView[];
  readonly closed: readonly MissionView[];
  /** At night: the Missions whose Deadline passed unmet in this quarter, their Mission_Ghosts and every district. */
  readonly failed: readonly Mission[];
  readonly missionGhosts: readonly MissionGhost[];
  readonly districts: readonly DistrictNight[];
  readonly investigations: Readonly<Record<string, number>>;
  readonly heritage: readonly string[];
  readonly seen: readonly string[];
  readonly timer: { readonly length: number; readonly off: boolean };
}

export type NightResult = { readonly ok: true } | { readonly ok: false; readonly reason: string };

const QUARTER = /^20(1[5-9]|2[0-5])Q[1-4]$/;
const fresh = (seed: number): NightState => ({
  seed,
  phase: 'day',
  night: null,
  missions: [],
  declined: [],
  investigations: {},
  heritage: [],
  seen: [],
  timer: { length: DEFAULT_LENGTH, off: false },
});

export class NightController {
  private state: NightState;
  private readonly deps: NightControllerDeps;
  private readonly listeners = new Set<(view: NightView) => void>();
  private readonly steps: ReadonlyMap<string, SceneSteps>;
  private readonly givers: readonly GiverScene[];

  constructor(deps: NightControllerDeps) {
    this.deps = deps;
    this.steps = new Map(
      deps.scenes.scenes.map((s) => [s.id, { id: s.id, kind: s.kind, steps: 'steps' in s ? s.steps.map((_, i) => String(i)) : [] }]),
    );
    this.givers = deps.scenes.scenes.flatMap((s): GiverScene[] => {
      if (s.kind === 'B') return [{ scene: s.id, kind: 'B', district: s.district, city: s.city, theme: 'rent' }];
      if (s.kind === 'A' && s.ghost.theme === 'transit') return [{ scene: s.id, kind: 'A', district: s.district, city: s.city, theme: 'transit' }];
      return [];
    });
    this.state = this.restore(deps.store.read()) ?? fresh(this.newSeed());
    deps.subscribeGame(() => this.publish());
  }

  /** The seed of this game's offers and lines. */
  get seed(): number {
    return this.state.seed;
  }

  private newSeed(): number {
    return (this.deps.newSeed ?? (() => Math.floor(Math.random() * 2 ** 31)))();
  }

  /** The stored record with every field checked against the files; unknown scenes and malformed Missions are dropped. */
  private restore(r: ReturnType<NightStorePort['read']>): NightState | null {
    if (r === null) return null;
    const known = (id: string) => this.steps.has(id);
    const missions = r.missions.filter((m): m is Mission => {
      if (typeof m !== 'object' || m === null) return false;
      const x = m as Record<string, unknown>;
      return (
        typeof x['id'] === 'string' &&
        this.deps.config.types.some((t) => t.id === x['type']) &&
        typeof x['area'] === 'string' &&
        QUARTER.test(String(x['accepted'])) &&
        QUARTER.test(String(x['deadline'])) &&
        typeof x['target'] === 'number' &&
        Array.isArray(x['tools']) &&
        typeof x['giver'] === 'object'
      );
    });
    const investigations = Object.fromEntries(
      Object.entries(r.investigations).filter(([id, n]) => known(id) && n <= (this.steps.get(id)?.steps.length ?? 0)),
    );
    return {
      seed: r.seed,
      phase: r.phase,
      night: r.night !== null && QUARTER.test(r.night) ? (r.night as QuarterKey) : null,
      missions,
      declined: r.declined.filter((q): q is QuarterKey => QUARTER.test(q)),
      investigations,
      heritage: r.heritage.filter((id) => known(id) && canAddToHeritage(this.steps.get(id)!, { found: this.steps.get(id)!.steps.slice(0, investigations[id] ?? 0) })),
      seen: r.seen.filter(known),
      timer: { length: (LENGTHS as readonly number[]).includes(r.timer.length) ? r.timer.length : DEFAULT_LENGTH, off: r.timer.off },
    };
  }

  private save(next: NightState): void {
    this.state = next;
    this.deps.store.write({ schemaVersion: 1, ...next });
    this.publish();
  }

  subscribe(listener: (view: NightView) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private publish(): void {
    const v = this.view();
    for (const l of this.listeners) l(v);
  }

  /** What the Missions read from the game: the computed quarters and the Outcome of player minus real. */
  world(): MissionWorld {
    const s = this.deps.session();
    const central = s?.computed?.central ?? [];
    const real = central.length > 0 ? this.deps.realStates() : null;
    const byQuarter = new Map(central.map((st) => [st.quarter, st]));
    const districtsOf = (city: string) => this.deps.districts.filter((d) => d.city === city).map((d) => d.code);
    return {
      districts: this.deps.districts,
      givers: this.givers,
      computed: real === null ? [] : central.map((st) => st.quarter),
      outcome: (type: MissionTypeId, area: string, q: QuarterKey) => {
        const p = byQuarter.get(q);
        const r = real?.[quarterIndex(q)];
        const t = this.deps.config.types.find((x) => x.id === type);
        if (p === undefined || r === undefined || t === undefined) return null;
        const v = response(t, area, p, r, districtsOf, this.deps.ghostSize);
        return Number.isFinite(v) ? v : null;
      },
    };
  }

  private planning(): QuarterKey | null {
    const next = this.deps.session()?.next;
    return next === undefined || next === 'complete' ? null : next;
  }

  /** The Missions offered today, before the player accepts one or declines. */
  offer(): Mission[] {
    const q = this.planning();
    if (this.state.phase !== 'day' || q === null || this.state.declined.includes(q)) return [];
    const w = this.world();
    // One accepted Mission per day from the offer.
    if (this.state.missions.some((m) => m.accepted === q && m.giver.kind !== 'citizen')) return [];
    return missionOffer(this.deps.config, this.deps.table, w, this.state.missions, this.state.seed, q);
  }

  /** Accepts a Mission of today's offer (Requirement 4.4). */
  accept(id: string): NightResult {
    const m = this.offer().find((x) => x.id === id);
    if (m === undefined) return { ok: false, reason: 'not-offered' };
    if (!canAccept(m, this.state.missions, this.world())) return { ok: false, reason: 'full' };
    this.save({ ...this.state, missions: [...this.state.missions, m] });
    return { ok: true };
  }

  /** Declines today's offer; no new offer until the next day. */
  decline(): NightResult {
    const q = this.planning();
    if (q === null || this.state.phase !== 'day') return { ok: false, reason: 'not-day' };
    if (!this.state.declined.includes(q)) this.save({ ...this.state, declined: [...this.state.declined, q] });
    return { ok: true };
  }

  /** The Mission a Citizen asks for today (Requirement 10A.3), or null. */
  citizenMission(c: CitizenRef): Mission | null {
    const q = this.planning();
    if (q === null || this.state.phase !== 'day') return null;
    return citizenRequest(this.deps.config, this.deps.table, c, this.state.missions, this.world(), q);
  }

  /** Accepts a Citizen's request; it counts toward the 2 open Missions like any other. */
  acceptCitizen(c: CitizenRef): NightResult {
    const m = this.citizenMission(c);
    if (m === null) return { ok: false, reason: 'none' };
    this.save({ ...this.state, missions: [...this.state.missions, m] });
    return { ok: true };
  }

  /** The night after a computed quarter (the UI calls it when Next quarter has computed `q`). */
  startNight(q: QuarterKey): NightResult {
    const computed = this.deps.session()?.computed?.central.some((s) => s.quarter === q) ?? false;
    if (!computed) return { ok: false, reason: 'not-computed' };
    this.save({ ...this.state, phase: 'night', night: q });
    return { ok: true };
  }

  /** "Start the day": the next Day_Timer, shortened by each Mission that failed that night (Requirement 5.5). */
  startDay(): DayTimer {
    const failed = this.state.night === null ? [] : failedIn(this.state.missions, this.world(), this.state.night);
    const t = nextDay(this.state.timer.length, failed, this.state.timer.off);
    this.save({ ...this.state, phase: 'day', night: null });
    return t;
  }

  /** Finds the next Investigation step of a Kind B or C place (only the next one counts). */
  findStep(scene: string, step: number): NightResult {
    const s = this.steps.get(scene);
    const found = this.state.investigations[scene] ?? 0;
    if (s === undefined || s.steps.length === 0) return { ok: false, reason: 'no-investigation' };
    if (this.state.phase !== 'night') return { ok: false, reason: 'not-night' };
    if (step !== found || step >= s.steps.length) return { ok: false, reason: 'not-next' };
    this.save({ ...this.state, investigations: { ...this.state.investigations, [scene]: found + 1 } });
    return { ok: true };
  }

  /** Adds a place to the Heritage_Plan at the end of its Investigation (Requirement 9.3). */
  addToHeritage(scene: string): NightResult {
    const s = this.steps.get(scene);
    if (s === undefined) return { ok: false, reason: 'unknown' };
    if (!canAddToHeritage(s, { found: s.steps.slice(0, this.state.investigations[scene] ?? 0) })) return { ok: false, reason: 'incomplete' };
    if (!this.state.heritage.includes(scene)) this.save({ ...this.state, heritage: [...this.state.heritage, scene] });
    return { ok: true };
  }

  /** A place seen at night (its unreadable record joins the City_Archive). */
  markSeen(scene: string): void {
    if (this.steps.has(scene) && !this.state.seen.includes(scene)) this.save({ ...this.state, seen: [...this.state.seen, scene] });
  }

  /** Day_Timer settings: 3, 5 or 8 minutes, or off (stored in the browser). */
  setTimer(t: { readonly length: number; readonly off: boolean }): NightResult {
    if (!(LENGTHS as readonly number[]).includes(t.length)) return { ok: false, reason: 'length' };
    this.save({ ...this.state, timer: { length: t.length, off: t.off } });
    return { ok: true };
  }

  /** A new game: forgets the Missions, Investigations and Heritage_Plan; keeps the timer settings. */
  reset(): void {
    this.save({ ...fresh(this.newSeed()), timer: this.state.timer });
  }

  view(): NightView {
    const w = this.world();
    const statuses = this.state.missions.map((m) => ({ mission: m, status: missionStatus(m, w) }));
    const night = this.state.phase === 'night' ? this.state.night : null;
    const failed = night === null ? [] : failedIn(this.state.missions, w, night);
    const central = this.deps.session()?.computed?.central.find((s) => s.quarter === night);
    const model = this.deps.modelGhosts ?? ((d: string) => Number(central?.values['ghostCount']?.[d] ?? 0));
    const districtsOf = (city: string) => this.deps.districts.filter((d) => d.city === city).map((d) => d.code);
    const ghosts = night === null ? [] : missionGhosts(failed, districtsOf, model);
    return {
      phase: this.state.phase,
      quarter: night ?? this.planning(),
      offer: this.offer(),
      open: statuses.filter((v) => v.status.state === 'open'),
      closed: statuses.filter((v) => v.status.state !== 'open'),
      failed,
      missionGhosts: ghosts,
      districts: night === null ? [] : nightOf(this.deps.districts.map((d) => d.code), model, ghosts),
      investigations: this.state.investigations,
      heritage: this.state.heritage,
      seen: this.state.seen,
      timer: this.state.timer,
    };
  }
}
