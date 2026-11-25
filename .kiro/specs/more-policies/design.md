# Design Document

Draft by Claude Code, 2026-11-25, for the user's approval. Research: `data/research/more-policies-2026-11-25.md`.

## Overview

Five steps, in this order, each ending with the full suite, the backtest and a browser check:

1. **Data**: age profile per district, the real tracks of the new fields, the new parameters with sources (Requirement 2).
2. **Fare_Tool**: the commuter pass rule gains the single-ride fares (Requirement 3).
3. **Childcare_Tool** and **Elder_Care_Tool** (Requirements 4, 5), with the Living_Cost indicator (Requirement 7.1).
4. **Renewal_Tool** (Requirement 6).
5. **Ghosts and life story**: the Living_Cost_Line in the ghost count after the user approves the new rule (Requirement 7.2), the new Personal_Ledger lines and Applications (Requirement 8).

The Design_Proposal of the screens (Requirement 1.1) comes before step 2 builds any UI. New texts are drafted with the proposal.

## Budget

No city budget books are needed. As for the existing tools, the Annual_Budget of a year is the sum over all rules of the real track × the unit cost (`planBudget`), so each new rule brings its real spending with it and the real track still leaves 0 at the end of every year (Requirement 2.3). Central money (for example the central childcare allowance) counts like the central rent subsidy today: the game has one budget for the policies of the two cities.

## Fare_Tool (票價)

The rule keeps the id `commuterPass` (saves keep working, Requirement 3.1); its display name becomes 「大眾運輸票價」 / "Public transport fares" (text for approval).

| Field | Unit | Real track | Limit |
|---|---|---|---|
| `subsidy` (existing) | TWD per pass per month | existing | not above the pass price (existing) |
| `mrtFareChange` (new) | TWD per ride, city | 0 every quarter (fares unchanged 2015–2025) | lower: the fare cannot go below 0 (−20, the base fare); upper: none (the budget) |
| `busFareChange` (new) | TWD per ride, city | 0 every quarter | lower: −15 (the segment fare) |

- **Effect**: rides change by `fareElasticity × Δfare ÷ fare` (MRT: `mrtEntries` of the district, range from the NYCU theses, −0.14 to −0.3; bus: same range, gap). The commute cost of commuters without a pass changes by Δfare × 2 rides × 22 working days (gap: share of commuters without a pass).
- **Cost**: the revenue the operators lose, compensated by the city: −Δfare × rides (MRT entries per quarter from the history; bus rides per city from the operators' open data, research in step 1, else `gap`).

## Childcare_Tool (托育)

New rule `childcare`, city level, flow effect for the allowance and stock effect for the places (two rules would be simpler to test; one tool card shows both fields).

| Field | Unit | Real track | Limit |
|---|---|---|---|
| `allowance` | TWD per child under 2 per month, city | central 育兒津貼 by date (2,500 → 3,500 in 2021-08 → 5,000 in 2022-08; birth-order steps averaged) plus the city top-up where documented | lower 0; upper none (budget) |
| `places` | public and quasi-public places for children under 2, city | New Taipei 3,812 (2019-12) → 6,455 (2025-12), interpolated, estimated before 2019 from the centre openings; Taipei from the city statistics (research in step 1, else the audit figure of about 7,000 with a gap) | lower 0; upper: none, or a documented capacity if found |

- **Effect on households with a child under 2** (share per district from the age profile): the monthly childcare cost falls by the allowance; for the children with a place, the cost falls further by (private fee − public fee) (Taipei 2015 private median 22,000; public fees from the city tables), allocated by the share of children in the district.
- **Cost**: allowance × children under 2 × 3 months per quarter; places × the public cost per place per month (central 托育補助 plus the city's operating cost, sourced or `gap`).
- **No other effect** unless sourced (Requirement 4.3): the dialog says the tool changes costs only.

## Elder_Care_Tool (長照)

New rule `elderCare`, city level.

| Field | Unit | Real track | Limit |
|---|---|---|---|
| `places` | day care and home care users, city | MOHW users by city and year (research in step 1; Taipei 2021: 32 day care centres, 1,226 places) | lower 0; upper: the residents who need care (Requirement 5.1) |
| `copayTopUp` | percentage points of the care cost the city pays above the central rule | 0 unless a city top-up is documented | lower 0; upper the central copayment (16 %, general households) |

- **Effect on households with a member who needs care** (residents aged 65+ × the care-need share, national 892,000 ÷ 4.67 million ≈ 19 % as the first estimate, by city if found): a household with a place pays the copayment of the care value instead of private care (gap: the private cost, for example a live-in carer); the top-up lowers the copayment. Unpaid care hours: only with a sourced conversion, as a range (Requirement 5.2).
- **Cost**: places × the monthly payment per user (MOHW payment rules) × (1 − copayment) + the top-up.

## Renewal_Tool (都市更新)

New rule `urbanRenewal`, city level, stock effect.

| Field | Unit | Real track | Limit |
|---|---|---|---|
| `projectsApproved` | projects per city and year (limit scope city-year) | Taipei: 25, 50, 44, 63, 41, 35, … per year (MOI and the Taipei Urban Renewal Office); New Taipei: from the cumulative counts (185 at 2022, 234 at 2024), spread with a documented method | lower 0; upper: the projects applied for in the year where published (Taipei 2024: 145), else none |
| `bonusCap` | percent of the base floor area | the statutory cap of the date (Urban Renewal Act) | the statutory range |

- **Dwellings**: a project adds `dwellingsPerProject × (1 + bonus ÷ 100)` dwellings over the old ones it replaces (Taipei: 72,144 new dwellings ÷ 320 completed projects ≈ 225 per project, gap), after `renewal.lag` quarters (review after approval plus 3.51 years of construction, range).
- **Displacement**: during construction the residents of the old buildings live elsewhere: the district's renter demand rises by the old dwellings (gap: old dwellings per project) and falls back at completion. The extra dwellings then lower rent through the same flexibility as the holding tax (`holdingTax.rentFlexibility`, renamed `housing.rentFlexibility`).
- **After 2025**: the dialog gives the dwellings approved but not completed at 2025Q4 (Requirement 6.3).
- **Cost**: the city's renewal subsidies per project (sourced or `gap`); the bonus itself costs the budget nothing, and the dialog names who gains it (owners and the developer) and who bears it (neighbours: density; tenants of the old buildings: moving).

## Living_Cost and the ghosts

**Indicator `livingCostBurden`** (district, percent of household income): for each household type of the age profile (no child under 2 and no care need; a child under 2; a member who needs care), `(rent + childcare + care + transport) ÷ income`, weighted by the share of each type. Its Cause breakdown has one Cause per tool (Requirement 7.1).

**Living_Cost_Line**: no official line was found. Proposal: `ghost.livingCostThreshold` = 45 % (the rent line of 30 % plus the upper end of the central childcare aim of 10 % to 15 % per child), range 40 % to 50 %, status `gap`, shown in the City report with this explanation.

**Ghost count** (Requirement 7.2): a third group L joins R (rent) and C (commute): residents of households with a child under 2 or a care need whose living-cost burden crosses the line and who are not already counted in R. The overlap of L with C follows the existing rule (`sO` in `ghosts.ts`, applied to R ∪ L). At the real track L is part of the Derived_Baseline count, so the zero-delta identity holds.

**Proposed text for `product.md`** (applied only after the user's approval):

> - **A ghost is a person hidden by averages.** A resident becomes a ghost when rent burden or commute time crosses a cited threshold, when the household's cost of living (rent, childcare, elder care and transport) crosses a stated line, or when they are forced to move out.

And the tool table of `product.md` becomes three domains, eight tools: Housing (social housing, sublease, rent subsidy, holding tax, urban renewal), Transport (public transport fares), Care (childcare, elder care). The sentence "The scope was narrowed … to keep the focus on housing affordability" becomes "The focus is the cost of living in the two cities: housing first, then transport and care."

## Life story

- **Personal_Ledger** gains `childcare` and `care` (after the allowance, the place and the copayment of each track); `transport` follows the Fare_Tool (pass or single rides).
- **Applications**: a childcare place (`benefit: 'childcarePlace'`, odds from the places of each track ÷ the children under 2 of the city) and a care place (`benefit: 'carePlace'`, odds from the care places ÷ residents who need care), with real odds from the waiting lists where published (New Taipei audit: waits of half a year to a year) or `gap`.
- **Life_Events**: the existing `child` and `parentCare` events gain the option to apply; texts drafted for approval.

## Screens (Design_Proposal before any UI)

- Policy cards grouped by the three domains in the menu; the Budget_Bar gains the new tools (tokens for their colours).
- Dialogs of the three new tools and the changed fare dialog, at 1280 and 360 px, both languages.
- City report: the Living_Cost indicator on the map and its line with the source.

## Testing

Property tests: no accepted setting outside a Documented_Limit; spending within the Annual_Budget every year; the zero-delta identity with all rules; the Living_Cost Cause breakdown sums to the value; ghosts never counted twice (R, C, L overlap). Unit tests of each rule by hand. The save migration (a version-1 save with a commuter pass change loads unchanged). The backtest passes.

## Research status and gaps

| Item | Status | If not found |
|---|---|---|
| Fares, elasticity | MRT fares and pass prices in the data; elasticity range from Taipei theses | bus rides and the share of commuters without a pass: `gap` |
| Childcare allowance by date | central amounts and dates found | city top-ups: `gap` (central only) |
| Childcare places by year | New Taipei 2019 and 2025; Taipei one audit figure | interpolation marked estimated |
| Elder care users by city | MOHW tables exist, not read yet | Taipei 2021 point and the national trend |
| Care need share | national ≈ 19 % of 65+ | city values if found |
| Urban renewal approvals | Taipei by year; New Taipei cumulative | spread of New Taipei with a documented method |
| Dwellings per project, lag | Taipei totals and construction time | `gap` with ranges |
| Age profile per district | MOI tables by age exist | must be found: the Living_Cost indicator depends on it |
| Living_Cost_Line | none official | `gap` 45 % (40 % to 50 %) |
