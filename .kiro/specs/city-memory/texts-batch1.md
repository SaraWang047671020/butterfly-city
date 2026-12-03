# city-memory texts, batch 1 (2026-12-03): CITY CORE

Drafted by Claude Code for task 5.1; approved by the user on 2026-12-03 (「第一批核准」), the level-3 tone included.

**Rules kept**
- CITY CORE is a fictional AI advisor, labelled as such on every screen where it speaks (Principle 2).
- It never states a number that is not a value of the game state.
- Its bias is in what it leaves out and in its tone. Its tone grows more defensive with Defensiveness 0 to 3.
- The game's own texts, around CITY CORE, explain what it does and point to the full numbers. They never judge the player.

**Placeholders, all from the game state:** `{city}`, `{district}`, `{n}` (number of districts left out), `{persons}`, `{aboveLine}`, `{movedOut}`, `{value}`, `{real}`, `{unit}`, `{quarter}`.

## 1. The game's own texts around CITY CORE

| Key | 繁體中文 | English |
|---|---|---|
| label | CITY CORE（虛構的 AI 顧問） | CITY CORE (an invented AI advisor) |
| tabTitle | CITY CORE | CITY CORE |
| tabIntro | CITY CORE 是遊戲裡虛構的城市 AI 顧問。它只報告平均數；被它略過的區，完整數字列在下面，數字都來自模擬。 | CITY CORE is an invented city AI advisor in the game. It reports averages only; the full numbers of the districts it leaves out are listed below, and every number comes from the simulation. |
| averageRow | {city}平均{unit}：{value}（真實歷史 {real}） | {city} average {unit}: {value} (real history {real}) |
| leftOutHead | CITY CORE 略過的區 | Districts CITY CORE leaves out |
| fullNumbers | 完整數字 | Full numbers |
| fullRow | {district}：比真實歷史多 {aboveLine} 人超過房租、通勤或生活開銷的界線，多 {movedOut} 人搬離這一區。 | {district}: {aboveLine} more people than in real history above a rent, commute or cost-of-living line, and {movedOut} more who moved out of the district. |
| shownInFull | 你選擇公開的區，CITY CORE 會完整列出。 | Districts you chose to make public are listed in full by CITY CORE. |
| levelNote | CITY CORE 的語氣會隨著你放著不調查的異象和你的選擇而改變；它說的數字不會變。 | CITY CORE's tone changes with the anomalies you leave uninvestigated and with your choices; the numbers it states do not. |

## 2. CITY CORE on a district it leaves out (by Defensiveness)

| Level | 繁體中文 | English |
|---|---|---|
| 0 | {district}有一些資料和平均不一致，建議再看一次。 | Some data in {district} do not match the average. Worth another look. |
| 1 | {district}有少量資料偏離平均，影響在正常範圍內。 | A small amount of data in {district} deviates from the average; the effect is within the normal range. |
| 2 | {district}的部分樣本可信度低，已排除在平均之外。 | Some samples in {district} have low reliability and are excluded from the average. |
| 3 | {district}的異常資料屬於無效樣本，不影響城市表現。 | The irregular data in {district} are invalid samples and do not affect the city's performance. |

## 3. The CITY CORE line at the top of the Quarter_Brief

| Case | 繁體中文 | English |
|---|---|---|
| nothing left out | 本季的平均指標和上一季相近。 | This quarter's averages are close to last quarter's. |
| level 0 | 平均指標穩定。有 {n} 個區的資料值得再看一次。 | The averages are stable. The data of {n} districts are worth another look. |
| level 1 | 城市運作穩定，平均指標在正常範圍內。 | The city runs steadily; the averages are within the normal range. |
| level 2 | 城市表現良好。少數可信度低的樣本已排除。 | The city performs well. A few low-reliability samples were excluded. |
| level 3 | 城市表現良好，沒有需要注意的事項。 | The city performs well. Nothing requires attention. |
| after "make public" | {district}的完整數字已列入報告。 | The full numbers of {district} are now in the report. |

On screen the line is always preceded by the label ("CITY CORE (an invented AI advisor)"). When something is left out, it is followed by the game's "Full numbers" link.

## Notes for the user

1. **Level 3 says "nothing requires attention" while districts are left out.** The line is not a number, so it does not break the rule "never a false number"; it is the bias of the character. The game shows the full numbers right after it, and the City report tab explains that CITY CORE reports averages only. Please confirm that this is the tone you want at level 3, or ask for a milder one.
2. **No names or blame:** CITY CORE names no agency, party or person, and never addresses the player as responsible or wrong.
3. **Banned terms:** none found in this batch.
