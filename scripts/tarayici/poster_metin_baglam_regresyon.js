// Poster: elle girilen ANALİZE ÖZGÜ metinlerin bağlama bağlanması — regresyon (CI dışı, elle; 2026-11-30).
// Sürümler KOK/ref (origin/main) ve KOK/F (bu dal) :PORT'tan sunulur. Gerçek posterler (1×) indirilip SP'ye yazılır.
// Senaryolar (F):
//  (1) eski_metin: tarayıcıda bağlamsız saklanmış başka bölge metinleri (Orta Atlantik Sırtı) + Güney Kaliforniya analizi → metinler
//      posterde KULLANILMAZ, kenara alınır (eqlivePosterEski), uyarı görünür; ref'te (main) metinler posterde kalır.
//  (2) ayni_bolge: metin bölge seçildikten sonra yazılır → posterde kullanılır, uyarı yok.
//  (3) bolge_degisti: (2)'den sonra başka bölge → metin kenara alınır.
//  (4) geri_yukle: "bu analiz için geri yükle" → metin geri gelir ve bu bölgeye bağlanır; sonraki posterde kullanılır.
//  (5) bolgesiz: metin bölge seçilmeden yazılır, sonra bölge seçilir → ilk posterde bu bölgeye bağlanır ve kullanılır.
//  (6) kimlik: yazar/kurum bölge değişse de korunur.
//  (7) baslik_rb: Reasenberg bağımsız katalog başlık eki "Bağımsız Katalog" (ref: "Reasenberg Bağımsız Katalog (S+R)").
// Hesaplar (b(t), G-R, Benioff, M–t) ref ile birebir aynı olmalı.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const LB = process.env.LB, SP = process.env.SP, PORT = +(process.env.PORT || 8781);
let tohum = 11; const rnd = () => (tohum = (tohum * 1664525 + 1013904223) >>> 0) / 4294967296;
const yap = (n, la0, la1, lo0, lo1, src) => Array.from({ length: n }, (_, i) => ({ id: src + i, src, time: new Date(Date.UTC(2010, 0, 1) + i * 8.64e7 * 3.5).toISOString(), lat: la0 + rnd() * (la1 - la0), lon: lo0 + rnd() * (lo1 - lo0), dep: 5 + rnd() * 10, mag: 1.5 + (-Math.log(rnd() + 1e-9)) / 2.3, mtype: 'ml', place: `${1 + (i % 17)} km NW of Malibu, CA` }));
const LAX = yap(1500, 33.62, 34.03, -118.71, -118.01, 'USGS'), LAX_BB = [33.61, 34.04, -118.72, -118.0];
const BAS = yap(1200, 32.2, 33.4, -116.4, -115.2, 'USGS'), BAS_BB = [32.19, 33.41, -116.41, -115.19];
const ESKI = { posterIntro: 'This analysis examines long term seismicity of the Northern Mid-Atlantic Ridge within a 1500 km radius.',
  posterCap1: 'Spatial distribution of earthquakes in the Northern Mid-Atlantic Ridge study region (1900–2026).',
  posterCap2: 'Temporal distribution of earthquake magnitudes in the Northern Mid-Atlantic Ridge region (1900–2026), illustrating the evolution of',
  posterResults: 'The Northern Mid-Atlantic Ridge catalog (R = 1500 km, centre 30.124°N, 42.610°W) contains 2090 events; b = 1.502 ± 0.037, Mc = 4.6.',
  posterMessage: 'Regional average seismicity of the Northern Mid-Atlantic Ridge: b ≈ 1.50', posterAuthor: 'Prof. Dr. Ali Osman Öncel', posterAffil: 'İstanbul Üniversitesi-Cerrahpaşa', posterLang: 'en' };
async function sayfa(b, s, ls) {
  const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 }, serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js' })); await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css' }));
  await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js' })); await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet/.test(u.href), r => r.abort());
  if (ls) await ctx.addInitScript(o => { if (!sessionStorage.getItem('__ls')) { localStorage.setItem('eqlivePoster', JSON.stringify(o)); sessionStorage.setItem('__ls', '1'); } }, ls);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/${s}/index.html`); await p.waitForFunction(() => typeof map !== 'undefined' && map && typeof fetchRegionEvents === 'function'); await p.waitForTimeout(2000);
  return { ctx, p, errs };
}
async function bolge(p, ev, bb) {
  await p.evaluate(({ ev, bb }) => { if (regionRect) { try { map.removeLayer(regionRect); } catch (e) {} }
    events = ev.map(e => ({ ...e, time: new Date(e.time) })); historicalMode = true; histSelWindow = { start: new Date('1900-01-01T00:00:00Z'), end: new Date('2026-12-31T00:00:00Z'), contiguous: true };
    regionIsCircle = false; regionIsPolygon = false; const bnd = L.latLngBounds([bb[0], bb[2]], [bb[1], bb[3]]); regionRect = L.rectangle(bnd).addTo(map); window.lastBenioff = null; return fetchRegionEvents(bnd); }, { ev, bb });
  await p.evaluate(() => { if (!showTimeMag) toggleTimeMag(); else renderTimeMag(regionEvents); }); await p.waitForFunction(() => lastTmEvList.length > 0 && window.lastBenioff, null, { timeout: 90000 }); await p.waitForTimeout(1000);
}
async function yaz(p, id, v) { await p.evaluate(({ id, v }) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, { id, v }); }
async function poster(p, ad) {
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 120000 }), p.evaluate(() => exportPosterAGU(1, null))]);
  const f = path.join(SP, ad + '.png'); await dl.saveAs(f); return f;
}
const durum = p => p.evaluate(() => { const v = k => (document.getElementById(k) || {}).value || ''; let eski = null, bag = null;
  try { eski = JSON.parse(localStorage.getItem('eqlivePosterEski') || 'null'); bag = localStorage.getItem('eqlivePosterBaglam'); } catch (e) {}
  const n = document.getElementById('posterBaglamNote');
  const hsh = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(16) + ':' + s.length; };
  return { intro: v('posterIntro'), cap1: v('posterCap1'), cap2: v('posterCap2'), res: v('posterResults'), msg: v('posterMessage'), author: v('posterAuthor'), affil: v('posterAffil'),
    eskiAlan: eski ? (Array.isArray(eski) ? eski : [eski]).map(x => Object.keys(x.degerler).join('+')) : null, bagli: bag, not: n ? (n.style.display !== 'none' ? n.textContent.slice(0, 160) : '') : 'YOK',
    hesap: { ser: hsh(JSON.stringify((lastBts.ser || lastBts.series).map(q => [q.t, q.b]))), gr: JSON.stringify(lastGrSimple), ben: lastBenioff.total, mt: hsh(document.getElementById('tmSvg').innerHTML) } }; });
(async () => { const b = await chromium.launch(), OUT = {};
  for (const s of ['ref', 'F']) { const R = OUT[s] = {};
    // (1) eski bağlamsız metin + Güney Kaliforniya
    { const { ctx, p, errs } = await sayfa(b, s, ESKI); await bolge(p, LAX, LAX_BB); const once = await durum(p); await poster(p, `${s}_1_eski_metin`); R.eski_metin = { once, sonra: await durum(p), hata: errs.slice() };
      // (2) aynı bölgede metin yazılır → kullanılır
      await yaz(p, 'posterIntro', 'Bu çalışma Güney Kaliforniya (Los Angeles havzası) depremselliğini inceler.'); await poster(p, `${s}_2_ayni_bolge`); R.ayni_bolge = await durum(p);
      // (6) kimlik + (3) başka bölge → metin kenara
      await bolge(p, BAS, BAS_BB); await poster(p, `${s}_3_bolge_degisti`); R.bolge_degisti = await durum(p);
      // (4) geri yükle
      if (s === 'F') { await p.evaluate(() => posterEskiGeriYukle()); R.geri_yukle_hemen = await durum(p); await poster(p, `${s}_4_geri_yukle`); R.geri_yukle = await durum(p); }
      // (7) başlık eki (Reasenberg bağımsız) — catExportInfo yalnız bu dalda/ana dalda farklı dizgi döndürür
      R.baslik_rb = await p.evaluate(() => { try { const o = regionCatalog, o2 = rbPartitionFor; regionCatalog = () => ({ evs: regionEvents, method: 'rb', kind: 'ind', note: null }); rbPartitionFor = () => ({ S: 10, R: 2, D: 5, Dm: 1, Dp: 4 }); const t = catExportInfo().title; regionCatalog = o; rbPartitionFor = o2; return t; } catch (e) { return 'HATA ' + e.message; } });
      R.hata = errs; await ctx.close(); }
    // (5) bölgesiz yazılmış metin
    { const { ctx, p, errs } = await sayfa(b, s, { posterAuthor: 'Test Yazar', posterLang: 'tr' }); await yaz(p, 'posterIntro', 'Bölge seçilmeden yazılmış giriş metni.'); await bolge(p, LAX, LAX_BB);
      await poster(p, `${s}_5_bolgesiz`); R.bolgesiz = { ...(await durum(p)), hata: errs }; await ctx.close(); }
    console.log(s, 'tamam'); }
  fs.writeFileSync(path.join(SP, 'poster_metin_baglam_rapor.json'), JSON.stringify(OUT, null, 1)); await b.close(); })();
