# Requirements Document

Draft by Claude Code, 2026-11-25, for the user's approval.

## Introduction

This spec widens the game from housing affordability to the cost of living in Taipei and New Taipei. It adds three policy areas and reshapes one, so that the player has more ways to reach an outcome and the ghosts, missions and lines of later specs have more to talk about. It follows the user's decisions (`KIRO-LOG.md`, `.kiro/specs/night-ghosts/decisions.md`):

> 我覺得有一個很大的問題是現在政策範圍還是太少，所以這些台詞講來講去好像都差不多。
> more-policies 就做你建議的四種

### Decisions of the user (2026-11-25)

1. **A cost-of-living line for the ghosts** (option 「加一條生活開銷線」): besides the rent line and the commute line, a resident whose rent, childcare, elder care and transport together take more than a sourced share of household income counts toward the ghosts. Every new tool can therefore move the ghost count. This changes the ghost rule of `product.md` and needs the user's approval of the new text (Requirement 1.2).
2. **One fare tool** (option 「合併成一個票價工具」): the commuter pass subsidy becomes part of a single public transport fare tool (pass price, pass subsidy, single-ride fares of MRT and bus), so two cards never act on the same fare.
3. **Urban renewal by approvals and floor-area bonus** (option 「核定案件數＋容積獎勵」): the player sets the renewal projects approved per city and year and the bonus cap; effects follow the real time from approval to completion, so many arrive after 2025, and the game says so.

### Who implements

Claude Code (recorded in `KIRO-LOG.md`).

### Out of scope

- Outcome Missions, ghost lines and richer citizen talks: they come back with `night-ghosts`, which uses the topics of this spec.
- Debt, new taxes other than the holding tax, and money from outside the real total of the tools.
- Transit construction (new lines and stations stay real history, `product.md`).
- Future mode (2026–2036).

## Glossary

- **Fare_Tool**: the public transport fare tool that replaces the commuter pass subsidy tool: monthly pass price and subsidy, and the single-ride fare of the MRT and of the city bus, per city.
- **Childcare_Tool**: the childcare tool: the childcare allowance per child per month and the public or quasi-public childcare places, per city.
- **Elder_Care_Tool**: the elder care tool: the long-term care places (day care and home care) and the city's top-up of the care copayment, per city.
- **Renewal_Tool**: the urban renewal tool: renewal projects (dwellings) approved per city and year, and the floor-area bonus cap.
- **Living_Cost**: the monthly cost of a household for rent, childcare, elder care and transport, after the subsidies of each track.
- **Living_Cost_Line**: the share of household income above which a resident counts toward the ghosts through Living_Cost; a sourced value, or `gap` with an assumption and a range.
- **Household_Profile_Data**: the shares of households with young children and with an older member who needs care, per district, from open data.

## Requirements

### Requirement 1: Approvals and scope

1. THE Developer SHALL present a Design_Proposal of the new Policy_Cards and dialogs, of the Living_Cost view and of the changed Budget_Bar, at 1280 and 360 CSS pixels in both languages, before these screens are built.
2. THE change of `product.md` (scope from housing affordability to the cost of living; the tool table; the ghost rule with the Living_Cost_Line) SHALL be written as a proposed text and applied after the user's approval of this spec.
3. Every new parameter SHALL have a source or the status `gap` with an assumption, and contested values SHALL be ranges (`neutrality.md`). Every new user-facing text SHALL be drafted in both languages and approved by the user.
4. THE research of each tool (real values 2015–2025 per city, costs, effects, Documented_Limits) SHALL be saved in `data/research/` before its rule is written; WHERE a real series cannot be found, the gap SHALL be recorded and the tool SHALL say so in its dialog.

### Requirement 2: Data

1. THE Data_Files SHALL gain the real policy series of each new field per city and quarter (or year, spread to quarters with a documented method), with sources, as the existing policy track.
2. THE Data_Files SHALL gain Household_Profile_Data per district and year (households with children under 6; residents aged 65 and over, and the sourced share of them who need care), from household registration or census open data.
3. THE Annual_Budget SHALL include the real spending of the new tools of each year (city spending on fare subsidies, childcare, elder care and renewal subsidies), so that the real track again leaves 0 at the end of the year and every new tool competes for the same money (housing-tools Requirement 3).
4. THE backtest of the Engine SHALL still pass, and the zero-delta identity SHALL hold with every new rule (all tools on their real values give today's indicators).

### Requirement 3: Fare_Tool (票價)

1. THE commuter pass subsidy tool SHALL become the Fare_Tool, keeping its real track, its effects and the saves that use it (a save with a commuter pass change SHALL load unchanged).
2. THE player SHALL set, per city and quarter, the monthly pass subsidy (as today) and the single-ride fare change of the MRT and of the city bus, within Documented_Limits (for example the fare-setting rules of the operators, sourced).
3. THE Engine SHALL change ridership with sourced fare elasticities (ranges), the commute cost of commuters, and the city's cost of compensating the operators for the fare revenue lost.

### Requirement 4: Childcare_Tool (托育)

1. THE player SHALL set, per city, the childcare allowance per child per month and the public or quasi-public childcare places, within Documented_Limits (the places a city can open per year, sourced, or the budget).
2. THE Engine SHALL lower the childcare cost of households with young children (by the allowance, and by the price difference between public and private care for the children who get a place), per district by Household_Profile_Data.
3. WHERE a sourced effect exists (for example on mothers' employment or on births), it MAY be added as a range; otherwise the tool SHALL change costs only and say so.

### Requirement 5: Elder_Care_Tool (長照)

1. THE player SHALL set, per city, the long-term care places (day care and home care) and the city's top-up of the care copayment, within Documented_Limits.
2. THE Engine SHALL lower the care cost of households with an older member who needs care, and the unpaid care hours of family members where a sourced conversion exists (as a range), per district by Household_Profile_Data.

### Requirement 6: Renewal_Tool (都市更新)

1. THE player SHALL set, per city and year, the dwellings approved for urban renewal and the floor-area bonus cap, within the statutory limits (Urban Renewal Act and the city rules, sourced).
2. THE Engine SHALL add dwellings to the housing stock after the sourced time from approval to completion (a range), move the residents of buildings under construction out for the building period (to the rental market of nearby districts), and change rents through the stock.
3. THE dialog SHALL state that effects arriving after 2025Q4 are not shown, with the number of dwellings still to be completed at the end of the game.
4. Who benefits and who bears the cost SHALL be shown with the same detail (for example owners in the project, tenants of the buildings, neighbours, the city budget for any subsidy) (`neutrality.md`).

### Requirement 7: Living_Cost and the ghosts

1. THE Engine SHALL compute the Living_Cost burden of each district and quarter (a new indicator, with its Cause breakdown by tool) from rent, childcare, elder care and transport, for each household type of Household_Profile_Data.
2. THE ghost count SHALL count residents above the Living_Cost_Line in addition to the rent line and the commute line, without counting a resident twice (the overlap rule of `simulation.md` extended to three lines), after the user approves the new ghost rule (Requirement 1.2).
3. THE Living_Cost_Line SHALL be sourced (for example a published affordability measure of Taiwan) or `gap` with an assumption and a range, and SHALL be shown in the City report with its source.

### Requirement 8: The life story

1. THE Personal_Ledger SHALL gain the childcare and care lines (after the subsidies of each track) and the transport line SHALL follow the Fare_Tool.
2. THE child and parent-care Life_Events SHALL show the new costs of both versions; a childcare place and a care place SHALL be Applications with odds from the places of each track, as the existing Applications, with texts drafted for approval.

### Requirement 9: Tests

1. Property tests: no accepted setting outside a Documented_Limit; spending within the Annual_Budget every year; the zero-delta identity with all rules; the Living_Cost Cause breakdown sums to the value.
2. Unit tests of each new rule by hand, the save migration of Requirement 3.1, and the backtest.
