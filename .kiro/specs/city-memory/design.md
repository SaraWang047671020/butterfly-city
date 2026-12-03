# Design Document

Draft by Claude Code, 2026-12-03, for the user's approval. Follows `requirements.md` (approved 2026-11-30, revised 2026-12-03).

## Overview

The city keeps a memory of the player's decisions and notices when its averages hide people. Everything new lives beside the Engine and reads its results, like `night-ghosts`:

```
 Save + computed results (player run, real run)
        │
        ├─► Policy_Records (City_Memory) ─────────────► City_Archive tab "城市記憶"
        ├─► Hidden_Costs per district and quarter
        │        └─► Anomaly stage per district ──────► Core_Report wording, archive records, night signs
        │                  └─► Mystery_Line (subject) ─► Investigation dialog ─► Truth_Choice
        └─► Core_Report (averages) + Defensiveness ───► Quarter_Brief line, City report tab "CITY CORE"
 Truth_Choice "compensate" / "replan" ───────────────► opens Policy_Dialogs (the player decides; the Engine computes)
```

No module changes an Engine input or result (Principle 3); records, stages and lines are pure functions of the Save, the stored choices and the Data_Files (Requirement 8).

## Why a Hidden_Cost is caused by the player's policies

The player run and the real run share the Baseline, the events and the parameters; they differ only in the Policy_Differences. So every difference between the two runs, in a ghost count or in the residents who moved out, is caused by the player's policies (by construction, as in the Missions of `night-ghosts`). The tools that reached a district are named from the tool Causes of its rent burden, cost-of-living burden and commute time (non-zero difference from real history).

## Measurement (2026-12-03)

A probe script ran the real track against 13 strategies. The approved first rule (100 persons, an average no worse) never fired: in this model a district's group and the averages move together, and a moderate change moves a district's group by tens of persons. The revised rule (user choice, requirements revised) fires in 7 to 11 districts under moderate cuts of the rent subsidy or the sublease (for example the rent subsidy at 80 %: 8 districts), never when the player only adds, and not under large cuts that move the averages visibly. The probe becomes a script and a test (task 2).

## Data_File: `data/config/city-memory.json`

| Field | Value (game rules) |
|---|---|
| `persons` | 10: persons more than real history above a line, or moved out (cumulative), in a district |
| `step` | 0.1 for rent burden and cost-of-living burden (percentage points) and commute time (minutes): the shown step of the reports |
| `firstStage` | 4 quarters; `nextStage` 2 quarters |
| `ignoredAfter` | 4 quarters: an Anomaly not opened in the City_Archive within this time counts as uninvestigated |
| `names` | invented composite names for letters and records (common names, checked against a list of public persons) |
| texts | added after the user approves them (task 5) |

The file is validated in `src/data/memory-loader.ts` and copied by `npm run story-files`, like the night files.

## Game layer: `src/game/memory/` (pure)

| Module | Content |
|---|---|
| `records.ts` | `policyRecords(timeline, player, real)`: one Policy_Record per quarter, tool, field and area whose player setting differs from the previous quarter; the change from real history; the districts reached (tool Causes); per later quarter the change of the city averages and of the district groups (persons above a line, residents moved out) |
| `hidden.ts` | `hiddenCosts(player, real, districts, config)`: per computed quarter and district, the group (`max(ghost persons, cumulative extra moved out)`, the ghost count already counts displaced residents) and whether the city averages are within one step; a district has a Hidden_Cost in a quarter when both hold |
| `anomalies.ts` | the stage of each district: none; **normal** after `firstStage` quarters of an unbroken Hidden_Cost (a small data error in the Core_Report); **dissonance**, **absence**, **echo**, **reveal** each `nextStage` later; the stage stops advancing when the Hidden_Cost ends and never goes back; **facing** is the Truth_Choice |
| `core.ts` | the Core_Report of a quarter: city averages (rent burden, cost-of-living burden, commute time, budget left), the districts it leaves out (stage normal and above, unless made public), the wording level from Defensiveness |
| `defensiveness.ts` | 0 to 3: +1 for every Anomaly left uninvestigated for `ignoredAfter` quarters (counted once), +1 for "keep the records internal", +2 for "leave it to CITY CORE"; capped at 3; changes wording only |
| `mystery.ts` | the subject (the district at **absence** or later with the longest Hidden_Cost, ties by District_Code), fixed once found; 6 steps unlocked in order: the Core_Report and the full numbers; the Policy_Records that reached the district; the district values over time; a CITY CORE memo (invented); two letters of a composite resident (invented); the persons above a line and moved out, with their "Why?" |
| `choice.ts` | the Truth_Choice options and their effects: tools to open for "compensate" (rent subsidy, sublease, childcare, elder care) and "replan" (social housing, urban renewal, holding tax, fares), each limited to the tools whose Causes reach the district; "make public" marks the district public |
| `controller.ts` | `MemoryController`: reads the session and the real run like the NightController, keeps the stored record, publishes a `MemoryView` |

Stored (`src/save/memory-store.ts`, key `butterflycity.memory.v1`): the quarter each Anomaly was first opened, the Mystery_Line subject and steps found, the Truth_Choice (option, quarter, district), the public districts, a seed. A new game resets it.

Cost: the hidden costs are computed once per computed run (44 quarters × 41 districts), cached on the run, never per call (the lesson of `night-ghosts` task 10).

## Screens (Design_Proposal first, task 6)

- **Quarter_Brief:** one CITY CORE line at the top ("CITY CORE (invented AI advisor): …"), worded by Defensiveness, with "full numbers" opening the district values.
- **City report, tab "CITY CORE":** the Core_Report: the averages with real history beside them, the districts it leaves out and why in its words, and the full numbers one step away.
- **City_Archive, tab "城市記憶":** the Policy_Records by quarter (what changed, the averages after, the people after); Anomaly records by district and stage; the Mystery_Line when open. The City_Archive of `night-ghosts` gains a hook for extra tabs.
- **Night signs:** at **absence** and later, a district shows a resident marker that "is not in the database" (a new drawn figure: a faint outline with a dashed edge), labelled in the District_Card list of night places; it never counts toward the night pressure.
- **Mystery_Line:** the Investigation dialog of `night-ghosts` (steps in order), with invented items labelled.
- **Truth_Choice:** a dialog with the five options named by what they do; "compensate" and "replan" list the tools and open their Policy_Dialog (a new `openTool(toolId)` of the Policy_Cards through the App).
- **Ending:** one sentence of what was chosen, through a hook of the life-story Ending.

## Texts (task 5, for approval)

CITY CORE lines by Core_Report part and Defensiveness (0 to 3); Anomaly record texts by stage; the memo and the letters; the Truth_Choice options and outcome lines; the interface strings. Placeholders only from the game state. Banned_Term_List and `neutrality.md`: no verdict on the player; CITY CORE's bias is in what it leaves out and its tone, never a false number.

## Testing

- Property tests: records, hidden costs, stages, Core_Report, Defensiveness and the Truth_Choice never change an Engine result (run with and without them); no Anomaly without a Hidden_Cost; stages never go back; the same Save gives the same records and lines.
- The probe as a test: with the rent subsidy at 50 % of real, at least one district has a Hidden_Cost of 4 quarters; with only additions, none.
- File tests: the data file and texts in both languages with the same Placeholders, status, Banned_Term_List, no public person among the invented names.
- Browser checks as in `night-ghosts` task 10.
