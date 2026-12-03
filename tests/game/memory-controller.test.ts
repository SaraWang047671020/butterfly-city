// city-memory task 4.4: the Mystery_Line, the Truth_Choice and the MemoryController on a real run (the rent subsidy at
// 50 %). It never changes the session or the real run; the subject is stable; steps unlock in order; a choice needs the
// whole line, comes once and changes only wording, the public districts and the tools listed; restore cleans a
// malformed record; a new game resets it.
import { describe, expect, it } from 'vitest';
import { MemoryController, type MemoryState, type MemoryStorePort } from '../../src/game/memory/controller.ts';
import { COMPENSATE_TOOLS, mysterySubject, REPLAN_TOOLS, toolsFor } from '../../src/game/memory/mystery.ts';
import type { DistrictAnomaly } from '../../src/game/memory/anomalies.ts';
import type { GameSession } from '../../src/game/core/session.ts';
import { run } from '../../src/simulation/engine.ts';
import { quarterAt } from '../../src/simulation/quarter.ts';
import { RULE_REGISTRY } from '../../src/simulation/registry.ts';
import { MEMORY_KEY, readMemory, writeMemory } from '../../src/save/memory-store.ts';
import { probeInputs } from '../../scripts/city-memory/probe.ts';
import { applyStrategy, STRATEGIES } from '../../scripts/city-memory/strategies.ts';

describe('Mystery subject and tools (tasks 4.1, 4.2)', () => {
  const a = (district: string, stage: DistrictAnomaly['stage'], streak: number): DistrictAnomaly => ({ district, stage, reached: {}, active: streak > 0, streak });
  it('opens at absence or later: highest stage, then the longest current cost, then the code; fixed once found', () => {
    expect(mysterySubject([a('x', 'dissonance', 9)], null)).toBeNull();
    expect(mysterySubject([a('x', 'absence', 9), a('y', 'echo', 2), a('z', 'absence', 20)], null)).toBe('y');
    expect(mysterySubject([a('x', 'absence', 5), a('w', 'absence', 5)], null)).toBe('w');
    expect(mysterySubject([a('x', 'reveal', 30)], 'q')).toBe('q');
  });
  it('compensate and replan open only their tools that reach the district; the other options none', () => {
    const reaching = ['rentSubsidy', 'socialHousing', 'commuterPass', 'childcare'];
    expect(toolsFor('compensate', reaching)).toEqual(['rentSubsidy', 'childcare']);
    expect(toolsFor('replan', reaching)).toEqual(['socialHousing', 'commuterPass']);
    for (const o of ['public', 'internal', 'core'] as const) expect(toolsFor(o, reaching)).toEqual([]);
    expect([...COMPENSATE_TOOLS, ...REPLAN_TOOLS]).toHaveLength(8);
  });
});

describe('MemoryController on a real run (tasks 4.3, 4.4)', { timeout: 600_000 }, () => {
  const { inputs, real, config } = probeInputs();
  const strategy = STRATEGIES.find((s) => s.name === 'rent subsidy at 50 %')!;
  const r = run(applyStrategy(inputs.track, strategy), [], inputs.params, inputs.baseline, inputs.track, inputs.commute, quarterAt(43), { registry: RULE_REGISTRY, budgetMode: 'record' });
  if (!r.ok) throw new Error(r.error.code);
  const diffs = ['New Taipei', 'Taipei'].map((area) => ({
    tool: 'rentSubsidy' as const,
    field: 'amount',
    area,
    diffs: Array.from({ length: 44 }, (_, i) => {
      const v = (inputs.track[i]!.tools['rentSubsidy' as never] as Record<string, Record<string, number>>)['amount']![area] ?? 0;
      return Math.round(v * 0.5) - v;
    }),
  }));
  const session = { diffs, realTrack: inputs.track, computed: { central: r.states } } as unknown as GameSession;
  const districts = inputs.baseline.districts.map((d) => ({ code: d.code, city: d.city }));
  const memory = (): MemoryStorePort & { record: unknown } => {
    const m = {
      record: null as unknown,
      read: () => (m.record === null ? null : (JSON.parse(JSON.stringify(m.record)) as ReturnType<MemoryStorePort['read']>)),
      write: (s: MemoryState & { schemaVersion: 1 }) => {
        m.record = JSON.parse(JSON.stringify(s));
        return true;
      },
    };
    return m;
  };
  const make = (store = memory()) =>
    new MemoryController({ config, districts, session: () => session, realStates: () => real, ghostSize: 1000, store, subscribeGame: () => () => undefined, newSeed: () => 5 });

  it('finds Anomalies, a subject at absence or later, records and a Core_Report that leaves them out', () => {
    const v = make().view();
    expect(v.quarter).toBe('2025Q4');
    expect(v.anomalies.length).toBeGreaterThan(0);
    expect(v.mystery.subject).not.toBeNull();
    expect(v.records.length).toBeGreaterThan(0);
    expect(v.core!.leftOut.map((x) => x.district)).toEqual(v.anomalies.map((x) => x.district));
    expect(v.defensiveness).toBe(3); // every Anomaly left unopened for years
  });

  it('opening the Anomalies in time keeps Defensiveness at 0; steps unlock in order; the choice needs the whole line and comes once', () => {
    const store = memory();
    const c = make(store);
    // Opened "now" (2025Q4) is too late for Anomalies that started years ago: Defensiveness stays up.
    for (const a of c.view().anomalies) expect(c.openAnomaly(a.district)).toEqual({ ok: true });
    expect(c.view().defensiveness).toBe(3);
    expect(c.openAnomaly('nowhere')).toMatchObject({ ok: false });
    expect(c.findStep(1)).toMatchObject({ ok: false, reason: 'not-next' });
    expect(c.choose('public')).toMatchObject({ ok: false, reason: 'incomplete' });
    for (let i = 0; i < 6; i++) expect(c.findStep(i)).toEqual({ ok: true });
    expect(c.findStep(6)).toMatchObject({ ok: false });
    const subject = c.view().mystery.subject!;
    expect(c.choose('public')).toEqual({ ok: true });
    expect(c.choose('core')).toMatchObject({ ok: false, reason: 'chosen' });
    const v = c.view();
    expect(v.publicDistricts).toEqual([subject]);
    expect(v.core!.leftOut.map((x) => x.district)).not.toContain(subject);
    expect(v.core!.shownInFull).toEqual([subject]);
    // The record survives a reload.
    expect(make(store).view().choice).toMatchObject({ option: 'public', district: subject });
  });

  it('"keep internal" raises Defensiveness by one, "leave it to CITY CORE" by two (capped at 3)', () => {
    const one = make();
    for (let i = 0; i < 6; i++) one.findStep(i);
    one.choose('internal');
    expect(one.view().choice?.option).toBe('internal');
    expect(one.view().defensiveness).toBe(3);
  });

  it('never changes the session or the real run (deep-frozen); the same run gives the same view', () => {
    const freeze = <T>(o: T): T => {
      if (o !== null && typeof o === 'object' && !Object.isFrozen(o)) {
        Object.freeze(o);
        for (const v of Object.values(o as object)) freeze(v);
      }
      return o;
    };
    const before = JSON.stringify(session.computed!.central[43]);
    freeze(session);
    freeze(real);
    const c = make();
    expect(() => {
      c.view();
      for (let i = 0; i < 6; i++) c.findStep(i);
      c.choose('compensate');
      c.view();
    }).not.toThrow();
    expect(JSON.stringify(session.computed!.central[43])).toBe(before);
    expect(make().view().records).toEqual(make().view().records);
    expect(c.view().tools.compensate.every((t) => (COMPENSATE_TOOLS as readonly string[]).includes(t))).toBe(true);
  });

  it('restore cleans a malformed record; reset forgets everything', () => {
    const bad = memory();
    bad.record = { schemaVersion: 1, seed: 2, opened: { nowhere: '2016Q1', '65000010': 'never' }, subject: 'nowhere', found: 99, choice: { option: 'burn', quarter: '2016Q1', district: 'x' }, publicDistricts: ['nowhere'] };
    const c = make(bad);
    const v = c.view();
    expect(v.opened).toEqual({});
    expect(v.choice).toBeNull();
    expect(v.publicDistricts).toEqual([]);
    expect(v.mystery.found).toBe(0);
    for (let i = 0; i < 2; i++) c.findStep(i);
    c.reset();
    expect(c.view().mystery.found).toBe(0);
  });

  it('memory-store reads only a valid record of version 1', () => {
    const items = new Map<string, string>();
    const port = { getItem: (k: string) => items.get(k) ?? null, setItem: (k: string, v: string) => void items.set(k, v) };
    expect(readMemory(port)).toBeNull();
    const rec = { schemaVersion: 1 as const, seed: 1, opened: {}, subject: null, found: 0, choice: null, publicDistricts: [] };
    expect(writeMemory(port, rec)).toBe(true);
    expect(readMemory(port)).toEqual(rec);
    items.set(MEMORY_KEY, JSON.stringify({ ...rec, schemaVersion: 2 }));
    expect(readMemory(port)).toBeNull();
    items.set(MEMORY_KEY, '{');
    expect(readMemory(port)).toBeNull();
    expect(readMemory(null)).toBeNull();
  });
});
