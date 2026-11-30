# Implementation Plan: more-policies

Claude Code implements this spec (recorded in `KIRO-LOG.md`). Requirements and design approved 2026-11-25. Commit after the full suite, the backtest and the browser check of the task.

## Tasks

- [x] 1. Approvals: requirements, design
- [x] 2. Data (Requirement 2)
  - [x] 2.1 Age profile per district: `childrenUnder2` and `residents65Plus` in `history.json`, summed from the single-age columns of the population files already in the pipeline (2015–2025, every quarter, no estimate)
  - [x] 2.2 Real tracks of the new fields with sources (fare changes, childcare allowance and places, care places and top-up, renewal projects and bonus cap): `data/config/more-policies-track.csv` → 8 policy series
  - [x] 2.3 New parameters with sources or `gap` (unit costs, fees, elasticities, care-need share, dwellings per project, lags, the Living_Cost_Line) in `params-fixed.json` (written now; each joins `params.json` with its rule, as the Id_Set_Check allows only ids a rule reads); `holdingTax.rentFlexibility` renamed `housing.rentFlexibility`
  - [x] 2.4 Pipeline, validation, fixtures, `SOURCES.md`; full suite and backtest
- [x] 3. Design_Proposal of the screens and the new texts (Requirement 1.1, 1.3); `product.md` text (Requirement 1.2): approved 2026-11-25, `product.md` updated
- [x] 4. Fare_Tool (Requirement 3): `mrtFareChange`, `busFareChange` on the commuter pass rule (signed fields, own difference areas `<city>:mrt` and `<city>:bus`), revenue lost charged to the budget, MRT entries and commute cost effects; limits ± the base fares (the upper one a gap, instead of the proposal's “budget allows +∞”); menu grouped by domain; approved texts
- [x] 5. Childcare_Tool, Elder_Care_Tool and the Living_Cost indicator (Requirements 4, 5, 7.1): rules `childcare`, `elderCare` (flow; differences `<city>:allowance|places|topUp`), indicator `livingCostBurden` (district mean of rent × renter rate, childcare, care and transport over income; tool Causes from the care deltas, the renters' share of each rent-burden delta and the commute cost offsets); care users limited by the residents who need care; dialogs, budget colours and the map indicator with its legend notes (class bounds 4 to 10 % from the real-track output)
- [x] 6. Renewal_Tool (Requirement 6): rule `urbanRenewal` (stock; fields `projects` and `bonusCap`; difference = net dwellings: new dwellings scale with (1 + bonus) against the real bonus of 50 %, minus the old dwellings replaced; lag 18 quarters; renter share lowers rent like the other supply tools; cost = subsidy per project); statutory bonus cap 50 % (Urban Renewal Act art. 65); dialog with the approved texts and the effect line (completion quarter, households that move, dwellings unfinished at the end of 2025); demo save gains one renewal change in 2016Q1
- [x] 7. Ghosts with the Living_Cost_Line, life story (Requirements 7.2, 7.3, 8): group L in the ghost count (`src/simulation/living-ghosts.ts`: residents of households with a child under 2 or a care need above the 45 % line and not in R, log-normal income with the new `ghost.incomeSpread`; overlap with C by independence; Cause `ghost-living`); the approved ghost legend; life story: benefits `childcarePlace` and `carePlace` (one draw, odds = places ÷ demand per track), the child and parentCare options that join and apply, ledger lines childcare and care, transport = pass or single fares of the track; approved texts in both languages
- [x] 8. Finish: neutrality review, browser checks, docs
