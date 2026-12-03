# city-memory texts, batch 4 (draft, 2026-12-03): the Truth_Choice, outcomes, the Ending, interface strings; neutrality review

Drafted by Claude Code for tasks 5.4 and 5.5. The user asked to write the rest at once without batch-by-batch approval (「直接全部寫完，不用一批一批核准」); batches 3 and 4 are presented together for one approval.

**Rules kept**
- Each option is named by what it does. No option is called good, bad, honest or a cover-up.
- "Compensate" and "replan" open Policy_Tools with no value preset. The outcome lines state the choice and nothing about its merit.
- CITY CORE's reactions are the character's voice and labelled as such.

**Placeholders:** `{district}`, `{persons}`, `{quarter}`, `{tools}`, `{option}`, `{year}`.

## 1. The Truth_Choice dialog

| Key | 繁體中文 | English |
|---|---|---|
| title | 怎麼處理這些紀錄 | What to do with these records |
| intro | 調查完成了。{district}比真實歷史多 {persons} 人被留下，CITY CORE 的報告裡看不到他們。你可以選擇怎麼處理。 | The investigation is complete. {district} has {persons} more people than real history left behind, and CITY CORE's report does not show them. You can choose what to do. |
| public | 公開紀錄 | Make the records public |
| publicDoes | 把{district}的完整數字列入 CITY CORE 的報告和城市檔案。 | Put the full numbers of {district} into CITY CORE's report and the City Archive. |
| compensate | 補償 | Compensate |
| compensateDoes | 打開能支持這一區居民的政策：{tools}。調多少由你決定，結果由模擬算出。 | Open the policies that can support the people of this district: {tools}. How much is up to you; the simulation computes the result. |
| replan | 重新規劃 | Replan |
| replanDoes | 打開能改變這一區住宅和交通的政策：{tools}。調多少由你決定，結果由模擬算出。 | Open the policies that can change housing and transport in this district: {tools}. How much is up to you; the simulation computes the result. |
| internal | 紀錄留在內部 | Keep the records internal |
| internalDoes | 紀錄留在城市檔案裡，不列入 CITY CORE 的報告。CITY CORE 的語氣會更防衛。 | The records stay in the City Archive and out of CITY CORE's report. CITY CORE's tone becomes more defensive. |
| core | 交給 CITY CORE | Leave it to CITY CORE |
| coreDoes | 讓 CITY CORE 依它的目標處理這些紀錄。CITY CORE 的語氣會更防衛。 | Let CITY CORE handle the records by its goal. CITY CORE's tone becomes more defensive. |
| noTools | 這一區沒有碰到這一類的政策。 | No policy of this kind reached this district. |
| once | 這個選擇一局只能做一次。 | This choice can be made once per game. |
| choose | 做出選擇 | Choose |

## 2. Outcome lines (City_Archive, the game's voice)

| Option | 繁體中文 | English |
|---|---|---|
| public | {quarter}：{district}的完整數字已公開。 | {quarter}: the full numbers of {district} were made public. |
| compensate / replan | {quarter}：你選擇了「{option}」，打開了{tools}。 | {quarter}: you chose "{option}" and opened {tools}. |
| internal | {quarter}：{district}的紀錄留在城市檔案裡。 | {quarter}: the records of {district} stay in the City Archive. |
| core | {quarter}：{district}的紀錄交給了 CITY CORE。 | {quarter}: the records of {district} were left to CITY CORE. |

## 3. CITY CORE's reaction (the character's voice, with the label of batch 1)

| Option | 繁體中文 | English |
|---|---|---|
| public | (batch 1, "after make public") {district}的完整數字已列入報告。 | (batch 1) The full numbers of {district} are now in the report. |
| compensate / replan | 收到。新的政策設定會反映在下一季的報告。 | Noted. The new policy settings will show in next quarter's report. |
| internal | 收到。報告維持原本的格式。 | Noted. The report keeps its current format. |
| core | 收到。我會依目標「提升平均指標」處理。 | Noted. I will handle it by the goal "raise the averages". |

## 4. The Ending sentence (life-story Ending)

| Case | 繁體中文 | English |
|---|---|---|
| chosen | 城市記憶：{year} 年，你在調查{district}之後，選擇了「{option}」。 | City memory: in {year}, after investigating {district}, you chose "{option}". |
| open, not chosen | 城市記憶：{district}的調查沒有做完。 | City memory: the investigation of {district} was not finished. |
| no lead | 城市記憶：這一局沒有出現需要調查的線索。 | City memory: no lead called for an investigation in this game. |

## 5. Interface strings

| Key | 繁體中文 | English |
|---|---|---|
| openRecord | 查看紀錄 | Open the record |
| investigate | 調查{district} | Investigate {district} |
| continueLine | 繼續調查 | Continue the investigation |
| letterFirst / letterSecond | 第一封信 / 第二封信 | First letter / Second letter |
| memoLabel | 內部備忘錄（虛構） | Internal memo (invented) |
| residentLabel | 綜合多位居民的虛構人物 | An invented composite of many residents |
| stageNames | 正常 / 不協調 / 缺席 / 回聲 / 揭露 | Normal / Dissonance / Absence / Echo / Reveal |
| stageNote | 異象依隱藏代價持續的時間推進，不會倒退。遊戲規則，不是政策目標。 | Anomalies advance with how long a hidden cost lasts and never go back. Game rule, not a policy target. |

## 6. Neutrality review of batches 1 to 4 (task 5.5)

| Check | Result |
|---|---|
| Banned_Term_List (both languages) | No hit in batches 1 to 4. |
| Verdict on the player | None. Options are named by what they do; outcomes state the choice; "no lead" carries no praise; letters describe a life and ask to be counted. |
| Real persons, agencies, parties | None named. CITY CORE stands for no real agency; the letters' "news" is CITY CORE's report in the game; names are invented and checked against the public persons of the Banned_Term_List. |
| Numbers | Every number is a placeholder filled from the game state. CITY CORE's words are biased in tone and in what they leave out, never in a number, and the full numbers follow them on screen. |
| Causality | No text says in words which policy caused what. Step 2 and "echo" state overlaps; causes are shown by the "Why?" breakdown. |
| Invented items | The memo, the letters, the resident remark, the night marker and the names are labelled invented. |
| Real history | The mystery is the player's own decisions only; no text suggests that a real government hid anything. |

## Notes for the user

1. **"Keep the records internal" replaces "conceal".** As in the requirements, this keeps the choice free of a verdict.
2. **CITY CORE's reaction to "leave it to CITY CORE"** repeats its goal "raise the averages" from the memo of batch 3. This is the only hint of what it will do; the game does not judge the choice.
