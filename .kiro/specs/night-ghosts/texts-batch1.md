# night-ghosts texts, batch 1 (draft, 2026-11-30): Missions, Citizens, Huang's household

Drafted by Claude Code for task 6 (6.1, 6.3); approved by the user on 2026-11-30 (「第一批核准」). Self-review: no banned terms; no praise or blame of the player; lines that read the cost-of-living burden do not claim which cost changed (it can move through rent, childcare, care or fares). Placeholders are filled from the game state only:
`{area}` district or city name, `{district}`, `{city}`, `{target}`, `{value}` (a difference from real history, always shown as a positive number with the word for its direction), `{now}`, `{deadline}`, `{quarter}`, `{n}`, `{tools}`, `{name}`.

## 1. Mission titles (one per type)

| Type | 繁體中文 | English |
|---|---|---|
| fewerAbove | {area}：超過界線的人比真實歷史少 {target} 人 | {area}: {target} fewer people above a line than in real history |
| rentBurden | {area}：房租負擔比真實歷史低 {target} 個百分點 | {area}: rent burden {target} points below real history |
| livingCost | {area}：生活開銷負擔比真實歷史低 {target} 個百分點 | {area}: cost-of-living burden {target} points below real history |
| metroRiders | {area}：捷運進站人次比真實歷史多 {target}% | {area}: MRT entries {target} % above real history |

## 2. Current value (two forms per type, by direction)

| Type | Better than real history | Worse than real history |
|---|---|---|
| fewerAbove | 比真實歷史少 {value} 人 / {value} fewer than real history | 比真實歷史多 {value} 人 / {value} more than real history |
| rentBurden, livingCost | 比真實歷史低 {value} 個百分點 / {value} points below real history | 比真實歷史高 {value} 個百分點 / {value} points above real history |
| metroRiders | 比真實歷史多 {value}% / {value} % above real history | 比真實歷史少 {value}% / {value} % below real history |
| (no difference) | 和真實歷史相同 / the same as real history | |

## 3. Mission states and dialog labels

| Key | 繁體中文 | English |
|---|---|---|
| offerTitle | 今天的請求 | Today's requests |
| accept | 接下這個任務 | Accept this mission |
| decline | 今天不接 | Not today |
| openTitle | 進行中的任務（最多 2 個） | Open missions (at most 2) |
| easy / hard | 較容易 / 較難 | Easier / Harder |
| deadline | 期限：{deadline}（{n} 季內） | Deadline: {deadline} (within {n} quarters) |
| open | 現在{now}・還有 {n} 季 | Now {now} · {n} quarters left |
| met | {quarter} 達成：{now}。 | Met in {quarter}: {now}. |
| notMet | 期限 {deadline} 到了，沒有達成：現在{now}，目標是 {target}。 | The deadline {deadline} has passed without the target: now {now}, target {target}. |
| tools | 在這裡會影響這個結果的政策：{tools}。要用哪些、調多少，由你決定。 | Policies that move this result here: {tools}. Which to use, and how much, is up to you. |
| targetNote | 目標是遊戲用模擬試算出來的：較容易的約是單一政策能做到的四成，較難的約七成。遊戲規則，不是政策目標。 | Targets come from the game's own simulation runs: an easier one is about four tenths of what a single policy can do here, a harder one about seven tenths. Game rule, not a policy target. |
| ghostsNote | 期限到了沒有達成，當晚這裡會多 {n} 個任務幽靈，下一天的時間少 30 秒。 | If the deadline passes without the target, {n} mission ghosts appear here that night and the next day is 30 seconds shorter. |
| full | 已經有 2 個進行中的任務。其中一個達成或到期後，才會有新的請求。 | Two missions are open. New requests come when one is met or its deadline passes. |

## 4. Citizen lines (by Concern and state; two lines each, one is picked)

`{value}` is the difference of the Concern's result from real history.

### Rent (小美 Mei, 阿豪 Hao)

| State | 繁體中文 | English |
|---|---|---|
| better | 這一季{district}的房租負擔比真實歷史低 {value} 個百分點。多出來的錢，我先存起來。 | This quarter the rent burden in {district} is {value} points below real history. I'm saving what's left over. |
| better | 續約的時候，房租漲得沒有我擔心的那麼多。這個月鬆一點。 | When I renewed, the rent went up less than I feared. This month is a little easier. |
| same | {district}的房租負擔和真實歷史差不多。我還是每個月算著過。 | The rent burden in {district} is about the same as in real history. I still count every month. |
| same | 房租還是占掉收入的一大塊，跟以前一樣。 | Rent still takes a big part of my income, as before. |
| worse | 這一季{district}的房租負擔比真實歷史高 {value} 個百分點。我在想要不要搬遠一點。 | This quarter the rent burden in {district} is {value} points above real history. I'm thinking about moving further out. |
| worse | 房東說附近的房租都漲了。我把外食改成自己煮。 | My landlord says rents nearby have gone up. I've started cooking at home instead of eating out. |

### Commute (小婷 Ting, Kai)

| State | 繁體中文 | English |
|---|---|---|
| better | {city}搭捷運的人比真實歷史多 {value}%。早上的車廂擠一點，但大家都在搭。 | {value} % more people ride the MRT in {city} than in real history. Morning trains are a bit fuller, and everyone is on them. |
| better | 越來越多同事改搭捷運上班。 | More of my colleagues take the MRT to work now. |
| same | 通勤和以前一樣，每天搭捷運過河。 | My commute is the same as before: the MRT across the river every day. |
| same | 捷運上的人和平常差不多。 | The MRT is about as full as usual. |
| worse | {city}搭捷運的人比真實歷史少 {value}%。有些同事改騎機車了。 | {value} % fewer people ride the MRT in {city} than in real history. Some colleagues have switched to scooters. |
| worse | 車廂空了一點，不過路上的時間沒有變短。 | The trains are a little emptier, but the trip takes no less time. |

### Childcare (黃 Huang)

| State | 繁體中文 | English |
|---|---|---|
| better | 這一季{district}家庭的生活開銷負擔比真實歷史低 {value} 個百分點。每個月的開銷壓力小一點了。 | This quarter the cost-of-living burden of households in {district} is {value} points below real history. The monthly bills weigh a bit less. |
| better | 月底記帳的時候，赤字那一欄沒那麼刺眼了。 | When we do the accounts at the end of the month, the red figures stand out less. |
| same | 托育費還是家裡最大的開銷之一。 | Childcare is still one of our largest costs. |
| same | 跟以前差不多，我們還在排公共托育。 | About the same as before; we are still on the waiting list for public childcare. |
| worse | 這一季{district}家庭的生活開銷負擔比真實歷史高 {value} 個百分點。我們在討論誰要減少工作時間來帶孩子。 | This quarter the cost-of-living burden of households in {district} is {value} points above real history. We are talking about which of us should work less to look after the children. |
| worse | 每個月的開銷又多了一些，托育費還是最大的一筆。 | The monthly bills have grown a little again; childcare is still the largest of them. |

### Elder care (林 Lin, 72)

| State | 繁體中文 | English |
|---|---|---|
| better | 這一季{district}的生活開銷負擔比真實歷史低 {value} 個百分點。手頭寬一點，我比較敢請人來幫忙。 | This quarter the cost-of-living burden in {district} is {value} points below real history. With a little more to spare, I feel easier asking for help. |
| better | 居家服務的人固定來幫忙，我自己出門比較放心。 | The home-care worker comes regularly now; I feel safer going out on my own. |
| same | 照顧的費用和以前差不多，我還是盡量自己來。 | Care costs about the same as before; I still do as much as I can myself. |
| same | 日子照舊。膝蓋不太好，買菜要慢慢走。 | Life goes on as before. My knees are not good, so I walk slowly to the market. |
| worse | 這一季{district}的生活開銷負擔比真實歷史高 {value} 個百分點。手頭緊一點，請人幫忙只好少請幾次。 | This quarter the cost-of-living burden in {district} is {value} points above real history. Money is tighter, so I ask for help less often. |
| worse | 我在想，要不要搬去和孩子住。 | I'm wondering whether to move in with my children. |

## 5. Citizen requests, met and not met (by Concern)

| Concern | Moment | 繁體中文 | English |
|---|---|---|---|
| rent | ask | 可以讓{district}的房租負擔在 {deadline} 前比真實歷史低 {target} 個百分點嗎？用什麼方法，由你決定。 | Could the rent burden in {district} be {target} points below real history by {deadline}? How is up to you. |
| rent | met | 到 {quarter}，{district}的房租負擔比真實歷史低了 {value} 個百分點。這個月我多存了一點。 | By {quarter}, the rent burden in {district} is {value} points below real history. I saved a little more this month. |
| rent | notMet | {deadline} 到了，{district}的房租負擔{now}。日子還是要過。 | {deadline} has come; the rent burden in {district} is {now}. Life goes on. |
| commute | ask | 可以在 {deadline} 前，讓{city}搭捷運的人比真實歷史多 {target}% 嗎？用什麼方法，由你決定。 | Could {target} % more people ride the MRT in {city} than in real history by {deadline}? How is up to you. |
| commute | met | 到 {quarter}，{city}搭捷運的人比真實歷史多了 {value}%。車廂裡熟面孔變多了。 | By {quarter}, {value} % more people ride the MRT in {city} than in real history. I see more familiar faces on the train. |
| commute | notMet | {deadline} 到了，{city}搭捷運的人{now}。我還是每天搭同一班車。 | {deadline} has come; MRT riders in {city} are {now}. I still take the same train every day. |
| childcare | ask | 可以在 {deadline} 前，讓{district}家庭的生活開銷負擔比真實歷史低 {target} 個百分點嗎？托育費是我們家最大的負擔之一。 | Could the cost-of-living burden of households in {district} be {target} points below real history by {deadline}? Childcare is one of our largest costs. |
| childcare | met | 到 {quarter}，{district}的生活開銷負擔比真實歷史低了 {value} 個百分點。我們這個月沒有動到存款。 | By {quarter}, the cost-of-living burden in {district} is {value} points below real history. We did not touch our savings this month. |
| childcare | notMet | {deadline} 到了，{district}的生活開銷負擔{now}。我們還在想辦法。 | {deadline} has come; the cost-of-living burden in {district} is {now}. We are still working it out. |
| elderCare | ask | 可以在 {deadline} 前，讓{district}的生活開銷負擔比真實歷史低 {target} 個百分點嗎？照顧的費用，對我這種一個人住的老人家很重。 | Could the cost-of-living burden in {district} be {target} points below real history by {deadline}? Care costs weigh heavily on someone my age who lives alone. |
| elderCare | met | 到 {quarter}，{district}的生活開銷負擔比真實歷史低了 {value} 個百分點。我這週請人來幫忙打掃了。 | By {quarter}, the cost-of-living burden in {district} is {value} points below real history. I asked someone to help me clean this week. |
| elderCare | notMet | {deadline} 到了，{district}的生活開銷負擔{now}。我還是慢慢來。 | {deadline} has come; the cost-of-living burden in {district} is {now}. I'm taking it slowly, as always. |

## 6. Huang's household (citizens.json)

| Field | Now | Proposed |
|---|---|---|
| household | 夫妻和兩個小孩，租屋 / couple with two children, renting | 夫妻和兩個小孩（小的未滿 2 歲），租屋 / couple with two children (the younger under 2), renting |
| intro (added sentence) | — | 小的那個還不到 2 歲，托育費是家裡很大的一筆開銷。 / The younger one is not yet 2, and childcare is one of the family's largest costs. |
