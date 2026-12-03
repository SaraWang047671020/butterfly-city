// MemoryController (city-memory task 4, design "Game layer"): the city's memory next to the Game_Controller. It reads the
// game session and the real run like the NightController and never changes them, an Engine input or the Save. It keeps
// in the browser only what the player did: the Anomalies opened, the Mystery_Line subject and steps found, the
// Truth_Choice and the districts made public. Everything else (records, Hidden_Costs, stages, the Core_Report) is
// computed from the Save and the results, with the Hidden_Costs cached per run.
import { MEMORY_STAGES, type MemoryConfig } from '../../data/memory-loader.ts';
import { quarterIndex } from '../../simulation/quarter.ts';
import type { QuarterKey } from '../../types/data-files.ts';
import type { SimState } from '../../types/simulation.ts';
import { realValue } from '../core/policy.ts';
import type { GameSession } from '../core/session.ts';
import { anomaliesOf, defensiveness, type DistrictAnomaly, type TruthOption } from './anomalies.ts';
import { coreReport, type CoreReport } from './core.ts';
import { hiddenCosts, type HiddenQuarter, type MemoryDistrict } from './hidden.ts';
import { MYSTERY_STEPS, mysterySubject, toolsFor, toolsReaching, TRUTH_OPTIONS } from './mystery.ts';
import { policyRecords, type PolicyRecord } from './records.ts';

export interface MemoryState {
  readonly seed: number;
  readonly opened: Readonly<Record<string, QuarterKey>>;
  readonly subject: string | null;
  readonly found: number;
  readonly choice: { readonly option: TruthOption; readonly quarter: QuarterKey; readonly district: string } | null;
  readonly publicDistricts: readonly string[];
}

export interface MemoryStorePort {
  read(): { readonly seed: number; readonly opened: Readonly<Record<string, string>>; readonly subject: string | null; readonly found: number; readonly choice: { readonly option: string; readonly quarter: string; readonly district: string } | null; readonly publicDistricts: readonly string[] } | null;
  write(state: MemoryState & { readonly schemaVersion: 1 }): boolean;
}

export interface MemoryControllerDeps {
  readonly config: MemoryConfig;
  readonly districts: readonly MemoryDistrict[];
  readonly session: () => Readonly<GameSession> | null;
  /** Central Sim_States of the real track by quarter index; null when the run failed. */
  readonly realStates: () => readonly SimState[] | null;
  readonly ghostSize: number;
  readonly store: MemoryStorePort;
  readonly subscribeGame: (listener: () => void) => () => void;
  readonly newSeed?: () => number;
}

export interface MemoryView {
  /** The last computed quarter, or null before any. */
  readonly quarter: QuarterKey | null;
  readonly records: readonly PolicyRecord[];
  readonly costs: readonly HiddenQuarter[];
  readonly anomalies: readonly DistrictAnomaly[];
  readonly defensiveness: 0 | 1 | 2 | 3;
  readonly core: CoreReport | null;
  readonly opened: Readonly<Record<string, QuarterKey>>;
  readonly mystery: {
    readonly subject: string | null;
    readonly found: number;
    readonly steps: number;
    readonly complete: boolean;
  };
  readonly choice: MemoryState['choice'];
  /** The tools a Truth_Choice would open, by option (empty for the other options). */
  readonly tools: Readonly<Record<TruthOption, readonly string[]>>;
  readonly publicDistricts: readonly string[];
}

export type MemoryResult = { readonly ok: true } | { readonly ok: false; readonly reason: string };

const QUARTER = /^20(1[5-9]|2[0-5])Q[1-4]$/;
/** Policy_Records per player run and Policy_Differences (screens read the view on every publish). */
const RECORDS = new WeakMap<readonly SimState[], { readonly diffs: unknown; readonly records: readonly PolicyRecord[] }>();
const fresh = (seed: number): MemoryState => ({ seed, opened: {}, subject: null, found: 0, choice: null, publicDistricts: [] });

export class MemoryController {
  private state: MemoryState;
  private readonly deps: MemoryControllerDeps;
  private readonly listeners = new Set<(view: MemoryView) => void>();
  private readonly codes: ReadonlySet<string>;

  constructor(deps: MemoryControllerDeps) {
    this.deps = deps;
    this.codes = new Set(deps.districts.map((d) => d.code));
    this.state = this.restore(deps.store.read()) ?? fresh(this.newSeed());
    deps.subscribeGame(() => this.publish());
  }

  get seed(): number {
    return this.state.seed;
  }

  private newSeed(): number {
    return (this.deps.newSeed ?? (() => Math.floor(Math.random() * 2 ** 31)))();
  }

  private restore(r: ReturnType<MemoryStorePort['read']>): MemoryState | null {
    if (r === null) return null;
    const opened = Object.fromEntries(Object.entries(r.opened).filter(([d, q]) => this.codes.has(d) && QUARTER.test(q))) as Record<string, QuarterKey>;
    const subject = r.subject !== null && this.codes.has(r.subject) ? r.subject : null;
    const found = subject === null ? 0 : Math.max(0, Math.min(MYSTERY_STEPS.length, r.found));
    const c = r.choice;
    const choice =
      c !== null && subject !== null && found === MYSTERY_STEPS.length && (TRUTH_OPTIONS as readonly string[]).includes(c.option) && QUARTER.test(c.quarter) && c.district === subject
        ? { option: c.option as TruthOption, quarter: c.quarter as QuarterKey, district: c.district }
        : null;
    return { seed: r.seed, opened, subject, found, choice, publicDistricts: r.publicDistricts.filter((d) => this.codes.has(d)) };
  }

  private save(next: MemoryState): void {
    this.state = next;
    this.deps.store.write({ schemaVersion: 1, ...next });
    this.publish();
  }

  subscribe(listener: (view: MemoryView) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private publish(): void {
    if (this.listeners.size === 0) return;
    const v = this.view();
    for (const l of this.listeners) l(v);
  }

  private runs(): { readonly player: readonly SimState[]; readonly real: readonly SimState[] } | null {
    const player = this.deps.session()?.computed?.central ?? [];
    if (player.length === 0) return null;
    const real = this.deps.realStates();
    return real === null ? null : { player, real };
  }

  view(): MemoryView {
    const s = this.deps.session();
    const r = this.runs();
    const none: Record<TruthOption, string[]> = { public: [], compensate: [], replan: [], internal: [], core: [] };
    if (s === null || r === null) {
      return {
        quarter: null,
        records: [],
        costs: [],
        anomalies: [],
        defensiveness: 0,
        core: null,
        opened: this.state.opened,
        mystery: { subject: null, found: 0, steps: MYSTERY_STEPS.length, complete: false },
        choice: this.state.choice,
        tools: none,
        publicDistricts: this.state.publicDistricts,
      };
    }
    const costs = hiddenCosts(r.player, r.real, this.deps.districts, this.deps.config, this.deps.ghostSize);
    const anomalies = anomaliesOf(costs, this.deps.districts.map((d) => d.code), this.deps.config);
    const last = costs.length === 0 ? null : costs[costs.length - 1]!.quarter;
    const choices = this.state.choice === null ? [] : [this.state.choice.option];
    const level = defensiveness(anomalies, this.state.opened, last, this.deps.config.ignoredAfter, choices);
    const subject = mysterySubject(anomalies, this.state.subject);
    const reaching = subject === null ? [] : toolsReaching(r.player[r.player.length - 1], subject);
    return {
      quarter: last,
      records: this.records(s, r.player, r.real, costs),
      costs,
      anomalies,
      defensiveness: level,
      core: coreReport(r.player, r.real, costs, anomalies, this.deps.districts, this.state.publicDistricts, level),
      opened: this.state.opened,
      mystery: { subject, found: subject === null ? 0 : this.state.found, steps: MYSTERY_STEPS.length, complete: subject !== null && this.state.found >= MYSTERY_STEPS.length },
      choice: this.state.choice,
      tools: Object.fromEntries(TRUTH_OPTIONS.map((o) => [o, toolsFor(o, reaching)])) as Record<TruthOption, string[]>,
      publicDistricts: this.state.publicDistricts,
    };
  }

  private records(s: Readonly<GameSession>, player: readonly SimState[], real: readonly SimState[], costs: readonly HiddenQuarter[]): readonly PolicyRecord[] {
    const hit = RECORDS.get(player);
    if (hit !== undefined && hit.diffs === s.diffs) return hit.records;
    const records = policyRecords(s.diffs, (tool, field, area, q) => realValue(s.realTrack, { tool: tool as never, field, area }, q), player, real, costs, this.deps.districts);
    RECORDS.set(player, { diffs: s.diffs, records });
    return records;
  }

  /** An Anomaly opened in the City_Archive (the first time counts for Defensiveness). */
  openAnomaly(district: string): MemoryResult {
    const v = this.view();
    if (v.quarter === null || !v.anomalies.some((a) => a.district === district)) return { ok: false, reason: 'no-anomaly' };
    if (this.state.opened[district] === undefined) this.save({ ...this.state, opened: { ...this.state.opened, [district]: v.quarter } });
    return { ok: true };
  }

  /** Finds the next step of the Mystery_Line (only the next one counts); the subject is fixed at the first step. */
  findStep(step: number): MemoryResult {
    const v = this.view();
    const subject = v.mystery.subject;
    if (subject === null) return { ok: false, reason: 'closed' };
    if (step !== this.state.found || step >= MYSTERY_STEPS.length) return { ok: false, reason: 'not-next' };
    this.save({ ...this.state, subject, found: this.state.found + 1 });
    return { ok: true };
  }

  /** The Truth_Choice at the end of the Mystery_Line; once per game. */
  choose(option: TruthOption): MemoryResult {
    const v = this.view();
    if (!v.mystery.complete || v.mystery.subject === null || v.quarter === null) return { ok: false, reason: 'incomplete' };
    if (this.state.choice !== null) return { ok: false, reason: 'chosen' };
    const district = v.mystery.subject;
    const publicDistricts = option === 'public' && !this.state.publicDistricts.includes(district) ? [...this.state.publicDistricts, district] : this.state.publicDistricts;
    this.save({ ...this.state, choice: { option, quarter: v.quarter, district }, publicDistricts });
    return { ok: true };
  }

  /** A new game forgets everything. */
  reset(): void {
    this.save(fresh(this.newSeed()));
  }
}

/** Whether a stage is at least another (for screens). */
export const stageAtLeast = (stage: string, min: string): boolean => MEMORY_STAGES.indexOf(stage as never) >= MEMORY_STAGES.indexOf(min as never);
export const quarterOrder = (a: QuarterKey, b: QuarterKey): number => quarterIndex(a) - quarterIndex(b);
