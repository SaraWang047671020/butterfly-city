# city-memory texts, batch 2 (2026-12-03): Anomaly records, the night marker, Policy_Records

Drafted by Claude Code for task 5.2; approved by the user on 2026-12-03 (「第二批核准」). Batch 1 (CITY CORE) was approved on 2026-12-03 (「第一批核准」), the level-3 tone included.

**Rules kept**
- The records are written in the game's own voice. They state what happened in the simulation, with its numbers, and never judge the player.
- Invented items (a resident's remark, the night marker) are labelled 「虛構」 / "invented".
- No real person, agency or party is named.
- A district, a tool and a number always come from the game state.

**Placeholders:** `{quarter}`, `{district}`, `{city}`, `{persons}`, `{aboveLine}`, `{movedOut}`, `{tool}`, `{area}`, `{change}`, `{unit}`, `{delta}`, `{n}`, `{recordQuarter}`.

## 1. Anomaly records by stage (City_Archive, tab "城市記憶")

| Stage | 繁體中文 | English |
|---|---|---|
| normal | {quarter}：CITY CORE 的報告裡，{district}有一筆數字無法核對，報告用平均值補上了它。 | {quarter}: in CITY CORE's report, a figure of {district} could not be checked, and the report filled it with the average. |
| dissonance | {quarter}：{district}居民說的，和 CITY CORE 的報告對不上。報告說平均沒有變化；這一區比真實歷史多 {persons} 人超過界線或搬離。 | {quarter}: what residents of {district} say does not match CITY CORE's report. The report says the average has not changed; this district has {persons} more people than real history above a line or moved out. |
| dissonance (a resident, invented) | 「大家都在講房租的事，可是報告上什麼都看不出來。」 | "Everyone is talking about the rent, but you can't see anything in the report." |
| absence | {quarter}：{district}有 {persons} 位居民，在 CITY CORE 的資料庫裡找不到紀錄。 | {quarter}: {persons} residents of {district} have no record in CITY CORE's database. |
| absence (the line opens) | 城市記憶裡多了一條線索：{district}。 | A new lead in the city's memory: {district}. |
| echo | {quarter}：{district}的情況，和 {recordQuarter} 的一筆政策紀錄重疊：{tool}從那一季起和真實歷史不同。 | {quarter}: what happens in {district} overlaps with a policy record of {recordQuarter}: from that quarter on, {tool} differs from real history. |
| reveal | {quarter}：CITY CORE 開始為{district}的報告解釋自己：它把這一區的部分居民列為「無效樣本」。 | {quarter}: CITY CORE begins to explain itself about its report on {district}: it lists some of the district's residents as "invalid samples". |
| ended | {quarter}：{district}被留下的人，回到和真實歷史相同或更少；這裡的異象不再推進。 | {quarter}: the people left behind in {district} are back to real history or fewer; the anomaly here no longer advances. |

## 2. The night marker (absence and later)

| Key | 繁體中文 | English |
|---|---|---|
| markerName | 資料庫裡找不到的居民 | A resident not in the database |
| markerPanel | 這位居民住在{district}，但 CITY CORE 的資料庫裡沒有他的紀錄。這一區比真實歷史多 {persons} 人超過界線或搬離。（標記是虛構的；人數來自模擬。） | This resident lives in {district}, but CITY CORE's database has no record of them. The district has {persons} more people than real history above a line or moved out. (The marker is invented; the number comes from the simulation.) |
| cardEntry | {district}・資料庫裡找不到的居民 | {district} · a resident not in the database |

## 3. Policy_Records (City_Archive, tab "城市記憶")

| Key | 繁體中文 | English |
|---|---|---|
| tabTitle | 城市記憶 | City memory |
| tabIntro | 你的每一次政策調整都記在這裡：改了什麼，以及之後的平均和平均背後的人。 | Every change of your policies is recorded here: what changed, and what followed for the averages and for the people behind them. |
| recordsHead | 政策紀錄 | Policy records |
| anomaliesHead | 異象紀錄 | Anomaly records |
| recordMore | {quarter}・{tool}・{area}：比真實歷史多 {change} {unit} | {quarter} · {tool} · {area}: {change} {unit} more than real history |
| recordLess | {quarter}・{tool}・{area}：比真實歷史少 {change} {unit} | {quarter} · {tool} · {area}: {change} {unit} less than real history |
| recordSame | {quarter}・{tool}・{area}：回到和真實歷史相同 | {quarter} · {tool} · {area}: back to real history |
| recordAfter | 到 {quarter}：{city}的平均{unit}和真實歷史相差 {delta}；碰到的 {n} 個區，比真實歷史多 {persons} 人超過界線或搬離。 | By {quarter}: {city}'s average {unit} differs from real history by {delta}; in the {n} districts it reached, {persons} more people than real history are above a line or moved out. |
| noRecords | 還沒有政策紀錄。你和真實歷史做得一樣時，這裡是空的。 | No policy records yet. While your policies follow real history, this list is empty. |
| noLine | 到 2025 年第 4 季，城市記憶裡沒有出現需要調查的線索。 | By 2025 Q4, no lead in the city's memory called for an investigation. |

## Notes for the user

1. **"Echo" names the earliest Policy_Record that reached the district.** It states the overlap (same district, from that quarter on). It does not say the record caused the anomaly in words; the causes are shown by the "Why?" breakdown of the numbers, as everywhere in the game.
2. **"Reveal" quotes CITY CORE's term "invalid samples".** The quotation marks show that it is the character's term, not the game's.
3. **`noLine` uses no praise.** It does not say the player did well.
4. **Banned terms:** none found in this batch.
