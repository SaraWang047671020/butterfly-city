# Requirements Document

Drafted by Claude Code; approved by the user on 2026-11-30 (「需求核准，照建議」): the three open questions as proposed (one Mystery_Line adapted to the player's city; CITY CORE in the Quarter_Brief and a City report tab; the proposed thresholds). **Revised 2026-12-03** with the user's choice after a measurement: the Hidden_Cost is a group that grows while the reported city averages show no change (Glossary, open question 3).

## Introduction

The user chose the next phase of `product.md` ("Direction after phase 1"): 「城市記憶與謎團線」, from the long-term design document (`docs/design-proposal/Butterfly_City_Hybrid_Game_Design.md`, sections 2.2, 10, 11, 16 Phase 5 and 18). The user's four answers of 2026-11-30 are recorded in `decisions.md`. The idea of the design document, kept here:

> 城市並不是被鬼魂附身，而是被自己曾經做過的決策困住。

In this game the city is real Taipei and New Taipei with real 2015–2025 history, and the player governs a version of it. So the mystery is about **the player's own decisions**: the city keeps a record of every policy change; its averages can improve while a group in one district is left behind (people above a rent, commute or cost-of-living line, people who moved away); a fictional AI advisor, CITY CORE, reports the averages and leaves that group out; anomalies appear; an investigation pieces the cost together from numbers that really happened in the simulation; at its end the player chooses how to deal with it, and only policies change numbers.

### Principles

1. **The mystery is the player's own policies** (user answer 1). It never says or suggests that a real government, agency or person hid anything; every number in it is a value of the game state, with its "Why?" breakdown (`product.md`).
2. **CITY CORE is a fictional AI character** (user answer 2), labelled as invented, reporting only simulated numbers. Its bias is in what it leaves out (it reports averages), never in false numbers; the full numbers are always one step away. It stands for no real agency, party or person.
3. **Only policies change simulation results** (user answer 3). Records, anomalies, CITY CORE and the final choice change no Engine input or result; compensating or replanning opens Policy_Tools, which the player runs with the Annual_Budget as usual.
4. **It extends the City_Archive and the Investigations of `night-ghosts`** (user answer 4); the night shows the anomalies with the same rules (no full-screen flicker, reduced motion, keyboard and no-WebGL paths).
5. **No verdict on the player** (`neutrality.md`): the game describes what happened and to whom; choices are named by what they do, never as good or bad; CITY CORE's defensive voice is a character's voice, labelled, and the game's own text never judges.
6. Invented people (letter writers, residents named in records) are composites labelled as invented, with names that are common and not those of real public persons; their words never stand for a real person.

### Who implements

Claude Code, as for the earlier specs (recorded in `KIRO-LOG.md`).

### Out of scope

- Any change to the Engine, a new indicator (for example "trust") or a new Policy_Tool. Compensation and replanning use the 8 existing tools.
- Real historical events: they stay in the Scene_Database of `night-ghosts` (Kind C and Memorial_Points) and are not part of the mystery.
- Generated (AI) text at run time: every text is drafted by Claude Code in both languages and approved by the user.

## Glossary

- **Policy_Record**: one entry of the City_Memory per policy change of the player: the quarter, the tool, the area, the change from real history, what the averages did in the following quarters, and what happened to the people behind them (people above a line, residents who moved away) in the districts the tool reached. A pure function of the Save and the computed results.
- **City_Memory**: the list of Policy_Records, shown in the City_Archive (a new tab) and on a district.
- **Hidden_Cost** (revised 2026-12-03, user choice 「平均「看不出來」版」): in a district and a computed quarter, because of the player's policies, more people than in real history are above a line or have moved out of the district (at least the stated number of persons), while the averages of the district's city that CITY CORE reports (rent burden, cost-of-living burden, commute time) stay within one shown step of real history, so the report shows no change. The thresholds (persons, step, quarters) are game rules in a data file, labelled "game rule".
- **Anomaly**: a sign of a Hidden_Cost that lasted some quarters: a CITY CORE report that marks a value as "low reliability", a resident marker at night that "is not in the database", a letter that repeats a name, a blank in a district's record. Anomalies follow the six stages of the design document (normal, dissonance, absence, echo, reveal, facing), in a fixed order.
- **CITY_CORE**: the fictional AI advisor. A **Core_Report** each quarter states averages of the player's city; its **Defensiveness** (0 to 3) grows with Anomalies the player leaves uninvestigated and with the final choices "not made public" or "left to CITY CORE".
- **Mystery_Line**: the investigation of the most persistent Hidden_Cost of the player's city: steps through the City_Memory, district values, CITY CORE reports and memos (invented), letters of a composite resident (invented) and the numbers of people above a line and of people who moved away. It ends with the Truth_Choice.
- **Truth_Choice**: the player's answer at the end of the Mystery_Line: make the records public, compensate, replan, keep the records internal, or leave the matter to CITY CORE. Named by what each does.

## Requirements

### Requirement 1: Approvals

1. THE Developer SHALL present a Design_Proposal of the City_Memory tab, a Core_Report, the Anomalies (by day and at night), a Mystery_Line step and the Truth_Choice, at 1280 and 360 CSS pixels in both languages, before any of these screens is built.
2. Every text (CITY CORE lines, memos, letters, record and anomaly texts, choice names and outcome lines) SHALL be drafted by Claude Code in both languages, pass the Banned_Term_List and the `neutrality.md` review, and be approved by the user before it is shown.

### Requirement 2: City_Memory

1. THE game SHALL keep a Policy_Record for every quarter in which the player's setting of a tool and area differs from the previous quarter, with the quarter, the tool, the area, the change from real history and its cost.
2. A Policy_Record SHALL show, for the quarters after it, the change of the averages (city and districts the tool reached) and of the people behind them (people above a line, residents who moved away) compared with real history, as values of the game state with their "Why?" breakdown.
3. Policy_Records SHALL be a pure function of the Save and the computed results; nothing new is stored for them and the Save_Code stays unchanged.

### Requirement 3: Hidden_Costs and Anomalies

1. THE game SHALL detect Hidden_Costs from the computed results with the rules and thresholds of a data file; the rules SHALL attribute the cost to the player's policies only through the Causes of the Engine (tools, not events or Baseline).
2. WHEN a Hidden_Cost lasts the stated number of quarters, THE game SHALL show the next Anomaly stage for that district: by day in the Core_Report and the City_Archive, at night as a sign in the district (for example a resident marker that fades and "is not in the database"); never a full-screen effect, with a still equivalent under reduced motion and a text equivalent without WebGL.
3. An Anomaly SHALL never change an Engine input or result, never count toward the Mission_Ghosts or the night pressure of `night-ghosts`, and never appear where no Hidden_Cost exists.
4. WHEN the Hidden_Cost ends (the people behind the average are no more than in real history), THE Anomalies of that district SHALL stop advancing; what was found stays in the City_Archive.

### Requirement 4: CITY CORE

1. Each computed quarter, THE Core_Report SHALL state averages of the player's city from the game state (for example the mean rent burden, the mean commute, the budget), labelled as the report of a fictional AI advisor.
2. WHERE a district has a Hidden_Cost, THE Core_Report SHALL leave its group out in the way of the current Defensiveness (for example "within normal range", "low-reliability sample"), and THE game SHALL show next to it, one step away, the full numbers of that district.
3. CITY CORE lines SHALL never state a false number, never name a real agency, party or person, and never be presented as the game's verdict.
4. Defensiveness SHALL be a pure function of the Anomalies left uninvestigated for a stated number of quarters and of the Truth_Choices; it SHALL change only the wording of CITY CORE.

### Requirement 5: Mystery_Line

1. THE game SHALL offer one Mystery_Line, about the most persistent Hidden_Cost of the player's city (ties by District_Code), when it reaches the "absence" stage; the line SHALL be found through the City_Archive and the night signs.
2. ITS steps (4 to 7) SHALL each unlock a record: the Policy_Records that reached the district, the district values over time, a Core_Report and an invented CITY CORE memo, letters of an invented composite resident, and the numbers of people above a line and of people who moved away; every number from the game state, every invented item labelled.
3. WHEN no Hidden_Cost reaches the "absence" stage by 2025Q4, THE Mystery_Line SHALL stay closed, and THE City_Archive SHALL say so in words without praise.
4. Investigations follow the rules of `night-ghosts` (steps in order, keyboard and no-WebGL paths).

### Requirement 6: Truth_Choice

1. AT the end of the Mystery_Line THE player SHALL choose one of: make the records public, compensate, replan, keep the records internal, or leave it to CITY CORE; each option SHALL say what it does, without a judgement.
2. "Compensate" and "replan" SHALL open the Policy_Tools that reach the group in that district (the tools whose Causes moved its people above a line or out of the district, and the tools that can move them back), with no value preset; the result comes from the Engine like any policy.
3. "Make the records public" SHALL add a public record to the City_Archive and make the Core_Report show the full numbers of that district from then on; "keep the records internal" and "leave it to CITY CORE" SHALL raise Defensiveness.
4. THE choice SHALL be stored in the browser, never change an Engine input, and be told in the life-story Ending as what was chosen, without a verdict.

### Requirement 7: Text, languages, accessibility

1. Every text SHALL exist in English and Traditional Chinese with the same Placeholders, use only values of the game state for numbers, and label invented people, memos and letters.
2. Every screen and sign SHALL be reachable by keyboard and without WebGL; motion respects reduced motion; no full-screen flicker.

### Requirement 8: Storage and determinism

1. Anomaly progress, Defensiveness and the Truth_Choice SHALL be kept in the browser and be pure functions of the Save, the choices and the Data_Files; the same game gives the same records, Anomalies and lines.

### Requirement 9: Tests

1. Property tests: Policy_Records, Hidden_Costs, Anomalies, CITY CORE and the Truth_Choice never change an Engine result; no Anomaly without a Hidden_Cost; a Hidden_Cost needs a tool Cause; Defensiveness changes only with uninvestigated Anomalies and choices; the same Save gives the same records.
2. File tests: the data file and the texts in both languages with the same Placeholders, status and approval; no real public person's name among the invented names; the Banned_Term_List.

## Open questions for the user

1. **One Mystery_Line, adapted to the player's city** (proposed): the district and the group come from the simulation, the structure and the texts are fixed. The alternative is two or three fixed lines (for example one about displacement after urban renewal, one about rent rising near new MRT stations) that start only when their condition is met.
2. **Where CITY CORE speaks** (proposed): one line at the top of the Quarter_Brief and a "CITY CORE" tab in the City report with the full Core_Report; no pop-up of its own.
3. **The thresholds of a Hidden_Cost** (game rules; revised 2026-12-03 after a measurement): at least 10 persons more than real history above a line or moved out in a district, while the city averages of rent burden, cost-of-living burden and commute time stay within one shown step (0.1) of real history, for 4 quarters for the first stage; each next stage after 2 more quarters. The approved first version (100 persons, an average no worse) never fired in 13 strategies of a measurement; this one fires in 7 to 11 districts under moderate cuts of the rent subsidy or the sublease and never when the player only adds, and a large cut that moves the averages visibly is not "hidden" (KIRO-LOG 2026-12-03).
