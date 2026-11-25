// Downloads MOI ODRP052 (現住人口按性別、年齡、婚姻狀況, by village) for Taipei and New Taipei, ROC years 108 to 114,
// and writes only the district totals by age band to `data/derived/age-by-district.csv` (more-policies Requirement 2.2).
// The raw pages (about 200 pages of 2,000 rows per year) are not kept: they would be several hundred MB.
// Run: node scripts/download-age.ts [firstYear] [lastYear]
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';

const BASE = 'https://www.ris.gov.tw/rs-opendata/api/v1/datastore/ODRP052';
// The API expects the county name percent-encoded once more (it decodes twice); found by trial on 2026-11-25.
const COUNTIES: readonly { readonly name: string; readonly param: string }[] = [
  { name: 'Taipei', param: encodeURIComponent('%E8%87%BA%E5%8C%97%E5%B8%82') },
  { name: 'New Taipei', param: encodeURIComponent('%E6%96%B0%E5%8C%97%E5%B8%82') },
];
const OUT = 'data/derived/age-by-district.csv';

interface Row {
  readonly district_code: string;
  readonly age: string;
  readonly population: string;
}

async function page(year: number, county: string, n: number): Promise<{ total: number; rows: Row[] }> {
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      const res = await fetch(`${BASE}/${year}?COUNTY=${county}&page=${n}`);
      const j = (await res.json()) as { totalPage?: string; responseData?: Row[]; responseCode?: string };
      if (j.responseCode === 'OD-0102-S') return { total: 0, rows: [] };
      return { total: Number(j.totalPage ?? 0), rows: j.responseData ?? [] };
    } catch (e) {
      if (attempt === 5) throw e;
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
  return { total: 0, rows: [] };
}

const first = Number(process.argv[2] ?? 108);
const last = Number(process.argv[3] ?? 114);
mkdirSync('data/derived', { recursive: true });
const lines: string[] = existsSync(OUT) ? readFileSync(OUT, 'utf8').trim().split('\n').slice(1) : [];
const done = new Set(lines.map((l) => l.split(',').slice(0, 2).join(',')));

for (let year = first; year <= last; year += 1) {
  for (const c of COUNTIES) {
    if (done.has(`${year + 1911},${c.name}`)) continue;
    const sums = new Map<string, number>();
    const p1 = await page(year, c.param, 1);
    const add = (rows: Row[]) => {
      for (const r of rows) {
        const key = `${r.district_code.slice(0, 8)}|${r.age}`;
        sums.set(key, (sums.get(key) ?? 0) + Number(r.population));
      }
    };
    add(p1.rows);
    for (let n = 2; n <= p1.total; n += 4) {
      const batch = await Promise.all([n, n + 1, n + 2, n + 3].filter((k) => k <= p1.total).map((k) => page(year, c.param, k)));
      for (const b of batch) add(b.rows);
    }
    for (const [key, v] of [...sums].sort()) {
      const [code, age] = key.split('|');
      lines.push(`${year + 1911},${c.name},${code},${age},${v}`);
    }
    writeFileSync(OUT, ['year,city,code,age,population', ...lines].join('\n') + '\n');
    console.log(`${year + 1911} ${c.name}: ${p1.total} pages, ${sums.size} district-age cells`);
  }
}
