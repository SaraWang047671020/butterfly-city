// The night of a quarter (night-ghosts Requirement 5, design "Night"). Pure. A Mission whose Deadline passes unmet adds
// Mission_Ghosts (a game element, counted apart from the Model_Ghosts of the simulation); a district whose Model_Ghosts
// and Mission_Ghosts pass a threshold is "swallowed" (darkened and foggy, locally); each group of Mission_Ghosts shortens
// the next day. Kind B, Kind C and Memorial_Points never count toward any of it (Requirement 5.6).
import { newDay, type DayTimer } from './timer.ts';
import type { Mission } from './missions.ts';

export const MISSION_GHOSTS = 3;
export const SWALLOW_AT = 8;

export interface MissionGhost {
  readonly district: string;
  readonly count: number;
}

/**
 * The Mission_Ghosts of a quarter (revision 2): for each Mission whose Deadline passed unmet in that quarter, 3 in its
 * district, or, for a city Mission, 1 in each of the 3 districts of that city with the most Model_Ghosts (ties by
 * District_Code). None for a met or open Mission.
 */
export function missionGhosts(
  failed: readonly Mission[],
  districtsOfCity: (city: string) => readonly string[],
  modelGhosts: (district: string) => number,
): MissionGhost[] {
  const out: MissionGhost[] = [];
  for (const m of failed) {
    const city = districtsOfCity(m.area);
    if (city.length === 0) {
      out.push({ district: m.area, count: MISSION_GHOSTS });
      continue;
    }
    for (const district of [...city].sort((a, b) => modelGhosts(b) - modelGhosts(a) || (a < b ? -1 : a > b ? 1 : 0)).slice(0, MISSION_GHOSTS)) {
      out.push({ district, count: 1 });
    }
  }
  return out;
}

export interface DistrictNight {
  readonly district: string;
  readonly modelGhosts: number;
  readonly missionGhosts: number;
  readonly swallowed: boolean;
}

/** The night of every district: the two kinds of ghosts apart, and whether the night swallows it. */
export function nightOf(districts: readonly string[], modelGhosts: (district: string) => number, mission: readonly MissionGhost[]): DistrictNight[] {
  return districts.map((district) => {
    const m = mission.filter((g) => g.district === district).reduce((a, g) => a + g.count, 0);
    const g = Math.max(0, modelGhosts(district));
    return { district, modelGhosts: g, missionGhosts: m, swallowed: g + m >= SWALLOW_AT };
  });
}

/** The Day_Timer of the next day: one group of Mission_Ghosts per Mission that failed that night (Requirement 5.5). */
export function nextDay(chosenLength: number, failed: readonly Mission[], off: boolean): DayTimer {
  return newDay(chosenLength, failed.length, off);
}
