# night-ghosts texts, batch 2 (2026-11-30): Ghost_Lines

Drafted by Claude Code for task 6.2; approved by the user on 2026-11-30 (「第二批核准」), including the 文萌樓 ghost as an old neighbour and the 同歸所 lines. Every line is shown with the label 「虛構」 / "invented" (Requirement 5A.2). Placeholders from the game state only: `{district}`, `{city}`, `{deadline}`, `{quarter}`, `{now}`, and `{mission}` = the approved Mission title of batch 1 (for example 「萬華區：房租負擔比真實歷史低 0.06 個百分點」), so one request line serves every Mission type.

Rules kept: Kind A legends are told as legends (「聽說」 / "they say"); the six places flagged "avoid implying specific deaths" (5.3.13, 5.3.19, 5.3.20, 5.3.22, 5.3.23, 5.3.24) and the Xinhai Tunnel never say that anyone died there; no real person is named; no line blames or praises the player; Kind C places and Memorial_Points have no lines.

Who asks (design): the Kind A ghosts of the roads and transit (5.2, 5.3.23, 5.3.24, 5.3.25) ask for MRT Missions in their city; the Kind B ghosts ask for rent and people-above-a-line Missions in their district; the Model_Ghosts ask for any Mission of their district. The other Kind A ghosts only meet the player and talk.

## 1. Model_Ghosts (composite residents of a district)

| Moment | 繁體中文 | English |
|---|---|---|
| meet | 我們是{district}的一些人，加起來的樣子。白天你看不到我們，平均數把我們藏起來了。 | We are some of the people of {district}, added together. By day you cannot see us; the averages hide us. |
| meet | 晚上好。我們是房租、通勤或生活開銷超過界線的那些人。 | Good evening. We are the people above the rent, commute or cost-of-living line. |
| idle | 有人在算下個月的房租，有人在等末班車。我們都在這裡。 | Someone is counting next month's rent, someone is waiting for the last train. We are all here. |
| idle | 天亮以後我們會散開，回到統計表裡。 | When the sun rises we scatter back into the tables. |
| ask | 我們想請你看看這件事：{mission}，在 {deadline} 前。怎麼做，由你決定。 | We'd like you to look at this: {mission}, by {deadline}. How is up to you. |
| ask | 如果可以的話：{mission}。期限是 {deadline}。 | If you can: {mission}. The deadline is {deadline}. |
| ask | {district}有件事想拜託你：{mission}，{deadline} 前。 | {district} has something to ask of you: {mission}, by {deadline}. |
| met | {quarter}，{mission}——達成了。今晚我們少了幾個。 | {quarter}: {mission} — met. There are fewer of us tonight. |
| met | 我們看到了：現在{now}。 | We saw it: now {now}. |
| notMet | 期限 {deadline} 到了，現在{now}。我們還在這裡。 | The deadline {deadline} has passed; now {now}. We are still here. |
| notMet | 這次沒有到目標，現在{now}。夜還很長。 | The target was not reached this time; now {now}. The night is long. |

## 2. Kind A ghosts that ask (roads and transit)

### 5.2 辛亥隧道 — 招計程車的乘客 / the passenger who hails a taxi

| Moment | 繁體中文 | English |
|---|---|---|
| meet | 聽說很多年來，有人在隧道口招計程車。今晚，招車的是我。 | They say that for many years someone has hailed taxis at the tunnel mouth. Tonight, it's me. |
| meet | 別緊張，我只是要搭一段路。這個城市的傳說，總要有人來演。 | Don't worry, I only need a ride. A city's legends need someone to play them. |
| idle | 計程車越來越少停了。大家都改搭捷運了嗎？ | Fewer taxis stop these days. Is everyone on the MRT now? |
| ask | 我想看到更多人搭車回家：{mission}，在 {deadline} 前。 | I'd like to see more people riding home: {mission}, by {deadline}. |
| ask | 幫我一個忙：{mission}。期限 {deadline}。 | Do me a favour: {mission}. Deadline {deadline}. |
| met | {quarter}，車廂滿了：{now}。我可以在下一站下車了。 | {quarter}, the trains are full: {now}. I can get off at the next stop. |
| notMet | {deadline} 到了，現在{now}。沒關係，我再招一台車。 | {deadline} has come; now {now}. Never mind, I'll hail another taxi. |

### 5.3.23 北宜公路 — 路邊的老婆婆 / the old woman by the road

| Moment | 繁體中文 | English |
|---|---|---|
| meet | 聽說九彎十八拐的夜裡，會有老婆婆在路邊問人的名字。今晚我不問，我只想聊聊。 | They say that on the hairpin bends at night an old woman asks riders their names. Tonight I won't ask; I'd just like to talk. |
| meet | 霧來了，騎慢一點。 | The fog is coming in. Ride slowly. |
| idle | 以前這條路是去宜蘭唯一的路。現在有隧道了，晚上安靜很多。 | This used to be the only road to Yilan. Now there is a tunnel, and the nights are much quieter. |
| ask | 我想看到大家少走這條夜路，多搭車：{mission}，{deadline} 前。 | I'd like fewer people on this road at night and more on the trains: {mission}, by {deadline}. |
| ask | 老人家拜託一件事：{mission}。期限 {deadline}。 | An old woman's request: {mission}. Deadline {deadline}. |
| met | {quarter}，{now}。今晚路上的機車燈少了。 | {quarter}: {now}. Fewer scooter lights on the road tonight. |
| notMet | {deadline} 到了，現在{now}。我會在路邊多站一會兒。 | {deadline} has come; now {now}. I'll stand by the road a little longer. |

### 5.3.24 陽金公路 — 山上的霧 / the mountain fog

| Moment | 繁體中文 | English |
|---|---|---|
| meet | 網路上說這條路「很陰」。其實大多時候，只是我——霧。 | The internet says this road is haunted. Most of the time it's just me — the fog. |
| meet | 我看不清楚你，你也看不清楚我。開大燈吧。 | I can't see you clearly, and you can't see me. Turn on your headlights. |
| idle | 山上的溫泉還冒著煙，跟我是親戚。 | The hot springs up the mountain are still steaming. We're related. |
| ask | 我想讓路上的車少一點：{mission}，在 {deadline} 前。 | I'd like fewer cars on the road: {mission}, by {deadline}. |
| met | {quarter}，{now}。今晚我可以散開一點了。 | {quarter}: {now}. I can thin out a little tonight. |
| notMet | {deadline} 到了，現在{now}。明天我還會在。 | {deadline} has come; now {now}. I'll be here again tomorrow. |

### 5.3.25 淡金公路 — 海風裡的遊魂 / the wanderer in the sea wind

| Moment | 繁體中文 | English |
|---|---|---|
| meet | 聽說這條海邊的路上有遊魂。我只是喜歡吹海風。 | They say spirits wander this coastal road. I just like the sea wind. |
| meet | 車開得好快。你們都在趕什麼？ | The cars go so fast. What are you all rushing for? |
| idle | 從淡水到金山，我一晚可以走好幾趟。 | From Tamsui to Jinshan, I can walk it several times a night. |
| ask | 我想看到更多人搭捷運到海邊：{mission}，{deadline} 前。 | I'd like to see more people take the MRT to the sea: {mission}, by {deadline}. |
| met | {quarter}，{now}。淡水站的人好多。 | {quarter}: {now}. So many people at Tamsui station. |
| notMet | {deadline} 到了，現在{now}。我再吹一會兒風。 | {deadline} has come; now {now}. I'll stay in the wind a little longer. |

## 3. Kind A ghosts that only meet and talk

| Place | Moment | 繁體中文 | English |
|---|---|---|---|
| 5.1 三芝飛碟屋 | meet | 聽說這裡以前有一排像飛碟的房子。我一直在等它們起飛。 | They say a row of houses like flying saucers stood here. I've been waiting for them to take off. |
| 5.1 | meet | 你是來看飛碟的嗎？它們拆掉了，我還沒走。 | Did you come for the saucers? They were torn down; I haven't left. |
| 5.1 | idle | 外國記者說這裡是鬼城。我覺得只是蓋到一半。 | Foreign reporters called this a ghost town. I think it was just never finished. |
| 5.1 | idle | 如果它們真的起飛，我想坐窗邊。 | If they ever do take off, I want a window seat. |
| 5.3.4 仙跡岩 | meet | 聽說呂洞賓在這裡踩了一腳，留下腳印。我是那天被嚇跑的山風。 | They say Lü Dongbin stamped here and left a footprint. I'm the mountain wind that ran off that day. |
| 5.3.4 | meet | 腳印在上面，爬上去要慢慢走。 | The footprint is up there; take the climb slowly. |
| 5.3.4 | idle | 對面的蟾蜍山，聽說就是那隻被收服的蟾蜍精。牠現在很安靜。 | Toad Mountain across the way, they say, is the toad demon he tamed. It's very quiet now. |
| 5.3.4 | idle | 景美的燈一盞一盞亮起來了。 | The lights of Jingmei are coming on one by one. |
| 5.3.6 石門十八王公 | meet | 聽說十八王公裡有一位是忠心的狗。晚上牠會出來走走——那就是我。 | They say one of the Eighteen Lords was a loyal dog. At night he goes for a walk — that's me. |
| 5.3.6 | meet | 汪。不用怕，我只是巡一下。 | Woof. Don't be afraid; I'm just making my rounds. |
| 5.3.6 | idle | 以前半夜來拜拜的人很多，香火的煙飄得很遠。 | Many people used to come and pray in the middle of the night; the incense smoke drifted far. |
| 5.3.6 | idle | 海邊的風，比廟裡的香還大。 | The sea wind is stronger than the temple incense. |
| 5.3.7 艋舺青山宮 | meet | 聽到鐵鍊聲了嗎？聽說是謝范將軍在夜巡。今晚我跟著走一段。 | Hear the chains? They say it's Generals Xie and Fan on night patrol. Tonight I'm walking a stretch with them. |
| 5.3.7 | meet | 每年暗訪的時候，整條街都會亮起來。 | Every year at the night patrol, the whole street lights up. |
| 5.3.7 | idle | 貴陽街的老房子，有的比我還老。 | Some of the old houses on Guiyang Street are older than me. |
| 5.3.7 | idle | 將軍巡的是善惡，我只是陪走的。 | The Generals look at good and evil; I just keep them company. |
| 5.3.13 芝山岩 同歸所 | meet | 同歸所裡，是沒有人來接的人。我替他們點一盞燈。 | Tongguisuo holds those no one came to take home. I light a lamp for them. |
| 5.3.13 | meet | 這座山很老了，比城市還老。慢慢走。 | This hill is very old, older than the city. Walk slowly. |
| 5.3.13 | idle | 山腳下的士林夜市還很熱鬧。 | The Shilin night market at the foot of the hill is still lively. |
| 5.3.13 | idle | 名字留不下來的人，至少可以有一盞燈。 | Those whose names were not kept can at least have a lamp. |
| 5.3.19 錦新大樓 | meet | 每年鬼月，網路上都會說這棟樓的故事。我就是那些故事。 | Every Ghost Month, the internet tells stories about this building. I am those stories. |
| 5.3.19 | meet | 我不是誰，我只是被一直轉貼的傳言。 | I'm not anyone. I'm a rumour that keeps getting shared. |
| 5.3.19 | idle | 樓下的店還開著，住在這裡的人照常上班。 | The shops downstairs are open; the people who live here go to work as usual. |
| 5.3.19 | idle | 傳言比房子跑得還快。 | Rumours run faster than buildings. |
| 5.3.20 西寧國宅 | meet | 大家說這棟樓陰暗，因為中庭照不到光。我是那片陰影。 | People call this building gloomy because no light reaches the courtyard. I'm that shadow. |
| 5.3.20 | meet | 聽說這裡要拆掉重蓋成社會住宅。到時候，我大概就不在了。 | They say it will be torn down and rebuilt as social housing. By then I'll probably be gone. |
| 5.3.20 | idle | 樓上的阿伯每天傍晚都在走廊澆花。 | The old man upstairs waters his plants in the corridor every evening. |
| 5.3.20 | idle | 陰影也需要地方住。 | Even a shadow needs somewhere to live. |
| 5.3.21 西門紅樓 | meet | 聽說紅樓蓋成八卦加十字，是為了鎮住底下的舊墳。沒有文件說是這樣，我也不知道。 | They say the Red House was built as an octagon and a cross to press down the old graves beneath it. No document says so, and I don't know either. |
| 5.3.21 | meet | 一百多年前，這裡是市場。現在晚上很熱鬧。 | More than a hundred years ago this was a market. Now the nights are lively. |
| 5.3.21 | idle | 西門町的年輕人，比我記得的任何一個時代都多。 | There are more young people in Ximending than in any time I remember. |
| 5.3.21 | idle | 我比較喜歡人家說我是市場，不是鎮墳的。 | I'd rather be called a market than a grave-weight. |
| 5.3.22 水湳洞 台金戲院 | meet | 聽說銀幕上會出現看不見的觀眾。我是放映師，片子還沒放完。 | They say invisible audiences appear on the screen. I'm the projectionist; the film isn't over yet. |
| 5.3.22 | meet | 礦場關了以後，就沒有人來看電影了。 | After the mine closed, no one came to the films any more. |
| 5.3.22 | idle | 山下的十三層遺址，晚上看起來像一座城堡。 | The Thirteen Levels ruins below look like a castle at night. |
| 5.3.22 | idle | 下一場九點開演，觀眾隨時可以進來。 | The next show starts at nine; the audience may come in any time. |

## 4. Kind B ghosts (local memory; invented characters at real places)

### 4.3 中華商場 — 老店主 / the old shopkeeper (Zhongzheng, Wanhua)

| Moment | 繁體中文 | English |
|---|---|---|
| meet | 我的店還在嗎？以前就在這裡，八棟樓的第三棟。 | Is my shop still there? It used to be right here, in the third of the eight buildings. |
| meet | 這條路以前沒有這麼寬，兩邊都是店。 | This road wasn't so wide before; there were shops on both sides. |
| idle | 樓下好像有捷運了？我聽到車在地底下跑。 | Is there an MRT underneath now? I can hear trains running under the ground. |
| ask | 這附近的人，房租付得起嗎？我想知道：{mission}，在 {deadline} 前。 | Can the people around here afford their rent? I'd like to know: {mission}, by {deadline}. |
| ask | 店沒了，人還在。幫我看看：{mission}。期限 {deadline}。 | The shops are gone, but the people are still here. Please look into this: {mission}. Deadline {deadline}. |
| met | {quarter}，{now}。隔壁的老鄰居應該可以住下去了。 | {quarter}: {now}. My old neighbours should be able to stay. |
| notMet | {deadline} 到了，現在{now}。我再在這裡等等。 | {deadline} has come; now {now}. I'll wait here a while longer. |

### 4.5 寶藏巖 — 山坡上蓋房子的老伯 / the old man who built on the hillside (Zhongzheng)

| Moment | 繁體中文 | English |
|---|---|---|
| meet | 這間房子是我自己一塊一塊疊起來的。後來大家說要拆，後來又說要留。 | I built this house myself, block by block. Then they said it would be torn down, and then they said it would stay. |
| meet | 現在山上住了好多畫畫的年輕人。 | Lots of young people who paint live up the hill now. |
| idle | 從這裡看得到新店溪，晚上風很涼。 | You can see the Xindian River from here; the evening breeze is cool. |
| ask | 有地方住，比什麼都重要。拜託你：{mission}，在 {deadline} 前。 | Having somewhere to live matters more than anything. Please: {mission}, by {deadline}. |
| ask | 我想看到山下的人也有房子住：{mission}。期限 {deadline}。 | I'd like the people down the hill to have homes too: {mission}. Deadline {deadline}. |
| met | {quarter}，{now}。今晚的燈比較多。 | {quarter}: {now}. More lights are on tonight. |
| notMet | {deadline} 到了，現在{now}。我們以前也等過很久。 | {deadline} has come; now {now}. We waited a long time before, too. |

### 4.6 文萌樓 — 歸綏街的老鄰居 / the old neighbour of Guisui Street (Datong)

An old neighbour who remembers the street and the house, not a worker of the house (to avoid putting invented words in the mouth of a stigmatised group); the history is told by the Scene_Database with sources.

| Moment | 繁體中文 | English |
|---|---|---|
| meet | 我在這條街住了一輩子。這棟樓的事，大家說法不一樣，我只記得街上的人。 | I lived on this street all my life. People tell this house's story in different ways; I remember the people of the street. |
| meet | 晚上的歸綏街很安靜，以前不是這樣。 | Guisui Street is quiet at night. It wasn't always like this. |
| idle | 對面的乾貨行，老闆換了三代。 | The dried-goods shop across the road is on its third generation. |
| ask | 這條街的人，還住得下去嗎？{mission}，在 {deadline} 前。 | Can the people of this street still afford to live here? {mission}, by {deadline}. |
| ask | 老街坊拜託一件事：{mission}。期限 {deadline}。 | A request from an old neighbour: {mission}. Deadline {deadline}. |
| met | {quarter}，{now}。巷口那家還開著。 | {quarter}: {now}. The shop at the corner is still open. |
| notMet | {deadline} 到了，現在{now}。街上的人還在想辦法。 | {deadline} has come; now {now}. The people of the street are still finding a way. |
