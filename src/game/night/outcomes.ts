// The Outcome of a Mission type (night-ghosts revision 2, design "Missions"). Pure: one definition for the
// Mission_Table build (scripts/missions/table.ts) and the NightController, so that a target measured with the Engine
// is read in the game in exactly the same way. Moved here from scripts/missions/table.ts in task 7.2.
import type { MissionType } from '../../data/night-loader.ts';
import type { SimState } from '../../types/simulation.ts';

/** Ghost difference of a district in persons: the Causes of the ghost count other than Baseline and bound. */
export function ghostPersons(state: SimState, code: string, size: number): number {
  let ghosts = 0;
  for (const c of state.causes['ghostCount']?.[code]?.causes ?? []) if (c.id !== 'baseline' && c.id !== 'bound') ghosts += c.contribution;
  return ghosts * size;
}

/** The Outcome of a Mission type in an area, player minus real, in the better direction (positive is better). */
export function response(
  type: MissionType,
  area: string,
  player: SimState,
  real: SimState,
  districtsOf: (city: string) => readonly string[],
  ghostSize: number,
): number {
  const sign = type.better === 'lower' ? -1 : 1;
  if (type.outcome === 'ghostPersons') return sign * ghostPersons(player, area, ghostSize);
  if (type.outcome === 'mrtEntries') {
    const sum = (s: SimState) => districtsOf(area).reduce((a, d) => a + Number(s.values['mrtEntries']?.[d] ?? 0), 0);
    const r = sum(real);
    return r > 0 ? sign * ((sum(player) - r) / r) * 100 : 0;
  }
  const p = Number(player.values[type.outcome]?.[area]);
  const r = Number(real.values[type.outcome]?.[area]);
  return Number.isFinite(p) && Number.isFinite(r) ? sign * (p - r) : 0;
}
