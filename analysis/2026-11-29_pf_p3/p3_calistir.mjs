// p3_calistir.mjs — P3 Node çalıştırıcısı: İzmit-doğu ve Adıyaman (depodaki dondurulmuş fikstürler, yalnız EMSC olayları).
// Kullanım: node p3_calistir.mjs   → p3_izmit_dogu.json, p3_adiyaman.json
import { readFileSync, writeFileSync } from 'node:fs';
import { runPF } from '../../lab/pf-b/pf_core.mjs';
import { analyze } from './p3_core.mjs';
const ROOT = new URL('../../', import.meta.url);
for (const nm of ['izmit_dogu', 'adiyaman']) {
  const cat = JSON.parse(readFileSync(new URL(`scripts/fixtures/gk74_ctx_${nm}_catalog.json`, ROOT))).events.filter(e => e.src === 'EMSC');
  const events = cat.map(e => ({ t: Date.parse(e.time.endsWith('Z') ? e.time : e.time + 'Z'), m: +e.mag })).filter(e => Number.isFinite(e.t) && Number.isFinite(e.m));
  const t0 = Date.now(), r = analyze(events, { runPF });
  r.katalog = { ad: nm, kaynak: `scripts/fixtures/gk74_ctx_${nm}_catalog.json (yalnız EMSC)`, sure_s: (Date.now() - t0) / 1000 };
  writeFileSync(new URL(`./p3_${nm}.json`, import.meta.url), JSON.stringify(r));
  const { seri, ...ozet } = r; console.log(nm, JSON.stringify(ozet, null, 0).slice(0, 1500));
}
