/**
 * npm run missions (night-ghosts revision 2, task 3.2): measures the Mission_Table with the Engine and writes
 * public/data/mission-table.json. It runs the Engine a few hundred times (a few minutes), so it is a separate
 * command rather than part of `npm run story-files` (deviation from the design, recorded in KIRO-LOG.md).
 * Exits 1 on any error and writes nothing.
 */
import fs from 'node:fs';
import path from 'node:path';
import { adaptInputs } from './backtest/adapt.ts';
import { ROOT } from './lib/paths.ts';
import { buildMissionTable, type MissionConfig } from './missions/table.ts';

try {
  const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'config', 'missions.json'), 'utf8')) as MissionConfig;
  const a = adaptInputs();
  if (!a.ok) throw new Error(a.reason);
  const t0 = Date.now();
  const table = buildMissionTable(a.inputs, config, (s) => console.log(s));
  const out = path.join(ROOT, 'public', 'data', 'mission-table.json');
  fs.writeFileSync(out, `${JSON.stringify(table)}\n`);
  const counts = Object.entries(table.entries).map(([type, byArea]) => {
    const n = Object.values(byArea).reduce((x, q) => x + Object.keys(q).length, 0);
    return `${type} ${n} entries in ${Object.keys(byArea).length} areas`;
  });
  console.log(`npm run missions: ${table.runs} Engine runs in ${((Date.now() - t0) / 1000).toFixed(0)} s; ${counts.join('; ')}; wrote public/data/mission-table.json`);
} catch (e) {
  console.error(`npm run missions failed: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
}
