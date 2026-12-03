/**
 * npm run memory-probe (city-memory task 2.2): runs the real track against the strategies of the measurement of
 * 2026-12-03 and prints, for each, the districts with a Hidden_Cost of at least `firstStage` quarters (the rule of
 * data/config/city-memory.json). It reads only; nothing is written. Exits 1 on any error.
 */
import fs from 'node:fs';
import path from 'node:path';
import { adaptInputs, type BacktestInputs } from '../backtest/adapt.ts';
import { ROOT } from '../lib/paths.ts';
import { validateMemoryConfig, type MemoryConfig } from '../../src/data/memory-loader.ts';
import { hiddenCosts, streaks, type MemoryDistrict } from '../../src/game/memory/hidden.ts';
import { run } from '../../src/simulation/engine.ts';
import { quarterAt } from '../../src/simulation/quarter.ts';
import { RULE_REGISTRY } from '../../src/simulation/registry.ts';
import type { SimState } from '../../src/types/simulation.ts';
import { applyStrategy, STRATEGIES, type Strategy } from './strategies.ts';

export interface ProbeResult {
  readonly strategy: string;
  readonly onlyAdds: boolean;
  /** District_Code → the longest Hidden_Cost in quarters, for districts reaching `firstStage`. */
  readonly districts: Readonly<Record<string, number>>;
  readonly error: string | null;
}

/** The probe for one strategy against a real run (shared with the test). */
export function probeStrategy(inputs: BacktestInputs, real: readonly SimState[], config: MemoryConfig, s: Strategy): ProbeResult {
  const opt = { registry: RULE_REGISTRY, budgetMode: 'record' as const };
  const r = run(applyStrategy(inputs.track, s), [], inputs.params, inputs.baseline, inputs.track, inputs.commute, quarterAt(43), opt);
  if (!r.ok) return { strategy: s.name, onlyAdds: s.onlyAdds, districts: {}, error: r.error.code };
  const size = inputs.params['ghost.size'];
  const ghostSize = size !== undefined && size.kind === 'scalar' ? size.value : 1000;
  const districts: MemoryDistrict[] = inputs.baseline.districts.map((d) => ({ code: d.code, city: d.city }));
  const costs = hiddenCosts(r.states, real, districts, config, ghostSize);
  const out: Record<string, number> = {};
  for (const d of districts) {
    const longest = Math.max(0, ...streaks(costs, d.code));
    if (longest >= config.firstStage) out[d.code] = longest;
  }
  return { strategy: s.name, onlyAdds: s.onlyAdds, districts: out, error: null };
}

export function probeInputs(): { inputs: BacktestInputs; real: readonly SimState[]; config: MemoryConfig } {
  const a = adaptInputs();
  if (!a.ok) throw new Error(a.reason);
  const c = validateMemoryConfig(JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'config', 'city-memory.json'), 'utf8')));
  if (!c.ok) throw new Error(c.error);
  const real = run(a.inputs.track, [], a.inputs.params, a.inputs.baseline, a.inputs.track, a.inputs.commute, quarterAt(43), { registry: RULE_REGISTRY, budgetMode: 'record' });
  if (!real.ok) throw new Error(`real run failed: ${real.error.code}`);
  return { inputs: a.inputs, real: real.states, config: c.value };
}

const isMain = process.argv[1] !== undefined && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (isMain) {
  try {
    const { inputs, real, config } = probeInputs();
    for (const s of STRATEGIES) {
      const r = probeStrategy(inputs, real, config, s);
      const list = Object.entries(r.districts).map(([code, n]) => `${code} ${n}`);
      console.log(`${r.strategy}${r.onlyAdds ? ' (only adds)' : ''}: ${r.error ?? `${list.length} districts${list.length > 0 ? `: ${list.join(', ')}` : ''}`}`);
    }
  } catch (e) {
    console.error(`npm run memory-probe failed: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  }
}
