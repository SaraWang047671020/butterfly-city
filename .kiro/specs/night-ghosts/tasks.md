# Implementation Plan: night-ghosts

Claude Code implements this spec (recorded in `KIRO-LOG.md`). Requirements approved 2026-11-24, design approved 2026-11-24 with the `product.md` amendment (applied). **Revision 2** (outcome Missions, citizen talks): requirements approved 2026-11-30 (「需求核准，照建議」), design approved 2026-11-30 (「設計核准」); this task list revised and approved the same day (「清單核准，開始做任務 3」). Commit after the full suite (run in parts), the backtest and the browser checks of the task; push only when the user asks.

Texts are drafted by Claude Code in both languages and shown to the user before they are used; no screen is built before its Design_Proposal is approved.

## Tasks

- [x] 1. Approvals (first round)
  - [x] 1.1 Requirements and design; `product.md` ghost rule amended (Requirement 1.3)

- [x] 2. Pure game modules (`src/game/night/`), first round
  - [x] 2.1 `timer.ts`: the Day_Timer state and transitions; tests (minimum length, off, pause)
  - [x] 2.2 `missions.ts` (setting Missions; replaced in task 4)
  - [x] 2.3 `night.ts`: Mission_Ghosts, night pressure, next timer length; tests (Kind B, C and memorial never count)
  - [x] 2.4 `lines.ts` and `scenes.ts`: Ghost_Line pick, Investigation progress, Heritage_Plan
  - [x] 2.5 Boundary test lists the new modules

- [x] 3. Mission_Table (revision 2; design "Mission_Table")
  - [x] 3.1 `data/config/missions.json`: the four Mission types (Outcome, area, Deadline, difficulty words), the Probes and their budget share (1.5 %), the target shares (40 % and 70 %), the shown steps, sources, the "game rule, not a policy target" label
  - [x] 3.2 `scripts/build-missions.ts` (its own command `npm run missions`, about 2 minutes): the Probe runs on the real track with the backtest adapter, `public/data/mission-table.json` with targets and the tools that move each Outcome per area, type and start quarter; a run report (runs, time, areas without a target)
  - [x] 3.3 Validator in `src/data/night-loader.ts`; table tests (every target at most 70 % of its measured response; no target where the response rounds to 0; no Deadline after 2025Q4)
  - [x] 3.4 Reachability test (Requirement 4.3): per type, an early, a middle and a late start; the Probe with the money moved from social housing starts of the same city and year, budget enforced; the hard target met by the Deadline

- [x] 4. Outcome Missions in the game layer (revision 2)
  - [x] 4.1 `missions.ts` redone: open Missions (at most 2), the seeded Mission_Offer (3, at least two types, one easy, no open area and type twice), accept or decline, the check after each computed quarter (met at once; not met at the Deadline), the givers by type (never Kind C or a Memorial_Point)
  - [x] 4.2 `night.ts`: Mission_Ghosts once, in the quarter a Deadline passes unmet
  - [x] 4.3 Tests: never more than 2 open; determinism; no tool field or setting in a Mission; met and not met at the right quarter; Missions never change an Engine result (run with and without)

- [x] 5. Citizens (revision 2; Requirement 10A)
  - [x] 5.1 `citizens.json`: `concern` per persona (Ting and Kai commute, Lin elder care, Huang childcare, Mei and Hao rent), the state bands; validator update (Huang's household text with a child under 2 moved to 6.3, as it is shown text)
  - [x] 5.2 `src/game/night/citizens.ts`: the Concern state from the Engine results (better, about the same, worse), the seeded Citizen_Line pick, the Citizen's Mission request
  - [x] 5.3 Tests: state bands, determinism, a request is a Mission of the Concern's type in the home area, never a third open Mission

- [ ] 6. Texts (drafts for the user's approval, both languages)
  - [ ] 6.1 Mission texts: the four types (offer, open, met, not met), the dialog labels, the "tools that move this result here" line
  - [ ] 6.2 Ghost_Lines (Requirement 5A): Model_Ghost lines per Mission type (rent, commute, childcare, elder care); Kind A and B sets for the moments `meet`, `ask`, `met`, `notMet`, `idle`
  - [ ] 6.3 Citizen_Lines: per Concern and state, the request, met and not met; Huang's household text
  - [ ] 6.4 Scene_Database list and record texts (Requirement 1.2): kinds as approved, facts with sources, the Memorial_Points
  - [ ] 6.5 Neutrality review and Banned_Term_List of all drafts before they are shown

- [ ] 7. Data files and controller
  - [ ] 7.1 `scenes.json`, `ghost-lines.json`, approved texts in `missions.json` and `citizens.json`; validators; copies by `npm run story-files`; `data/SOURCES.md`; file tests (both languages, placeholders, sources, status; no Ghost_Line for Kind C or a Memorial_Point; only approved records shown)
  - [ ] 7.2 `NightController` (phase, open and closed Missions, investigations, Heritage_Plan) and `src/save/night-store.ts`; it never changes the session or an Engine input

- [ ] 8. Design_Proposal of the screens (Requirement 1.1), 1280 and 360 px, both languages, for the user's approval
  - [ ] 8.1 Day and night city, the Day_Timer bar and settings, the Mission_Offer with givers and the open-Mission list, the Mission result in the Quarter_Brief, "Start the day"
  - [ ] 8.2 Mission_Ghosts and the night pressure, a Kind A encounter, a Kind B Investigation, a Memory_Scene, a Memorial_Point, the City_Archive, a citizen talk with a request

- [ ] 9. Screens (after 8 is approved)
  - [ ] 9.1 Day light and night look of the City_View; Mission_Ghost, ghost and scene meshes; local darkening and fog
  - [ ] 9.2 Day_Timer bar and settings; Mission_Offer dialog and open-Mission list; Mission results in the Quarter_Brief; "Start the day"
  - [ ] 9.3 Kind A and B encounters, Investigation dialog, Memory_Scene signs, Memorial_Points, City_Archive
  - [ ] 9.4 Citizen talk with the Concern line and the request

- [ ] 10. Finish: neutrality review of every shown text, browser checks (360 to 1920 px, keyboard, reduced motion, both languages, without WebGL, a full game with the Day_Timer off), docs (`product.md`, `structure.md`, `simulation.md` if touched), KIRO-LOG
