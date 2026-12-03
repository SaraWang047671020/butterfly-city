# Implementation Plan

Approved by the user on 2026-12-03 (「清單核准」). Follows `design.md` (approved 2026-12-03). After each task: the full suite in parts, the backtest, a browser check where screens change, a commit on main, KIRO-LOG.

- [x] 1. Data_File and loader
  - [x] 1.1 `data/config/city-memory.json` (thresholds, stages, `ignoredAfter`, invented names) and `src/data/memory-loader.ts` with its validator; copied and checked by `npm run story-files`
  - [x] 1.2 File tests: thresholds in range, names not on the public-person list, status field present

- [x] 2. Hidden_Costs and the probe
  - [x] 2.1 `src/game/memory/hidden.ts`: the group of a district (persons above a line, residents moved out) against real history, the city averages within one step, the Hidden_Cost per quarter; cached per computed run
  - [x] 2.2 `scripts/city-memory/probe.ts` (`npm run memory-probe`): the strategies of the measurement of 2026-12-03, printing the districts and quarters with a Hidden_Cost
  - [x] 2.3 Tests: the probe as a real test (rent subsidy at 50 %: at least one district with 4 quarters; only additions: none); hand-worked cases; pure (frozen inputs)

- [x] 3. Records, stages, CITY CORE
  - [x] 3.1 `records.ts`: Policy_Records from the player timeline, the districts reached by tool Causes, the averages and groups after
  - [x] 3.2 `anomalies.ts` (stages and Defensiveness in one module): stages that advance with an unbroken Hidden_Cost and never go back; Defensiveness from uninvestigated Anomalies and choices
  - [x] 3.3 `core.ts`: the Core_Report of a quarter (averages, the districts left out, the wording level)
  - [x] 3.4 Tests: no Anomaly without a Hidden_Cost; stages monotonic; Defensiveness only from its two inputs; records deterministic; no Engine import beyond types

- [x] 4. Mystery_Line, Truth_Choice, controller
  - [x] 4.1 `mystery.ts`: the subject (absence or later, longest, ties by code, fixed once found) and the 6 steps in order
  - [x] 4.2 the Truth_Choice in `mystery.ts` (one module with the line): options and effects; the tools of "compensate" and "replan" limited to the tools reaching the district
  - [x] 4.3 `controller.ts` (`MemoryController`) and `src/save/memory-store.ts` (`butterflycity.memory.v1`); a new game resets it
  - [x] 4.4 Tests: never changes the session or an Engine result (deep-frozen); restore cleans a malformed record; subject stable; choices only change wording and opened tools

- [x] 5. Texts (drafts for the user's approval, both languages; batches 1 and 2 approved one by one, batches 3 and 4 together at the user's request)
  - [x] 5.1 CITY CORE lines by report part and Defensiveness 0 to 3; the brief line
  - [x] 5.2 Anomaly record texts by stage; the night marker text
  - [x] 5.3 The CITY CORE memo and the two letters (invented, labelled); the invented names
  - [x] 5.4 The Truth_Choice options, outcome lines and the Ending sentence; interface strings
  - [x] 5.5 Neutrality review and Banned_Term_List of every draft before it is shown

- [x] 6. Design_Proposal (Requirement 1.1), 1280 and 360 px, both languages, for approval: the brief line, the CITY CORE tab, the City_Memory tab, a night marker, a Mystery_Line step, the Truth_Choice

- [x] 7. Screens (after 6 is approved)
  - [x] 7.1 Hooks: extra tabs of the City_Archive, `openTool(toolId)` of the Policy_Cards through the App, a sentence of the Ending, the CITY CORE brief line
  - [x] 7.2 CITY CORE tab, City_Memory tab, Anomaly records
  - [x] 7.3 Night marker (drawn figure) and its District_Card entry; the Mystery_Line Investigation and the Truth_Choice dialog
  - [x] 7.4 Wiring (`src/memory-main.ts` or the night wiring), the approved texts in the Data_File

- [ ] 8. Finish: neutrality review of every shown text; browser checks (1280 and 360 px, keyboard, reduced motion, both languages, without WebGL, a game that reaches the Truth_Choice); docs (`product.md`, `structure.md`); KIRO-LOG
