---
inclusion: always
---

# Product: Butterfly City

## One-liner

A virtual city built from real open data for the 41 districts of Taipei City and New Taipei City. The player becomes mayor in 2015, lives through events that really happened, rewrites ten years with their own policies, and finally compares their Taipei metro area with the real one.

Built for Kiroween 2026, Costume Contest track. Solo developer.

## Users and positioning

- **Users**: participatory budgeting voters; civics and general-education teachers and students.
- **Positioning**: a *policy consequence previewer*. Existing budget simulators only count money. Butterfly City shows who gets left behind after the money is spent.
- **Goals**: immersive, grounded in objective data, and genuinely educational.
- **Focus**: housing affordability in the two cities: rent, purchase price, commute and displacement. All five policy tools act on it.

## Player role

- The player is a fictional **joint mayor of Taipei and New Taipei**, controlling all 5 policy tools across both cities.
- Central-government policies (e.g., the New Youth Housing Loan, TPASS, central bank credit controls, interest rate changes) are **events**, not player controls.
- The rail network (MRT and LRT openings) and TOD zoning rules follow real history. They are baseline data and, where relevant, event cards. The player does not control them.

## Modes

| Mode | Status | Description |
|---|---|---|
| Historical | **MVP** | 2015 Q1 → 2025 Q4, one turn per quarter, 44 turns. Real events occur on their real dates. |
| Future | Later | 2026 → 2036. Events occur randomly at historical frequencies (seeded). |
| Live | If time allows | Daily news classified into events. Known conflict: requires a scheduled job (e.g., GitHub Actions) to fetch and produce JSON, and a rule-based classifier (no AI). Not designed yet. |

### Turn flow

- Time only advances when the player presses **Next quarter** or **Fast-forward one year**.
- Fast-forward automatically stops at major events.
- Events do not present player choices in the MVP. In Historical mode an event's effect is already in the real baseline, so an event never adds to or subtracts from an indicator directly. It can only change how strongly the player's policy differences act, or it is shown as narrative and explanation (see `simulation.md`).
- The player can adjust policies at any time. Every adjustment is recorded on a **policy timeline**.
- Progress is saved in the browser so the player can continue the next day.

## Policy tools (3 domains, 8 tools)

| Domain | Tool |
|---|---|
| Housing | Social housing construction |
| Housing | Sublease and rental management program (包租代管) |
| Housing | Rent subsidy |
| Housing | Vacant / multiple-home holding tax |
| Housing | Urban renewal |
| Transport | Public transport fares (the commuter pass subsidy and the single-ride fares) |
| Care | Childcare |
| Care | Long-term care |

The focus is the cost of living in the two cities: housing first, then transport and care (more-policies spec, approved by the user on 2026-11-25). MRT extension, TOD floor-area bonus, and parks, green space and street trees were removed. Real MRT openings, TOD rules and environmental data may still appear in the real baseline or as event cards, but the player cannot change them.

Each tool has: a cost at realistic magnitude, a time lag, primary effects, an allowed adjustment range, and cited parameter sources (see `simulation.md`).

At the start, every tool is set to its **real historical value**. The player adjusts up or down from reality.

### Budget

- One budget per year. The total equals the real historical spending on these 5 tools for that year.
- The player can only reallocate within that total. The budget can never be overspent, and each tool stays within its own allowed range (see `simulation.md`).
- Revenue from the holding tax flows back into the budget: the revenue above real history of a year is added to the next year's budget, and a lower rate lowers it (housing-tools Requirement 5.4, user approval 2026-11-24). Every tool is active since housing-tools (2026-11-25); the only limits are documented ones (`simulation.md`), so the budget is the constraint that forces choices.

## Events

- MVP event library: real events from 2015–2025, e.g., the House and Land Consolidated Income Tax, COVID-19, interest rate hikes and cuts, central bank credit controls, TPASS, the New Youth Housing Loan, earthquakes.
- Each event card has: real date, type, affected indicators, impact magnitude measured from data at the time, and source links. The measured impact explains what happened; it is already in the real baseline and is not applied a second time.
- Event card text describes **what happened only** (see `neutrality.md`).

## Citizens and ghosts (the Halloween theme is functional)

- At the start, the player **creates a Character** (play-loop spec): name, pronouns and look; where they grew up (born in Taipei, born in New Taipei, or moved from elsewhere in Taiwan); an occupation with its real regular monthly earnings (DGBAS, 2015–2025); and how they live (renting, or with family in the family's city) in a chosen district. The Character file is `data/config/characters.json`.
- Each quarter shows the Character's rent burden and commute time (the character chip and "My life"), computed from Engine output, the real earnings of the occupation and the rent of a small home (registered leases). Pronouns and look never change a number.
- Life decisions are made over time in "My life" (move home, change job, a partner of any gender moves in or out, marriage where the law of that quarter allows it, a child joins, a parent moves in or out); each shows the Character's numbers with and without the decision and changes no Engine result.
- The six fixed personas of the story-layer spec stay in the game as citizens: they stand in the city in Walk_Mode and appear in the People tab of the City report, e.g.:
  - 25-year-old renter living in Zhonghe, commuting to Xinyi
  - Elderly resident living alone in Wanhua
  - Dual-income family in Banqiao
  - Commuter in Tamsui
  - Small shop owner in Da'an
- Character and citizen updates are generated from **fixed text templates**. Generated text may be added later under the rules of "Direction after phase 1" below; every number still comes from the Engine.
- **A ghost is a person hidden by averages.** A resident becomes a ghost when rent burden or commute time crosses a cited threshold, when the household's cost of living (rent, childcare, elder care and transport) crosses a stated line, or when they are forced to move out. (Cost-of-living line approved by the user on 2026-11-25, more-policies spec.)
- The number of ghosts in each district is determined by simulation output. One ghost represents a fixed number of residents (default 1,000). Each district has a display cap, and the exact total is always shown as a number. Never place a ghost for decoration. **Exception (night-ghosts spec, approved by the user on 2026-11-24): Mission_Ghosts are a game element added at night for a Mission not met; they look different, are counted separately, are named as a game element in the legend, and never change a simulation number.**

## Day, night and Missions (night-ghosts spec, done 2026-11-30)

- **A quarter is a day and a night.** The day is the decision step with a Day_Timer (5 minutes by default; pause, +2 minutes, 3, 5 or 8 minutes, or no timer; WCAG 2.2.1). When it runs out, or on Next quarter, the quarter is computed; the night starts with the Quarter_Brief and lets the player walk the night city until "Start the day".
- **Missions name an outcome, never a setting** (user decision 2026-11-24): fewer people above a line, a lower rent or cost-of-living burden in a district, more MRT entries in a city, with a Deadline of 4 to 8 quarters. Targets are 40 % (easier) or 70 % (harder) of what one policy can do there, measured with the Engine (`npm run missions`); they are game rules, not policy targets. At most 2 are open; the player may decline. Ghosts of the folklore places, Kind B ghosts, composite residents and citizens ask for them; Kind C places and memorial points never do.
- **The simulation's ghosts appear at night only.** A Mission not met at its Deadline adds Mission_Ghosts that night (the exception above) and shortens the next day by 30 seconds (never with the timer off); a district whose ghosts reach 8 is darkened and fogged locally, never the whole screen.
- **Places of the night** (Scene_Database `data/config/scenes.json`, every text approved by the user, every fact sourced; `data/NIGHT-SOURCES.md`): Kind A folklore told as legends; Kind B invented local-memory ghosts at real places with sourced Investigations; Kind C Memory_Scenes of real events with no invented words, no ghost count and no task to drive anything away; Memorial_Points (recent cases with private victims) with a date, one sentence and the source only. Headlines that call a place a death spot, name a person or describe violence in detail are not shown in the game. The Heritage_Plan is a choice in the game, not a real listing.
- Citizens talk about what matters most to them (rent, commute, childcare, elder care) by how their outcome compares with real history, and may ask for a Mission.

## City memory and the mystery line (city-memory spec, done 2026-12-03)

- **The city remembers the player's policies.** Every change from real history is a Policy_Record: what changed, and what followed for the city averages and for the people behind them in the districts it reached (City_Archive, "City memory" tab).
- **CITY CORE is an invented AI advisor**, always labelled so. It reports city averages only. Its words are biased in tone and in what they leave out, never in a number, and the game's full numbers always follow them. Its tone grows more defensive (levels 0 to 3) with Anomalies the player leaves unopened and with the choices "keep the records internal" and "leave it to CITY CORE". It stands for no real agency.
- **A Hidden_Cost** (`data/config/city-memory.json`, a game rule, not a policy target): in a district at least 10 more people than real history above a line or moved out, while the city averages stay within the reports' step of real history. Lasting Hidden_Costs become Anomalies in five stages (normal, dissonance, absence, echo, reveal) that never go back; at absence a district gets a night marker (an invented figure, outside the night pressure) and the Mystery_Line opens.
- **The mystery is the player's own decisions only.** Six steps (CITY CORE's report and the full numbers, the policy records, the district's numbers, an invented internal memo, two invented letters, the people left behind) lead to the Truth_Choice, once per game: make the records public, compensate, replan, keep the records internal, or leave it to CITY CORE. Compensate and replan open the Policy_Dialogs of the tools that reached the district with no value preset; the simulation computes the result. No option is called good or bad, and the Ending says only what was chosen. No text suggests that a real government hid anything.

## Visual tone

- Default: a calm, futuristic city command center.
- As social risk rises, dark red tones, signal interference, and ghost silhouettes appear gradually and stay localized.
- No continuous full-screen flicker. All motion respects `prefers-reduced-motion` with static equivalents that carry the same information.

### UI design approval gate

The interface must look exceptionally polished. **Before implementing any UI (layout, palette, typography, map styling, ghost visuals, risk-escalation states), present a visual design proposal and get explicit user approval.** Do not write production UI code until the style is approved. Changes to an approved style also require approval.

## Learning and ending

- **Every number is explainable**: clicking any number opens a "Why?" breakdown into contributing causes, each with a source.
- **Ending**: your Taipei metro area vs. the real one, side by side. It lists who benefited and who was left behind, with international reference cases (Vienna, Singapore, Hong Kong).

## Required disclosure

Shown clearly in the UI:

> Initial data and events come from real open data. Policy outcomes are simulated, not predicted.

## Language

- UI text, README, code comments, and all `.kiro` steering and spec documents: English.
- The game itself is bilingual: English and Traditional Chinese (play-loop spec Requirement 12). District, station and landmark names are romanized in English and in Chinese characters in Traditional Chinese.
- Conversation with the user: Traditional Chinese.

## Direction after phase 1 (user decisions 2026-11-23 and 2026-11-24)

The user's long-term design document `docs/design-proposal/Butterfly_City_Hybrid_Game_Design.md` is the source of later phases. Its features are adapted to these decisions:

1. **Real Taipei and New Taipei stay.** The game keeps the 41 real districts and real 2015–2025 history. A fictional build-your-own city is not planned.
2. **Transit construction:** in Historical mode the metro and TOD rules follow real history, and the chain "transit → land value → rent → displacement" is told with real openings (for example the Circular Line, 2020). Player-built transit belongs to Future mode (2026–2036).
3. **Generated text (AI) may be tried** for narration only: news clippings, letters, the CITY CORE advisor's voice. The Engine decides every number; generated text may only use values of the game state and must pass the Banned_Term_List and the `neutrality.md` review. The site is static (GitHub Pages) with no server, so no API key may reach the browser: text is generated at build time, reviewed and committed, unless a server is added later.
4. **One turn is one quarter.** The open data is quarterly; monthly turns are not planned.
5. The player creates a Character and lives in the city they govern (play-loop spec); life decisions are made over time; a partner of any gender; bad endings are allowed and shown as outcomes, not verdicts.
6. **The Character's life story** (life-story spec, user decisions 2026-11-24): Life_Events ask for a choice about once a year, by the rhythm of a real life (a lease ending, a job offer, a partner, a child, a parent's care, social housing and rent subsidy applications). The Character lives twice: in the player's city and in real history, with the same choices. Policies reach the Character through applications: the odds of social housing and the rent subsidy scale the real, sourced odds by the supply the player's policies create, with one shared draw for both versions, so a different result is caused by the policy only. Each quarter shows both versions side by side, a story text, and at the end of 2025 (or when the Character leaves the two cities) an Ending. Story text is drafted by Claude Code in both languages and approved by the user.
7. **Next specs, in this order** (user decisions 2026-11-24, order changed the same day): `housing-tools` (the sublease and holding-tax tools, documented limits, the budget on screen; done 2026-11-25), then `more-policies` (public transport fares, childcare, elder care, urban renewal, the cost-of-living burden and its ghost line, the childcare and care Applications of the life story; done 2026-11-30), then back to `night-ghosts` (day and night with a timer per quarter, outcome Missions, ghosts at night, folklore places and real historical events chosen by the user, richer citizen talks; done 2026-11-30, see "Day, night and Missions"). Then `city-memory` (user choice 2026-12-03: CITY CORE, Policy_Records, Anomalies, the Mystery_Line and the Truth_Choice; done 2026-12-03, see "City memory and the mystery line"). Decisions: `.kiro/specs/city-memory/decisions.md`. Decisions so far: `.kiro/specs/night-ghosts/decisions.md`.

Candidate later phases from the design document, after play-loop, street-change, life-story and polish: citizen groups and opinion by group, endings that weigh several outcomes, then interest groups and council votes.