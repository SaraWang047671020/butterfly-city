# city-memory texts, batch 3 (2026-12-03): the Mystery_Line, the memo, the letters, the names

Drafted by Claude Code for task 5.3; approved by the user on 2026-12-03 with batch 4 (「文字核准」), the invented names included. Batch 2 was approved on 2026-12-03 (「第二批核准」).

**Rules kept**
- The memo and the letters are invented and labelled as such. Every number in them comes from the game state.
- The letters speak of a life, not of a culprit. They never blame the player or name a real agency, party or person.
- The writer is a composite resident with one of the invented names, picked by the game's seed. The same game always gives the same name.
- The letters follow the larger part of the group: people above a line, or people who moved out.

**Placeholders:** `{district}`, `{quarter}`, `{from}` (the first quarter of the Hidden_Cost), `{persons}`, `{aboveLine}`, `{movedOut}`, `{delta}`, `{city}`, `{name}`, `{tools}`.

## 1. The six steps of the Mystery_Line

| Step | Title (繁體中文 / English) | Text (繁體中文) | Text (English) |
|---|---|---|---|
| 1 report | CITY CORE 的報告和完整數字 / CITY CORE's report and the full numbers | CITY CORE 說{city}的平均指標穩定。同一季，{district}比真實歷史多 {persons} 人超過界線或搬離。 | CITY CORE says {city}'s averages are stable. In the same quarter, {district} has {persons} more people than real history above a line or moved out. |
| 2 records | 碰到這一區的政策紀錄 / The policy records that reached this district | 從 {from} 起，這些政策在{district}和真實歷史不同：{tools}。 | From {from} on, these policies differ from real history in {district}: {tools}. |
| 3 values | {district}這些年的數字 / {district}'s numbers over the years | 從 {from} 到 {quarter}，{city}的平均和真實歷史相差不到報告上的一格；{district}超過界線的人多了 {aboveLine} 人，搬離的人多了 {movedOut} 人。 | From {from} to {quarter}, {city}'s averages differ from real history by less than a step of the report; in {district}, {aboveLine} more people are above a line and {movedOut} more moved out. |
| 4 memo | CITY CORE 的內部備忘錄（虛構） / A CITY CORE internal memo (invented) | (section 2) | (section 2) |
| 5 letters | 一位居民的兩封信（虛構） / Two letters from a resident (invented) | (section 3) | (section 3) |
| 6 people | 被留下的人 / The people left behind | {district}：比真實歷史多 {aboveLine} 人超過房租、通勤或生活開銷的界線，多 {movedOut} 人搬離。平均數裡看不見他們。 | {district}: {aboveLine} more people than real history above a rent, commute or cost-of-living line, and {movedOut} more who moved out. The averages do not show them. |

Step 2 lists the tools whose records reached the district (names only, as the Missions do). It does not say which one caused what; the "Why?" breakdown of the numbers does that.

## 2. The CITY CORE internal memo (invented)

| Part | 繁體中文 | English |
|---|---|---|
| header | CITY CORE 內部備忘錄（虛構）・{quarter} | CITY CORE internal memo (invented) · {quarter} |
| subject | 主旨：{district}的資料處理 | Subject: data handling for {district} |
| body | 依照目前的目標「提升平均指標」，{district}有 {persons} 筆和平均不一致的樣本，不列入季度報告，以免影響整體判讀。 | Under the current goal, "raise the averages", {persons} samples of {district} that do not match the average are kept out of the quarterly report so as not to distort the overall reading. |
| advice | 建議：維持目前的處理方式。 | Recommendation: keep the current handling. |

## 3. The two letters (invented, by the larger part of the group)

### When most of the group is above a line

| Letter | 繁體中文 | English |
|---|---|---|
| first | 我住在{district}。這兩年房租和生活開銷一直往上，我把能省的都省了，還是不夠。新聞說城市的平均很好，我不知道我算在哪裡。——{name} | I live in {district}. For two years the rent and the cost of living kept rising; I cut everything I could, and it is still not enough. The news says the city's averages are good. I don't know where I am counted. — {name} |
| second | 又寫信了。我隔壁的鄰居，還有樓下的那一家，日子都和我差不多。如果這座城市在算平均的時候，也能算到我們就好了。——{name} | Writing again. My neighbour next door and the family downstairs live much like me. I wish that when this city works out its averages, it would count us too. — {name} |

### When most of the group moved out

| Letter | 繁體中文 | English |
|---|---|---|
| first | 我以前住在{district}。房租漲到付不起，我們搬到更遠的地方，現在每天要多花一個小時通勤。——{name} | I used to live in {district}. The rent rose beyond what we could pay, so we moved further out; now I spend an extra hour commuting every day. — {name} |
| second | 我回去看過舊家那條街。熟悉的人少了很多。我想知道，城市的紀錄裡，還記不記得我們住過那裡。——{name} | I went back to the street of our old home. Far fewer familiar faces. I'd like to know whether the city's records still remember that we lived there. — {name} |

## 4. The invented names (data/config/city-memory.json)

王美玲 Wang Mei-ling, 林志明 Lin Chih-ming, 張雅婷 Chang Ya-ting, 李建宏 Li Chien-hung, 陳怡君 Chen Yi-chun, 黃俊傑 Huang Chun-chieh.

These are common names. None is the name of a public person on the Banned_Term_List (checked by the file test). With the texts, they are labelled as invented composite residents. Their status turns to approved with this batch.

## Notes for the user

1. **"Raise the averages" in the memo is CITY CORE's own goal.** It is the character's framing of the design document ("treats quantifiable efficiency as success"), in quotation marks, and refers to no real policy goal.
2. **The letters do not say who is responsible.** They describe the writer's life and ask to be counted. "The news says the city's averages are good" refers to the game's own CITY CORE reports.
3. **Banned terms:** none found in this batch.
