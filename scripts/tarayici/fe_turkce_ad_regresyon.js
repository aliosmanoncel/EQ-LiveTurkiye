// Poster bölge adı — Flinn–Engdahl adlarının TÜRKÇE karşılıkları (lab/flinn-engdahl/fe1995_tr.json) — regresyon (CI dışı, elle; 2026-11-29).
// Sürümler KOK/ref (origin/main) ve KOK/F (bu dal) :PORT'tan sunulur. posterDinamikBaslik, posterin kullandığı argümanlarla doğrudan çağrılır.
// Beklenen: Türkçe başlık tam tablodan ("Southern California" → "Güney Kaliforniya"); İngilizce başlık DEĞİŞMEZ; el yapımı PB_FE_TR adları
// (EMSC "Doğu Türkiye") DEĞİŞMEZ; katalog FE adı da tablodan çevrilir ("SOUTHERN GREECE" → "Güney Yunanistan"); Türkçe tablo yüklenemezse
// eski davranış (İngilizce ad); coğrafi tablo yüklenemezse koordinat (eski davranış). Hesaplar ref ile birebir aynı.
// 2026-11-30: her senaryoda aynı oturumdaki İKİNCİ poster başlığı da ölçülür ("ikinci"); birinciyle aynı olmalı.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const LB = process.env.LB, SP = process.env.SP, ROOT = path.join(__dirname, '..', '..'), PORT = +(process.env.PORT || 8777);
const iso = t => (/[zZ]$/.test(t) ? t : t.replace(' ', 'T') + 'Z');
let tohum = 7; const rnd = () => (tohum = (tohum * 1664525 + 1013904223) >>> 0) / 4294967296;
const yap = (n, la0, la1, lo0, lo1, place, src) => Array.from({ length: n }, (_, i) => ({ id: src + i, src, time: new Date(Date.UTC(2000, 0, 1) + i * 8.64e7 * 3).toISOString(), lat: la0 + rnd() * (la1 - la0), lon: lo0 + rnd() * (lo1 - lo0), dep: 5 + rnd() * 10, mag: 1.5 + (-Math.log(rnd() + 1e-9)) / 2.3, mtype: 'ml', place: place(i) }));
const DIR = ['N', 'NNE', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], TOWN = ['Malibu, CA', 'Santa Monica, CA', 'Inglewood, CA', 'Torrance, CA', 'Carson, CA'];
const ADI = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/fixtures/gk74_ctx_adiyaman_catalog.json'))).events.map(e => ({ ...e, time: iso(e.time) }));
const SEN = {
  usgs_lax: { ev: yap(1500, 33.62, 34.03, -118.71, -118.01, i => `${1 + (i % 17)} km ${DIR[i % 9]} of ${TOWN[i % 5]}`, 'USGS'), bb: [33.61, 34.04, -118.72, -118.0] },
  usgs_tekrar: { ev: yap(800, 33.62, 34.03, -118.71, -118.01, i => (i % 10 < 7 ? '8 km NW of Malibu, CA' : `3 km S of Carson, CA`), 'USGS'), bb: [33.61, 34.04, -118.72, -118.0] },
  emsc_adiyaman: { ev: ADI, bb: null },
  afad_tr: { ev: yap(1200, 37.6, 38.6, 37.6, 39.4, i => ['Malatya (Pütürge)', 'Adıyaman (Gölbaşı)', 'Kahramanmaraş (Elbistan)'][i % 3], 'AFAD'), bb: [37.59, 38.61, 37.59, 39.41] },
  emsc_yunan: { ev: yap(900, 36.4, 37.6, 21.4, 23.0, i => (i % 10 < 8 ? 'SOUTHERN GREECE' : 'IONIAN SEA'), 'EMSC'), bb: [36.39, 37.61, 21.39, 23.01] },
  karma: { ev: [...yap(340, 38.6, 39.4, 21.3, 22.6, () => '', 'AFAD'), ...yap(330, 38.6, 39.4, 24.2, 25.3, () => '', 'AFAD'), ...yap(330, 38.6, 39.4, 30.0, 32.0, () => '', 'AFAD')], bb: [38.59, 39.41, 21.29, 32.01] },   // Yunanistan / Ege / Türkiye ~üçte bir → %50 çoğunluk yok → merkez
};
async function ortam(b, engel) { const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 }, serviceWorkers: 'block' });
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js' })); await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css' }));
  await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js' })); await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet/.test(u.href), r => r.abort());
  if (engel) await ctx.route(engel, r => r.fulfill({ status: 404, body: '' })); return ctx; }
async function kos(b, s, k, engel = null) { const ctx = await ortam(b, engel), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/${s}/index.html`); await p.waitForFunction(() => typeof map !== 'undefined' && map && typeof fetchRegionEvents === 'function'); await p.waitForTimeout(2500);
  const S = SEN[k], ev = S.ev, la = ev.map(e => e.lat), lo = ev.map(e => e.lon), bb = S.bb || [Math.min(...la) - 0.01, Math.max(...la) + 0.01, Math.min(...lo) - 0.01, Math.max(...lo) + 0.01];
  await p.evaluate(({ ev, bb }) => { events = ev.map(e => ({ ...e, time: new Date(e.time) })); historicalMode = true; histSelWindow = { start: new Date('1900-01-01T00:00:00Z'), end: new Date('2026-12-31T00:00:00Z'), contiguous: true };
    regionIsCircle = false; regionIsPolygon = false; const bnd = L.latLngBounds([bb[0], bb[2]], [bb[1], bb[3]]); regionRect = L.rectangle(bnd).addTo(map); return fetchRegionEvents(bnd); }, { ev, bb });
  await p.evaluate(() => { if (!showTimeMag) toggleTimeMag(); }); await p.waitForFunction(() => lastTmEvList.length > 0 && window.lastBenioff, null, { timeout: 90000 }); await p.waitForTimeout(1200);
  const r = await p.evaluate(async () => { if (typeof pbFeYukle === 'function') await pbFeYukle(); const tEvs = applyGk74Filter(regionEvents), TR = posterDinamikBaslik(regionEvents, tEvs, false), EN = posterDinamikBaslik(regionEvents, tEvs, true);
    // 2026-11-30: aynı oturumda İKİNCİ poster (pbFeYukle ikinci kez) — #60'taki hata burada görünüyordu
    if (typeof pbFeYukle === 'function') await pbFeYukle(); const TR2 = posterDinamikBaslik(regionEvents, tEvs, false), EN2 = posterDinamikBaslik(regionEvents, tEvs, true);
    const hsh = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(16) + ':' + s.length; };
    const b = regionRect.getBounds(), ara = typeof pbAraMetni === 'function' ? [pbAraMetni(b.getSouth(), b.getNorth(), 'lat', true) + ', ' + pbAraMetni(b.getWest(), b.getEast(), 'lon', true), pbAraMetni(b.getSouth(), b.getNorth(), 'lat', false) + ', ' + pbAraMetni(b.getWest(), b.getEast(), 'lon', false)] : null;
    return { ikinci: { tr: TR2.ad, en: EN2.ad }, tr: { ad: TR.ad, yontem: TR.adYontem, kaynak: TR.adKaynagi, alt: TR.altBaslik }, en: { ad: EN.ad, yontem: EN.adYontem, kaynak: EN.adKaynagi }, ara, hesap: { ser: hsh(JSON.stringify((lastBts.ser || lastBts.series).map(q => [q.t, q.b]))), gr: JSON.stringify(lastGrSimple), ben: lastBenioff.total, mt: hsh(document.getElementById('tmSvg').innerHTML) } }; });
  await ctx.close(); return { ...r, hata: errs }; }
(async () => { const b = await chromium.launch(), OUT = {};
  for (const k of Object.keys(SEN)) { OUT[k] = { ref: await kos(b, 'ref', k), F: await kos(b, 'F', k) }; console.log(k, 'tamam'); }
  OUT.tr_tablo_yok = { ref: await kos(b, 'ref', 'usgs_lax', /fe1995_tr\.json/), F: await kos(b, 'F', 'usgs_lax', /fe1995_tr\.json/) }; console.log('tr_tablo_yok tamam');
  OUT.fe_tablo_yok = { ref: await kos(b, 'ref', 'usgs_lax', /fe1995\.json/), F: await kos(b, 'F', 'usgs_lax', /fe1995\.json/) }; console.log('fe_tablo_yok tamam');
  fs.writeFileSync(path.join(SP, 'fe_turkce_rapor.json'), JSON.stringify(OUT, null, 1)); await b.close(); })();
