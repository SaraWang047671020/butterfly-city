// night-ghosts task 7.2: the NightController and the night record. The controller reads the game session and the real
// run and never changes them; Missions are offered by day, at most 2 open; a Deadline passed unmet adds Mission_Ghosts
// that night and shortens the next day; Investigations unlock step by step at night; the Heritage_Plan only after one;
// the record survives a reload and a malformed record is cleaned.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateScenes, type MissionConfig, type MissionTable } from '../../src/data/night-loader.ts';
import type { GameSession } from '../../src/game/core/session.ts';
import { NightController, type NightState, type NightStorePort } from '../../src/game/night/controller.ts';
import { MAX_OPEN } from '../../src/game/night/missions.ts';
import { DEFAULT_LENGTH, PENALTY_PER_GROUP } from '../../src/game/night/timer.ts';
import { quarterAt, quarterIndex } from '../../src/simulation/quarter.ts';
import { NIGHT_KEY, readNight, writeNight } from '../../src/save/night-store.ts';
import type { QuarterKey } from '../../src/types/data-files.ts';
import type { SimState } from '../../src/types/simulation.ts';

const ROOT = resolve(import.meta.dirname, '..', '..');
const json = (p: string) => JSON.parse(readFileSync(resolve(ROOT, p), 'utf8')) as Record<string, unknown>;
const ALL = (json('public/data/districts.json') as { districts: { code: string; city: string }[] }).districts;
const SCENES = (() => {
  const r = validateScenes(json('data/config/scenes.json'), new Set(ALL.map((d) => d.code)));
  if (!r.ok) throw new Error(r.error);
  return r.value;
})();

const DISTRICTS = [
  { code: '63000070', city: 'Taipei' },
  { code: '63000050', city: 'Taipei' },
  { code: '65000010', city: 'New Taipei' },
];
const CONFIG: MissionConfig = {
  budgetShare: 0.015,
  targetShares: { easy: 0.4, hard: 0.7 },
  toolShare: 0.1,
  types: [
    { id: 'fewerAbove', outcome: 'ghostPersons', area: 'district', deadlineQuarters: 6, step: 10, unit: 'persons', better: 'lower', sources: ['h'] },
    { id: 'rentBurden', outcome: 'rentBurden', area: 'district', deadlineQuarters: 8, step: 0.01, unit: 'pp', better: 'lower', sources: ['h'] },
    { id: 'livingCost', outcome: 'livingCostBurden', area: 'district', deadlineQuarters: 4, step: 0.01, unit: 'pp', better: 'lower', sources: ['h'] },
    { id: 'metroRiders', outcome: 'mrtEntries', area: 'city', deadlineQuarters: 4, step: 0.1, unit: '%', better: 'higher', sources: ['h'] },
  ],
  probes: [],
};
function tableOf(): MissionTable {
  const entries: Record<string, Record<string, Record<string, unknown>>> = {};
  for (const t of CONFIG.types) {
    for (const area of t.area === 'city' ? ['Taipei', 'New Taipei'] : DISTRICTS.map((d) => d.code)) {
      for (let q = 0; q + t.deadlineQuarters - 1 <= 43; q += 1) {
        ((entries[t.id] ??= {})[area] ??= {})[String(q)] = { best: 1, easy: 0.4, hard: 0.7, probe: 'x.y', tools: ['elderCare'] };
      }
    }
  }
  return { schemaVersion: 1, entries: entries as MissionTable['entries'], probes: [], runs: 0 };
}
const TABLE = tableOf();

/** A Sim_State of quarter `q`: every district at the same values, ghost count from `ghosts`. */
function state(q: QuarterKey, v: { rentBurden?: number; livingCostBurden?: number; mrtEntries?: number; ghosts?: number } = {}): SimState {
  const per = (x: number) => Object.fromEntries(DISTRICTS.map((d) => [d.code, x]));
  return {
    quarter: q,
    indicators: [],
    values: { rentBurden: per(v.rentBurden ?? 30), livingCostBurden: per(v.livingCostBurden ?? 6), mrtEntries: per(v.mrtEntries ?? 1000), ghostCount: per(v.ghosts ?? 2) },
    causes: {},
  } as unknown as SimState;
}
const REAL = Array.from({ length: 44 }, (_, i) => state(quarterAt(i)));

interface Game {
  session: Readonly<GameSession> | null;
  listeners: (() => void)[];
}
/** A game whose quarters 0 .. last are computed with `player(q)`; the Planning_Quarter is the next one. */
function at(g: Game, last: number, player: (q: QuarterKey) => SimState = (q) => state(q)): void {
  const central = Array.from({ length: last + 1 }, (_, i) => player(quarterAt(i)));
  g.session = { next: last + 1 > 43 ? 'complete' : quarterAt(last + 1), computed: last < 0 ? null : { central } } as unknown as GameSession;
  for (const l of g.listeners) l();
}
function memory(): NightStorePort & { record: unknown } {
  const m = {
    record: null as unknown,
    read: () => (m.record === null ? null : (JSON.parse(JSON.stringify(m.record)) as ReturnType<NightStorePort['read']>)),
    write: (s: NightState & { schemaVersion: 1 }) => {
      m.record = JSON.parse(JSON.stringify(s));
      return true;
    },
  };
  return m;
}
function setup(store = memory()) {
  const g: Game = { session: null, listeners: [] };
  at(g, -1);
  const ctl = new NightController({
    config: CONFIG,
    table: TABLE,
    scenes: SCENES,
    districts: DISTRICTS,
    session: () => g.session,
    realStates: () => REAL,
    ghostSize: 1000,
    store,
    subscribeGame: (fn) => {
      g.listeners.push(fn);
      return () => undefined;
    },
    newSeed: () => 7,
  });
  return { g, ctl, store };
}

describe('NightController: offers and Missions (task 7.2, Requirement 4)', () => {
  it('offers 3 Missions by day, accepts one, and offers no more that day', () => {
    const { ctl, store } = setup();
    const offer = ctl.offer();
    expect(offer).toHaveLength(3);
    expect(ctl.accept(offer[1]!.id)).toEqual({ ok: true });
    expect(ctl.view().open.map((v) => v.mission.id)).toEqual([offer[1]!.id]);
    expect(ctl.offer()).toEqual([]);
    expect((store.record as NightState).missions).toHaveLength(1);
    expect(ctl.accept('nonsense')).toMatchObject({ ok: false });
  });

  it('declining ends the offer for the day; the next day offers again', () => {
    const { g, ctl } = setup();
    expect(ctl.decline()).toEqual({ ok: true });
    expect(ctl.offer()).toEqual([]);
    at(g, 0);
    expect(ctl.offer()).toHaveLength(3);
  });

  it('never more than 2 open Missions, whatever the player does', () => {
    const { g, ctl } = setup();
    let full = 0;
    for (let i = 0; i < 12; i += 1) {
      const o = ctl.offer();
      if (o.length > 0) ctl.accept(o[0]!.id);
      const open = ctl.view().open.length;
      expect(open).toBeLessThanOrEqual(MAX_OPEN);
      if (open === MAX_OPEN) {
        full += 1;
        expect(ctl.offer()).toEqual([]);
      }
      at(g, i);
    }
    expect(full).toBeGreaterThan(0);
  });

  it('a Mission is met in the first computed quarter that reaches its target', () => {
    const { g, ctl } = setup();
    const m = ctl.offer().find((x) => x.type === 'rentBurden') ?? ctl.offer()[0]!;
    ctl.accept(m.id);
    // Player rent burden 1 point lower than real from 2015Q3 on: player − real in the better direction = +1.
    at(g, 3, (q) => state(q, quarterIndex(q) >= 2 ? { rentBurden: 29, livingCostBurden: 5, mrtEntries: 1100, ghosts: 2 } : {}));
    const done = ctl.view().closed.find((v) => v.mission.id === m.id);
    if (m.type !== 'fewerAbove') expect(done?.status).toMatchObject({ state: 'met', quarter: '2015Q3' });
  });
});

describe('NightController: the night (task 7.2, Requirement 5)', () => {
  it('a Deadline passed unmet brings Mission_Ghosts that night and a shorter next day', () => {
    const { g, ctl } = setup();
    const m = ctl.offer().find((x) => x.type === 'livingCost' && x.area !== 'Taipei')!;
    ctl.accept(m.id);
    at(g, quarterIndex(m.deadline));
    expect(ctl.startNight(m.deadline)).toEqual({ ok: true });
    const v = ctl.view();
    expect(v.phase).toBe('night');
    expect(v.failed.map((x) => x.id)).toEqual([m.id]);
    expect(v.missionGhosts).toEqual([{ district: m.area, count: 3 }]);
    expect(v.offer).toEqual([]);
    const timer = ctl.startDay();
    expect(timer.length).toBe(DEFAULT_LENGTH - PENALTY_PER_GROUP);
    expect(ctl.view().phase).toBe('day');
  });

  it('a night needs a computed quarter; the timer settings are kept and checked', () => {
    const { ctl } = setup();
    expect(ctl.startNight('2016Q1')).toMatchObject({ ok: false });
    expect(ctl.setTimer({ length: 480, off: true })).toEqual({ ok: true });
    expect(ctl.setTimer({ length: 1, off: false })).toMatchObject({ ok: false });
    expect(ctl.startDay()).toMatchObject({ length: 480, off: true });
  });
});

describe('NightController: Investigations and the Heritage_Plan (task 7.2, Requirements 8, 9)', () => {
  it('unlocks the steps one by one at night, and allows the Heritage_Plan only at the end', () => {
    const { g, ctl } = setup();
    expect(ctl.findStep('1.11', 0)).toMatchObject({ ok: false, reason: 'not-night' });
    at(g, 0);
    ctl.startNight('2015Q1');
    expect(ctl.findStep('1.11', 1)).toMatchObject({ ok: false, reason: 'not-next' });
    expect(ctl.addToHeritage('1.11')).toMatchObject({ ok: false, reason: 'incomplete' });
    for (let i = 0; i < 3; i += 1) expect(ctl.findStep('1.11', i)).toEqual({ ok: true });
    expect(ctl.addToHeritage('1.11')).toEqual({ ok: true });
    expect(ctl.view().heritage).toEqual(['1.11']);
    expect(ctl.findStep('5.2', 0)).toMatchObject({ ok: false, reason: 'no-investigation' });
    expect(ctl.findStep('3.7', 0)).toMatchObject({ ok: false, reason: 'no-investigation' });
    expect(ctl.addToHeritage('5.2')).toMatchObject({ ok: false });
    ctl.markSeen('1.11');
    ctl.markSeen('nowhere');
    expect(ctl.view().seen).toEqual(['1.11']);
  });
});

describe('NightController: storage and the session (task 7.2)', () => {
  it('restores the record after a reload and cleans a malformed one', () => {
    const a = setup();
    const o = a.ctl.offer()[0]!;
    a.ctl.accept(o.id);
    const b = setup(a.store);
    expect(b.ctl.view().open.map((v) => v.mission.id)).toEqual([o.id]);
    const bad = memory();
    bad.record = {
      schemaVersion: 1,
      seed: 3,
      phase: 'day',
      night: 'never',
      missions: [{ id: 1 }, o],
      declined: ['x'],
      investigations: { '1.11': 99, nowhere: 1 },
      heritage: ['1.11'],
      seen: ['5.2', 'nowhere'],
      timer: { length: 7, off: false },
    };
    const v = setup(bad).ctl.view();
    expect(v.open.map((x) => x.mission.id)).toEqual([o.id]);
    expect(v.investigations).toEqual({});
    expect(v.heritage).toEqual([]);
    expect(v.seen).toEqual(['5.2']);
    expect(v.timer.length).toBe(DEFAULT_LENGTH);
  });

  it('never changes the game session or the real run (deep-frozen)', () => {
    const freeze = <T>(o: T): T => {
      if (o !== null && typeof o === 'object' && !Object.isFrozen(o)) {
        Object.freeze(o);
        for (const v of Object.values(o as object)) freeze(v);
      }
      return o;
    };
    const { g, ctl } = setup();
    freeze(REAL);
    at(g, 4);
    const before = JSON.stringify(g.session);
    freeze(g.session);
    expect(() => {
      const o = ctl.offer();
      ctl.accept(o[0]!.id);
      ctl.startNight('2015Q4');
      ctl.findStep('4.3', 0);
      ctl.startDay();
      ctl.view();
    }).not.toThrow();
    expect(JSON.stringify(g.session)).toBe(before);
  });

  it('night-store reads only a valid record of version 1', () => {
    const items = new Map<string, string>();
    const port = { getItem: (k: string) => items.get(k) ?? null, setItem: (k: string, v: string) => void items.set(k, v) };
    expect(readNight(port)).toBeNull();
    const rec = { schemaVersion: 1 as const, seed: 1, phase: 'day' as const, night: null, missions: [], declined: [], investigations: {}, heritage: [], seen: [], timer: { length: 300, off: false } };
    expect(writeNight(port, rec)).toBe(true);
    expect(readNight(port)).toEqual(rec);
    items.set(NIGHT_KEY, JSON.stringify({ ...rec, schemaVersion: 2 }));
    expect(readNight(port)).toBeNull();
    items.set(NIGHT_KEY, '{oops');
    expect(readNight(port)).toBeNull();
    expect(readNight(null)).toBeNull();
  });
});
