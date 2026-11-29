// Poster baskı ölçüsü (SSA / AGU / kendi ölçüm) — regresyon (CI dışı, elle; 2026-11-30).
// Sürümler KOK/ref (origin/main) ve KOK/F (bu dal) :PORT'tan sunulur. Gerçek posterler indirilir; PNG'ler Python ile denetlenir
// (scripts/tarayici/poster_baski_olcusu_denetim.py): pHYs/dpi, piksel verisinin "yalnız piksel" çıktısıyla ve main ile birebir aynılığı.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const LB = process.env.LB, SP = process.env.SP, PORT = +(process.env.PORT || 8782);
let tohum = 5; const rnd = () => (tohum = (tohum * 1664525 + 1013904223) >>> 0) / 4294967296;
const EV = Array.from({ length: 1200 }, (_, i) => ({ id: 'U' + i, src: 'USGS', time: new Date(Date.UTC(2010, 0, 1) + i * 8.64e7 * 4).toISOString(), lat: 33.62 + rnd() * 0.41, lon: -118.71 + rnd() * 0.7, dep: 5 + rnd() * 10, mag: 1.5 + (-Math.log(rnd() + 1e-9)) / 2.3, mtype: 'ml', place: '5 km NW of Malibu, CA' }));
async function sayfa(b, s) {
  const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 }, serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js' })); await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css' }));
  await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js' })); await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet/.test(u.href), r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/${s}/index.html`); await p.waitForFunction(() => typeof map !== 'undefined' && map && typeof fetchRegionEvents === 'function'); await p.waitForTimeout(2000);
  await p.evaluate(ev => { events = ev.map(e => ({ ...e, time: new Date(e.time) })); historicalMode = true; histSelWindow = { start: new Date('1900-01-01T00:00:00Z'), end: new Date('2026-12-31T00:00:00Z'), contiguous: true };
    regionIsCircle = false; regionIsPolygon = false; const bnd = L.latLngBounds([33.61, -118.72], [34.04, -118.0]); regionRect = L.rectangle(bnd).addTo(map); return fetchRegionEvents(bnd); }, EV);
  await p.evaluate(() => { if (!showTimeMag) toggleTimeMag(); }); await p.waitForFunction(() => lastTmEvList.length > 0 && window.lastBenioff, null, { timeout: 90000 }); await p.waitForTimeout(1000);
  await p.evaluate(() => { const l = document.getElementById('posterLang'); if (l) l.value = 'tr'; });
  return { ctx, p, errs };
}
async function poster(p, ad, sc, ayar) {
  const not = await p.evaluate(a => { const s = document.getElementById('posterBaski'); if (!s) return null; s.value = a.k; if (a.w != null) document.getElementById('posterBaskiW').value = a.w; if (a.h != null) document.getElementById('posterBaskiH').value = a.h;
    s.dispatchEvent(new Event('change', { bubbles: true })); return document.getElementById('posterBaskiNote').textContent; }, ayar || { k: 'yok' });
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 180000 }), p.evaluate(sc => exportPosterAGU(sc, null), sc)]);
  const f = path.join(SP, ad + '.png'); await dl.saveAs(f); return { dosya: f, ad_indirilen: dl.suggestedFilename(), not };
}
(async () => { const b = await chromium.launch(), OUT = { ref_hata: [], F_hata: [] };
  // her poster ayrı sayfada (aynı oturumdaki ikinci posterde Türkçe ad kaybı ayrı bir hatadır, #64; bu testi etkilemesin)
  const tek = async (s, ad, sc, ayar) => { const { ctx, p, errs } = await sayfa(b, s); const r = await poster(p, ad, sc, ayar); OUT[s + '_hata'].push(...errs); await ctx.close(); return r; };
  OUT.ref_1x = await tek('ref', 'ref_1x', 1);
  OUT.F_yok_1x = await tek('F', 'F_yok_1x', 1, { k: 'yok' });
  OUT.F_ssa_1x = await tek('F', 'F_ssa_1x', 1, { k: 'ssa' });
  OUT.F_agu_1x = await tek('F', 'F_agu_1x', 1, { k: 'agu' });
  OUT.F_ozel_1x = await tek('F', 'F_ozel_1x', 1, { k: 'ozel', w: 150, h: 100 });
  OUT.F_ozel_dar_1x = await tek('F', 'F_ozel_dar_1x', 1, { k: 'ozel', w: 100, h: 150 });
  OUT.F_ozel_hatali_1x = await tek('F', 'F_ozel_hatali_1x', 1, { k: 'ozel', w: 5, h: 100 });
  OUT.F_agu_8k = await tek('F', 'F_agu_8k', 4, { k: 'agu' });
  fs.writeFileSync(path.join(SP, 'poster_baski_rapor.json'), JSON.stringify(OUT, null, 1)); await b.close(); console.log('tamam'); })();
