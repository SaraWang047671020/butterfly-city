# Design Document

Approved by the user on 2026-11-24 ("設計核准"), with the `product.md` amendment below (applied). **Revision 2, approved by the user on 2026-11-30 (「設計核准」)** follows requirements revision 2 (approved 2026-11-30, 「需求核准，照建議」): outcome Missions, citizen talks. Changed sections are marked "(revision 2)".

## Overview

A quarter becomes a day and a night. The Day_Phase is the Decide_Step with a Day_Timer and, while fewer than 2 Missions are open, an offer of three outcome Missions asked by ghosts or citizens (revision 2); the Night_Phase starts with the Quarter_Brief and lets the player walk the night city, where Model_Ghosts, Mission_Ghosts, Kind A and B ghosts and Memory_Scene signs appear. Everything new lives beside the Engine: no Mission, ghost, scene or Heritage_Plan choice changes an Engine input or result (Requirement 4.5, Principle 4).

```
 Day_Phase (Decide_Step)                          Night_Phase (after Compute_Step)
 ┌──────────────────────────────┐   timer 0 or    ┌───────────────────────────────────────┐
 │ Mission_Offer (3 givers)     │   Next quarter  │ Quarter_Brief: Mission result + line   │
 │ pick one · Day_Timer         │ ──────────────► │ city at night: Model_Ghosts,          │
 │ policies · Life_Event        │                 │ Mission_Ghosts, A/B ghosts, C signs   │
 └──────────────────────────────┘ ◄────────────── │ Walk_Mode · Investigations · Archive  │
           "Start the day" (timer shortened by Mission_Ghosts)  └───────────────────────┘
```

## Architecture

New pure modules in `src/game/night/` (no import of `src/ui`):

| Module | Content |
|---|---|
| `missions.ts` | (revision 2, redone) Mission types, the open Missions, the Mission_Offer (seeded), targets from the Mission_Table, the check after each computed quarter |
| `citizens.ts` | (revision 2) the Concern state of a Citizen, the pick of a Citizen_Line, a Citizen's Mission request |
| `night.ts` | Mission_Ghosts of a quarter, the night pressure per district, the next Day_Timer length |
| `timer.ts` | The Day_Timer as a pure state (length, left, paused, off) and its transitions |
| `lines.ts` | The pick of a Ghost_Line for a ghost and a moment (seeded) |
| `scenes.ts` | Investigation steps, progress, the Heritage_Plan, what each scene shows by day and night |
| `controller.ts` | `NightController`: phase (day or night), the open and closed Missions, investigations and the Heritage_Plan; reads the game session like the LifeController; never changes it |

Data and storage: `src/data/night-loader.ts` validates `data/config/scenes.json` (Scene_Database), `data/config/ghost-lines.json` and `data/config/missions.json`, copied to `public/data/` by `npm run story-files`; `src/save/night-store.ts` keeps the night record under its own key (`butterflycity.night.v1`).

UI (after the Design_Proposal): `src/ui/night/` (timer bar, Mission_Offer dialog with the three givers, Investigation dialog, City_Archive page), `src/ui/city/` (day light, night look, Mission_Ghost and scene meshes, the local darkening and fog of a swallowed district).

## Missions (Requirement 4, revision 2)

### What the Engine can move (measured 2026-11-30)

Changes from 2020Q1 on the real track, the district that moved most (`budgetMode: 'record'`, `scripts/` probe):

| Change (Taipei) | Outcome | after 4 / 6 / 8 quarters |
|---|---|---|
| care users +5,000 | people above a line | −319 / −321 / −320 persons (Shilin) |
| childcare places +3,000 | people above a line | −104 / −105 / −107 (Neihu) |
| sublease +500 a quarter | people above a line | −8 / −13 / −18 (Da'an) |
| rent subsidy amount +NT$1,000 | people above a line | −5 / −7 / −8 (Shilin) |
| sublease +500 a quarter | rent burden | −0.06 / −0.10 / −0.15 points (Datong) |
| care users +5,000 | cost-of-living burden | −0.13 points (Wanhua) |
| MRT fare −5 | MRT entries | +1.6 % (every Taipei district) |

The responses differ by tool and by district by two orders of magnitude, so one fixed target (for example "1 % of the district") is out of reach in most districts. Targets therefore come from a table measured with the Engine (below). The low-use housing rate is history only (not simulated) and new social housing completes after more than 8 quarters, so neither is a Mission Outcome.

### Mission types

| Type | Outcome (difference from real history) | Area | Deadline | Givers |
|---|---|---|---|---|
| `fewerAbove` | people above the rent, commute or cost-of-living line (the Ghost difference in persons) | district | 6 quarters | Model_Ghost of the district; Kind B ghost of the district; Citizen (any Concern) |
| `rentBurden` | rent burden, percentage points lower | district | 8 quarters | Model_Ghost; Kind B ghost; Citizen (rent) |
| `livingCost` | cost-of-living burden, points lower | district | 4 quarters | Model_Ghost; Citizen (childcare, elder care) |
| `metroRiders` | MRT entries, percent higher | city | 4 quarters | Kind A ghost of the roads and transit (辛亥隧道, 北宜公路 …); Citizen (commute) |

Never Kind C or a Memorial_Point. The Deadline grows with how slowly the Outcome responds (rent through supply lags, care and fares within a quarter). A Mission whose Deadline is after 2025Q4 is not offered.

### Mission_Table: targets measured with the Engine

`scripts/build-missions.ts` (run by `npm run story-files`) writes `public/data/mission-table.json`:
1. For each Probe and each start quarter (every quarter from 2015Q2 whose Deadline is within the game), it runs the Engine on the real track with the Probe from the start quarter (`budgetMode: 'record'`), and records for every district (or city) and Mission type the response at the Deadline.
2. A Probe is a change of one tool in one city, sized to cost about 1.5 % of that year's Annual_Budget (the Mission file states the share; about NT$0.5 billion a year in 2022): care users, childcare places, sublease homes, the rent subsidy amount, MRT fare, bus fare. Social housing starts and urban renewal are not Probes (their effects come after the Deadline), but the player may still use them.
3. The target of a Mission type in an area and start quarter is a share of the best Probe response there: easy 40 %, hard 70 % (Mission file), rounded down to a shown step (10 persons, 0.01 points, 0.1 %). An area whose best response rounds to 0 gets no Mission of that type.
4. The table also keeps, per area and type, the tools whose Probe moved the Outcome; the Mission dialog lists them ("tools that move this result here", Requirement 4.2), never how to set them.

About 6 Probes × 2 cities × 40 start quarters ≈ 480 runs of 0.55 s ≈ 4.5 minutes in the build. The game reads the table; it never runs extra Engine probes.

### Offer, open Missions, check

- **Offer**: at the start of a Day_Phase, WHEN fewer than 2 Missions are open: 3 Missions from at least 2 types and with at least one easy, seeded by the seed and the quarter, from areas with a target; an area or type already open is not offered again. The giver follows the type; a Citizen's request (Requirement 10A.3) can be one of the three when the player is near that Citizen. The player may accept one or decline (requirements: "照建議").
- **Open Missions**: at most 2, shown during the day under the Day_Timer: "Wanhua: people above a line 120 fewer than real history · now 45 fewer · 3 quarters left".
- **Check** after every computed quarter, from the central Engine results: met WHEN the difference reaches the target in a computed quarter on or before the Deadline; not met WHEN the Deadline quarter is computed without it. A met Mission closes at once.
- **Funding**: the Annual_Budget is spent on the real track, so meeting a Mission means moving money from another tool; the dialog shows the Budget_Bar as the Policy_Dialog does.


## Night (Requirement 5)

- **Mission_Ghosts** (revision 2): a Mission whose Deadline passes unmet adds 3 Mission_Ghosts to its district in the Night_Phase of that quarter (for a city Mission, to the 3 districts of the city with the most Model_Ghosts). They gather at the nearest Kind A place within 3 km, else at the district centre. Look: a lantern-headed folklore figure in `--city-mission-ghost`, distinct from the Model_Ghost sheet and the butterflies, named in the map legend.
- **Pressure**: per district, Model_Ghosts + Mission_Ghosts ≥ 8 → darkened ground, local fog, dimmer windows (Requirement 5.3); the District_Card says "The night swallows this district: N ghosts of the simulation, M ghosts from a mission not met". Never a full-screen effect.
- **Next day**: every group of Mission_Ghosts shortens the next Day_Timer by 30 s, never below 2 minutes; the Mission_Offer dialog says why.

## Day_Timer (Requirement 3)

State `{ length, left, running, off }`. The UI ticks it once a second with the browser clock while no dialog is open and the tab is visible; at 0 it calls Next quarter. Settings (menu, "Save and settings"): pause, +2 minutes, length 3, 5 or 8 minutes, off (stored in the browser). Shown as "4:12 left" with a bar; a polite live announcement at 1 minute and at 30 seconds (not every second).

## Scenes (Requirements 6 to 10)

`scenes.json` record: `id`, `kind` (`A` | `B` | `C` | `memorial`), names, `lat`/`lon` (projected like the Landmarks), `facts[]` (text in both languages + source id), `invention` (what may be invented; empty for C and memorial), `ghost` (A and B: name, look, Ghost_Line set id), `steps[]` (Investigation: where to go and what is found, each with a fact or an archive item and its source), `heritage` (what the City_View shows when the place is in the Heritage_Plan), `status` per language. Sources in the same file, like the Application_Supply_File.

- **Kind A**: a ghost figure at night; walking near shows the legend ("it is said that …", source) and its idle Ghost_Line.
- **Kind B**: a ghost at night with its question; the Investigation sends the player to 2 to 4 places to find archive items (old photographs, maps, news, with source and licence); the ending Ghost_Line depends on the Heritage_Plan.
- **Kind C**: by day an ordinary place; at night a figure that fades when approached and a short glimpse of the old landscape (none under reduced motion), and "an unreadable record" added to the City_Archive. The Investigation unlocks the sourced records step by step; at the end the player may add the place to the Heritage_Plan (a soft light and a plaque on the City_View).
- **Memorial_Point**: a small plaque marker day and night; the panel shows the date, one factual sentence and its source.

## Citizens (Requirement 10A, revision 2)

| Citizen | Household (`citizens.json`) | Concern | Outcome read in the home district |
|---|---|---|---|
| 小婷 Ting, Zhonghe | single, studio, works in Xinyi | commute | MRT entries of the city and the single fare |
| 林 Lin, Wanhua, 72 | lives alone, renting | elder care | cost-of-living burden |
| 黃 Huang, Banqiao | couple and two children, **the younger under 2** (household text changed, for approval) | childcare | cost-of-living burden |
| Kai, Tamsui | with partner, works in Neihu | commute | MRT entries of the city and the single fare |
| 小美 Mei, Da'an | single, a rented room | rent | rent burden |
| 阿豪 Hao, Sanchong | single parent, one child | rent | rent burden |

- **State**: the Outcome of the Concern on the Player_Version minus real history in the computed quarter: better, about the same or worse, with bands in the citizen file (for example rent burden ±0.05 points, MRT entries ±0.5 %).
- **Lines**: `citizens.json` gains `concern` per persona and `talk` lines per Concern and state (several each, seeded), plus a request line and met / not met lines per Concern; placeholders only from the game state. The existing rent and commute story templates stay (they describe the persona's household); the talk adds one Citizen_Line before them.
- **Requests**: a Citizen near the player in Walk_Mode can ask for a Mission of the type of its Concern in its home district (or city) when fewer than 2 are open; it is the same Mission as an offered one, with the Citizen as giver.

## Ghost_Lines (Requirement 5A)

`ghost-lines.json`: sets per ghost (Kind A, Kind B, and `model` for the Model_Ghosts of any district) with moments `meet`, `ask`, `met`, `notMet`, `idle`, several lines each, both languages, status. Placeholders only from the game state (`{district}`, `{rent}`, `{target}`, `{now}`, `{quartersLeft}` …). Revision 2: the `ask`, `met` and `notMet` moments name the Outcome and the target, never a tool; Model_Ghost lines exist for each Mission type (rent, commute, childcare, elder care). The validator rejects a set for a Kind C place or a Memorial_Point. Claude Code drafts the lines; the user approves them before they are shown.

## product.md amendment (Requirement 1.3, proposed text)

> The number of Model_Ghosts in each district is determined by simulation output … Never place a Model_Ghost for decoration. **Exception (night-ghosts spec, approved by the user): Mission_Ghosts are a game element added at night for a Mission not met; they look different, are counted separately, are named as a game element in the legend, and never change a simulation number.**

## Testing

Property tests: Missions, Mission_Ghosts, the timer and scenes never change an Engine result (run the Engine with and without them); the same seed and inputs give the same offer, givers, lines and night; never more than 2 open Missions; no Mission text names a tool field or a setting; a Mission met closes and a Deadline passed unmet adds Mission_Ghosts once; Kind B, C and Memorial_Points never count toward the pressure; no giver is Kind C or a Memorial_Point; the next Day_Timer is never below its minimum. File tests for the three data files (both languages, placeholders, sources, status; no Ghost_Line for Kind C or a Memorial_Point).

**Reachability (Requirement 4.3, revision 2):** for each Mission type, in an early, a middle and a late start quarter, the test takes the area of the best table entry, applies its Probe **with the money moved from social housing starts of the same city and year** (so the budget is enforced, `budgetMode: 'enforce'`), runs the Engine and checks that the hard target is met by the Deadline. A table test checks that every target is at most 70 % of its measured response and that no target exists where the response rounds to 0.

**Backtest input (found 2026-11-30):** the backtest adapter did not fill the periodic low-use counts as the game does, so a holding-tax change in a script run gave a non-finite rent; `scripts/backtest/adapt.ts` now uses `fillPeriodic` from `src/data/convert.ts` (BACKTEST.md unchanged). The Mission probes use the same adapter.

## Research (Scene_Database)

Filled in from the research of 2026-11-24 (official sources and coordinates of every place).

## Changes of revision 2 (draft, 2026-11-30)

1. Missions: four outcome types with Deadlines of 4 to 8 quarters, targets from an Engine-measured Mission_Table (40 % and 70 % of the best Probe response), at most 2 open, an offer only when fewer than 2 are open, decline allowed, the tools that move the result listed without settings.
2. Mission_Ghosts when a Deadline passes unmet.
3. Citizens: a Concern each (two rent, two commute, childcare, elder care), talk lines by Outcome state, requests as Missions; Huang's household text gains a child under 2 (for approval with the lines).
4. Testing: reachability with the budget enforced, table bounds, open-Mission limit, no tool named.
5. A fix found while measuring: the backtest adapter fills the periodic low-use counts like the game.
