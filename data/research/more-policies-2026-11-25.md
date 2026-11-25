# Research for more-policies (2026-11-25)

Searches and fetches by Claude Code for the design of `more-policies` (Requirement 1.4). Each item lists what was found, its source and status, and the gap. The budget needs no city budget books: as for the existing tools, the Annual_Budget of a year is the real track × the unit cost of each rule (`planBudget`), so what is needed is the real values of each field, a unit cost and the effect sizes.

## 1. Fares

| Item | Found | Source | Status |
|---|---|---|---|
| Monthly pass | Already in the data: the 1,280 TWD Taipei–New Taipei pass from 2018-04, TPASS 1,200 from 2023-07 (`commuter-pass-products.csv`) | existing policy track | official |
| Single-ride fares | Taipei MRT distance fares unchanged over 2015–2025 (base 20 TWD); city bus 15 TWD per segment in both cities | `data/raw/fares` (TDX OD fares), operators' fare tables | official; to confirm the bus fare dates in the design step |
| Fare elasticity | MRT fare elasticities by distance about −0.14 (20 TWD trips) to near 0 (40 TWD and more); time elasticity 2 to 4 times the fare elasticity (NYCU theses on Taipei MRT) | https://ir.lib.nycu.edu.tw/handle/11536/65269 ; https://ir.lib.nycu.edu.tw/bitstream/11536/77228/2/650202.pdf | secondary (theses) |
| Existing parameter | `commuterPass.elasticity` −0.3 (range −0.5 to −0.2) | `params.json` | secondary |

Gap: the cost to the city of a fare cut (revenue lost by the operators) needs the rides per city; the MRT entries are in the data (`mrtEntries`), bus rides are not.

## 2. Childcare

| Item | Found | Source | Status |
|---|---|---|---|
| Central 育兒津貼 (children under 2) | 2,500 TWD per month before 2021-08; 3,500 / 4,000 / 4,500 by birth order from 2021-08; 5,000 / 6,000 / 7,000 from 2022-08; income test dropped 2023-01 | MOHW press releases (https://mohw.gov.tw/cp-4343-58068-1.html, https://mohw.gov.tw/cp-2704-62456-1.html), PTS (https://news.pts.org.tw/article/511990) | official |
| Central 托育補助 (public or quasi-public care) | 6,000 → 7,000 / 8,000 / 9,000 (2021-08) → 8,500 / 9,500 / 10,500 (2022-08) per month | same | official |
| 2 to 5 years | 3,500 / 4,000 / 4,500 per month from 2021-08 (not for children in public kindergartens) | same | official |
| Taipei top-up | 臺北市育兒津貼發給自治條例 (2014-08-21); a 2025 court ruling cites 6,000 per month in 2024–2025 for one household; open data of payments 2020–2023 (data.gov.tw 121371) | https://data.gov.tw/dataset/121371 ; judicial ruling 113 簡 350 | official, partial |
| Private infant care fee | Taipei 2015: median 22,000 per month (99 centres); quasi-public price caps 17,000 to 22,000 by district | Taipei Social Welfare Department price tables | official |
| New Taipei top-up for quasi-public care | +3,000 per month (centre), +2,000 (home carer) | 新北市公共托育合作聯盟暨準公共化實施計畫 | official |
| Public childcare places, New Taipei | 70 centres, 3,812 places (2019-12); 128 centres, 6,455 places (2025-12); 130, 6,555 (2026) | NTPC plan 2020; CNA 2025-12; NTPC press 2026 | official |
| Public childcare places, Taipei | About 92 sites, public and quasi-public about 7,000 places, 3,605 on the waiting list (Control Yuan audit, year unclear) | udn 2025 (https://money.udn.com/money/story/7307/8914971) | secondary |
| Target burden | Central aim: childcare cost per child 10 % to 15 % of household disposable income | NTPC briefing on the central plan | official (policy target, not a measured line) |

Gaps: Taipei public places by year; the Taipei top-up amounts by year; the start of public childcare in each city (series before 2019 for New Taipei).

## 3. Elder care

| Item | Found | Source | Status |
|---|---|---|---|
| Taipei day care | 32 centres, 1,226 places (2021-08); service coverage 29.04 % (2021-07) | 臺北市111年長照2.0整合型計畫 | official |
| Copayment | General households 16 % (home and day care), lower-income 5 %, low-income 0 (central rule); one source says 21 % for some services | MOHW long-term care payment rules (to confirm in the design step) | official / secondary |
| Care need | National: about 855,000 people needing long-term care (2021) to 892,000 (2024); 65+ population 4.67 million (2025) | MOHW / NDC via udn 2025 | secondary |
| Users by city | MOHW tables of users by service and city exist (cp-5021-63417, cp-5019-62854) | MOHW | official, not yet read |

Gaps: day care places and home care users per city and year 2017–2025; the city top-ups of the copayment; the share of residents aged 65+ who need care by city (national ratio about 19 % = 892,000 ÷ 4.67 million as a first estimate).

## 4. Urban renewal

| Item | Found | Source | Status |
|---|---|---|---|
| Taipei approvals per year | 2016: 25, 2017: 50, 2018: 44, 2019: 63, 2020: 41, 2021: 35; 2024 and 2025: 36 each; 229 before 2015 | MOI statistics bulletin 112 week 22; LTN 2026 (https://ec.ltn.com.tw/article/breakingnews/5651901) | official / secondary |
| Taipei totals | 630 approved and 320 completed 1998–2025; 72,144 new dwellings (about 2,576 a year) | LTN 2026 citing the Taipei Urban Renewal Office | secondary |
| Time | Mean construction 3.51 years (Taipei, 89 completed projects); review from application to approval several years | UR Foundation (https://www.ur.org.tw/mynews/view/345) | secondary |
| New Taipei | 185 approved by end of 2022, 234 by end of 2024 (cumulative); 83 approved 2002–2016-05 | NLMA statistics; NTPC review report | official |
| Bonus cap | Urban Renewal Act: bonus up to 1.5 times the base floor area (2 times in some cases); the city rules set the items | Urban Renewal Act art. 65 (to confirm) | official |

Gaps: New Taipei approvals per year (derived from cumulative counts 2022–2024 only); dwellings per approved project (Taipei: 72,144 ÷ 320 completed ≈ 225 as a first estimate).

## 5. Household profile per district

The pipeline already reads the MOI village population tables (`scripts/pipeline/parsers/household.ts`) but not by age. MOI publishes population by single year of age per district (戶政 open data); to fetch in the design step: children under 6 and residents aged 65+ per district and year.

## 6. Living_Cost_Line

No official affordability line for the sum of rent, childcare, care and transport was found in Taiwan. Candidates: the central childcare target (10 % to 15 % of disposable income per child) added to the rent line of 30 %; or a share of the household survey's mean spending on these items. The line will be `gap` with an assumption and a range unless a source is found.

## Sources of the searches

- MOHW press releases on 育兒津貼 and 托育補助: https://mohw.gov.tw/cp-4343-58068-1.html, https://mohw.gov.tw/cp-2704-62456-1.html
- PTS, 搶救低生育率 育兒津貼、托育補助調升: https://news.pts.org.tw/article/511990
- data.gov.tw 121371, 臺北市育兒津貼: https://data.gov.tw/dataset/121371
- NTPC, 新北市公共托育合作聯盟暨準公共化實施計畫 (2020): https://www.sw.ntpc.gov.tw/userfiles/1102400/files/109年新北市公共托育合作聯盟暨準公共化實施計畫.pdf
- CNA, 新北第128家公托啟用: https://www.cna.com.tw/postwrite/chi/422778
- udn, 審計報告指新北公托候補逐年增: https://money.udn.com/money/story/7307/8914971
- Taipei, 111年長照2.0整合型計畫 (2021-11)
- LTN, 台北市都更好難 28年來平均1個月完工數不到1案: https://ec.ltn.com.tw/article/breakingnews/5651901
- UR Foundation, 淺談都市更新申請審議時程: https://www.ur.org.tw/mynews/view/345
- NLMA urban renewal statistics: https://www.nlma.gov.tw/uploads/files/0a9cc112bdeb2ba9861f4f930c0ccbeb.pdf
- NYCU, 捷運系統票價彈性之研究: https://ir.lib.nycu.edu.tw/handle/11536/65269

## Data step (2026-11-25, task 2.1 to 2.2)

### Age profile per district

- **Superseded (same day)**: the population files already in the pipeline (dataset 32973 and ODRP014) hold single years of age per village for every quarter 2015–2025, so the age bands are built from them (history indicators `childrenUnder2` and `residents65Plus`, no estimate). The ODRP052 download described next and the births approximation were dropped.
- **Residents by age band, 2019–2025**: MOI ODRP052 (現住人口按性別、年齡、婚姻狀況, by village), fetched for Taipei and New Taipei with `scripts/download-age.ts` and summed to districts in `data/derived/age-by-district.csv` (raw pages not kept: about 200 pages of 2,000 rows per year). The series starts in ROC 108 (2019); 2015–2018 will be estimated. Residents aged 65+ in the two cities: 15.9 % (2019) → 21.5 % (2025). Totals match the two cities' populations (6.54 million in 2024).
- **Children under 2**: the births of the year and the year before per district, from files already in the pipeline: New Taipei `data/raw/population/ntpc-124872.csv` (戶籍動態, column 出生人數, 1998–2025) and Taipei `data/raw/population/taipei-a05002802-*.csv` (出生人數 by district). Assumption: children born in the district stay there for two years (no deaths or moves).

### Childcare places, Taipei (official)

`data/raw/care/taipei-childcare-centres.csv` (data.taipei, 臺北市托嬰中心服務概況, Social Welfare Department): enrolment in public centres (公辦民營托嬰中心) and community public homes (社區公共托育家園) by year: 2015: 655 + 0; 2016: 655 + 0; 2017: 869 + 214; 2018: 1,425 + 612; 2019: 1,506 + 648; 2020: 1,546 + 648; 2021: 1,655 + 672; 2022: 1,712 + 684; 2023: 1,796 + 688; 2024: 1,836 + 724; 2025: 1,996 + 748 (private centres in the same file: 2,721 → 7,045).

### Long-term care users by city (official)

`data/raw/care/mohw-ltc-18.pdf` (MOHW long-term care statistics, table 18, 各縣市各項服務使用人數, 2026-07-23): users of the year by city; total (長照給付支付服務人數), home care (BA 居家服務), day care (BB 日間照顧):

| Year | Taipei total | Taipei home | Taipei day | New Taipei total | New Taipei home | New Taipei day |
|---|---|---|---|---|---|---|
| 2022 | 38,759 | 19,002 | 2,015 | 57,661 | 35,446 | 2,907 |
| 2023 | 44,853 | 22,091 | 2,673 | 68,758 | 41,856 | 3,979 |
| 2024 | 51,057 | 24,756 | 3,281 | 77,977 | 47,064 | 4,882 |
| 2025 | 57,132 | 26,364 | 3,900 | 88,503 | 53,552 | 6,272 |

Years read from the layout text (the raw text order is shifted). 2017–2021 by city are not in the table; national totals: 106,000 (2017), 180,000 (2018), 357,000 (2020). Earlier city values will be estimated from the national growth (gap).
