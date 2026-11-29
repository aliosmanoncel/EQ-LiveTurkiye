// Site düzeltmeleri A (UTC tarih) ve B (M–t büyük olaylar) — regresyon testi (CI dışı, elle; 2026-11-29).
// Depodaki index.html DEĞİŞMEZ: yamalar origin/main kopyalarına uygulanır ve ayrı dizinlerden sunulur:
//   KOK/ref (orijinal), KOK/A (yalnız A), KOK/B (yalnız B), KOK/AB (ikisi birden). Diğer dosyalar depoya sembolik bağlantıdır.
// A testleri: EMSC/USGS canlı sorgusu ağdan kesilir; istek URL'si kaydedilir ve EMSC yanıtı fikstürden, istenen zaman aralığına
//   uyularak üretilir (sınır olayları eklenir). 4 saat dilimi × masaüstü/mobil. Tarihsel mod (fikstür) hesapları ref ile aynı olmalı.
// B testleri: tarihsel mod fikstürleri (Adıyaman 4231 > 3000 örneklem sınırı; İzmit-doğu 2267 < 3000; Marmara 25 206).
//   Hesaplar (b(t), istatistik, G-R, Benioff, olay sayısı) ref ile birebir aynı; M ≥ 5 olayların tümü çizili; çift çizim yok.
// Ortam: LB (leaflet), SP (çıktı), KOK (sürüm dizinleri), sunucu :8773 → KOK.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const LB = process.env.LB, SP = process.env.SP, ROOT = path.join(__dirname, '..', '..'), PORT = 8773;
const iso = t => (/[zZ]$|[+-]\d\d:?\d\d$/.test(t) ? t : t.replace(' ', 'T') + 'Z');
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')).events.map(e => ({ ...e, time: iso(e.time) }));
const FIX = { adiyaman: J('scripts/fixtures/gk74_ctx_adiyaman_catalog.json'), izmit_dogu: J('scripts/fixtures/gk74_ctx_izmit_dogu_catalog.json'), marmara: J('data/eq_marmara_catalog.json') };
const SURUM = ['ref', 'A', 'B', 'AB'], TZ = ['Europe/Istanbul', 'America/Los_Angeles', 'Asia/Tokyo', 'UTC'], VP = { masaustu: [{ width: 1400, height: 1000 }, 1], mobil: [{ width: 390, height: 844 }, 2] };
async function ortam(b, vp, dsf, tz) { const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: dsf, serviceWorkers: 'block', timezoneId: tz });
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js', contentType: 'application/javascript' }));
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css', contentType: 'text/css' }));
  await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js', contentType: 'application/javascript' }));
  await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet/.test(u.href), r => r.abort()); return ctx; }
const hazir = fr => fr.waitForFunction(() => typeof events !== 'undefined' && typeof map !== 'undefined' && map && typeof fetchRegionEvents === 'function', null, { timeout: 90000 });
const oku = fr => fr.evaluate(() => ({ ser: JSON.stringify((lastBts.ser || lastBts.series).map(q => [q.t, q.b, q.lo, q.hi, q.t0, q.t1])), stats: (document.getElementById('tmStats') || {}).innerText || '',
  ben: window.lastBenioff && window.lastBenioff.total, n: lastTmEvList.length, gr: JSON.stringify(lastGrSimple), mt: document.getElementById('tmSvg').innerHTML }));
// ---- A: canlı sorgu (EMSC sahte yanıt; FDSN gibi starttime/endtime'a uyar) ----
const SINIR = [{ time: '1999-12-31T22:44:40.8Z', lat: 37.5, lon: 38.5, dep: 7, mag: 3.1, place: 'SINIR-ONCE' }, { time: '2000-01-01T00:30:00Z', lat: 37.5, lon: 38.5, dep: 7, mag: 3.2, place: 'SINIR-ILK' },
  { time: '2026-11-28T23:30:00Z', lat: 37.5, lon: 38.5, dep: 7, mag: 3.3, place: 'SINIR-SON' }, { time: '2026-11-29T00:10:00Z', lat: 37.5, lon: 38.5, dep: 7, mag: 3.4, place: 'SINIR-SONRA' }];
const EMSC_EV = FIX.adiyaman.filter(e => Date.parse(e.time) >= Date.parse('1998-01-01T00:00:00Z')).concat(SINIR);
const satir = e => `${e.eid}|${new Date(Date.parse(e.time)).toISOString().replace(/\.000Z$/, 'Z')}|${e.lat}|${e.lon}|${e.dep ?? 10}|EMSC|EMSC|EMSC|1|ml|${e.mw ?? e.mag}|EMSC|${e.place || 'CENTRAL TURKEY'}`;
EMSC_EV.forEach((e, i) => { e.eid = 'E' + i; });
// Parçalı yol (lab/emsc-parcali/emsc_chunk.js): count → <Events>N</Events>; query?orderby=time-asc; aralık YARI AÇIK [starttime, endtime)
const emscParcali = u => { const q = new URL(u).searchParams, t0 = Date.parse(q.get('starttime') + 'Z'), t1 = Date.parse(q.get('endtime') + 'Z');
  const L = EMSC_EV.filter(e => { const t = Date.parse(e.time); return t >= t0 && t < t1; }).sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
  return /\/count\?/.test(u) ? { ct: 'application/xml', body: `<?xml version="1.0"?><Count><Events>${L.length}</Events></Count>` } : { ct: 'text/plain', body: '#EventID|Time|Latitude|Longitude|Depth/km|Author|Catalog|Contributor|ContributorID|MagType|Magnitude|MagAuthor|EventLocationName\n' + L.map(satir).join('\n') }; };
const emscYanit = u => { const q = new URL(u).searchParams, t0 = Date.parse(q.get('starttime') + 'Z'), t1 = Date.parse(q.get('endtime') + 'Z');
  return '#EventID|Time|Latitude|Longitude|Depth/km|Author|Catalog|Contributor|ContributorID|MagType|Magnitude|MagAuthor|EventLocationName\n' +
    EMSC_EV.filter(e => { const t = Date.parse(e.time); return t >= t0 && t <= t1; }).map(satir).join('\n'); };
async function testA(b, surum, tz, vpAd, parcali = false) { const [vp, dsf] = VP[vpAd], ctx = await ortam(b, vp, dsf, tz), istek = [];
  await ctx.route(/seismicportal\.eu/, r => { const u = r.request().url(); istek.push(u); if (/\/count\?|orderby=time-asc/.test(u)) { const y = emscParcali(u); return r.fulfill({ status: 200, contentType: y.ct, body: y.body }); } r.fulfill({ status: 200, contentType: 'text/plain', body: emscYanit(u) }); });
  await ctx.route(/earthquake\.usgs\.gov/, r => { istek.push(r.request().url()); r.fulfill({ status: 200, contentType: 'application/json', body: '{"type":"FeatureCollection","features":[]}' }); });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(`http://localhost:${PORT}/${surum}/index.html`); await hazir(p.mainFrame()); await p.waitForTimeout(2500);
  const r = await p.evaluate(async (parcali) => { historicalMode = false; regionSource = 'emsc';
    const set = (id, v) => { const el = document.getElementById(id); if (el.type === 'checkbox') el.checked = v; else el.value = v; };
    set('regionDateFrom', '2000-01-01'); set('regionDateTo', '2026-11-28'); set('regionMagMin', '2.5'); set('regionLimit', '20000'); set('regionChunked', parcali);
    if (regionRect) { map.removeLayer(regionRect); regionRect = null; } regionIsCircle = false; regionIsPolygon = false;
    const bnd = L.latLngBounds([35.94, 37.05], [38.761, 40.63]); regionRect = L.rectangle(bnd).addTo(map); await fetchRegionEvents(bnd);
    const t = regionEvents.map(e => +e.time), yer = new Set(regionEvents.map(e => e.place));
    const sonuc = { n: regionEvents.length, ilk: new Date(Math.min(...t)).toISOString(), son: new Date(Math.max(...t)).toISOString(), sinir: ['SINIR-ONCE', 'SINIR-ILK', 'SINIR-SON', 'SINIR-SONRA'].filter(s => yer.has(s)),
      pencere: [regionWindowStart && regionWindowStart.toISOString(), regionWindowEnd && regionWindowEnd.toISOString()] };
    if (!parcali) { regionSource = 'usgs'; await fetchRegionEvents(bnd); regionSource = 'emsc'; }
    sonuc.parcaBilgi = typeof regionChunkInfo !== 'undefined' && regionChunkInfo ? { t0: new Date(regionChunkInfo.t0).toISOString(), t1: new Date(regionChunkInfo.t1).toISOString(), total: regionChunkInfo.total, nChunks: regionChunkInfo.nChunks } : null; return sonuc; }, parcali);
  const pr = u => { const q = new URL(u).searchParams; return [q.get('starttime'), q.get('endtime')]; };
  await ctx.close(); const bolgeU = istek.filter(u => /seismicportal/.test(u) && /minlat=35\.940/.test(u));
  return { ...r, parcali, emsc: pr(bolgeU.find(u => /query\?/.test(u)) || bolgeU[0]), emscCount: bolgeU.filter(u => /\/count\?/.test(u)).map(pr), usgs: parcali ? null : pr(istek.find(u => /usgs/.test(u))), hata: errs }; }
// ---- Tarihsel mod (A'nın etkisizliği ve B testleri) ----
async function tarihsel(b, surum, k, vpAd) { const [vp, dsf] = VP[vpAd], ctx = await ortam(b, vp, dsf, 'Europe/Istanbul'), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/${surum}/index.html`); const fr = p.mainFrame(); await hazir(fr); await fr.waitForTimeout(2500); const ev = FIX[k];
  const la = ev.map(e => e.lat), lo = ev.map(e => e.lon), bb = [Math.min(...la), Math.max(...la), Math.min(...lo), Math.max(...lo)];
  await fr.evaluate(({ ev, bb }) => { events = ev.map(e => ({ ...e, time: new Date(e.time) })); historicalMode = true; liveEvents = [];
    histSelWindow = { start: new Date('1900-01-01T00:00:00Z'), end: new Date('2026-12-31T00:00:00Z'), contiguous: true };
    regionIsCircle = false; regionIsPolygon = false; const bnd = L.latLngBounds([bb[0] - 0.01, bb[2] - 0.01], [bb[1] + 0.01, bb[3] + 0.01]); regionRect = L.rectangle(bnd).addTo(map); return fetchRegionEvents(bnd); }, { ev, bb });
  await fr.evaluate(() => { if (!showTimeMag) toggleTimeMag(); }); await fr.waitForFunction(n => document.querySelector('#tmSvg circle') && lastTmEvList.length === n && window.lastBenioff, ev.length, { timeout: 90000 }); await fr.waitForTimeout(2000);
  const o = await oku(fr);
  const c = await fr.evaluate(() => { const C = [...document.querySelectorAll('#tmSvg circle[onclick*="tmSelectPoint"]')], key = C.map(x => x.getAttribute('onclick'));
    const mOf = e => e.mw ?? e.mag, L0 = lastTmEvList, b5 = L0.filter(e => mOf(e) >= 5), rMax = Math.max(...C.map(x => +x.getAttribute('r'))), mMax = Math.max(...L0.map(mOf));
    const m5Cizili = C.filter(x => +x.getAttribute('r') >= 2 + 5 * 1.6 - 1e-6).length;
    const kac = e => key.filter(k => k.startsWith('tmSelectPoint(' + e.time.getTime() + ',')).length;   // olay zamanıyla eşleştirme
    const m5Liste = b5.map(e => ({ t: e.time.toISOString(), m: mOf(e), cizim: kac(e) }));
    return { daire: C.length, tekil: new Set(key).size, m5Olay: b5.length, m5Cizili, m5TamBirKez: m5Liste.filter(x => x.cizim === 1).length, m5Liste, rMax, rBeklenen: +(2 + mMax * 1.6).toFixed(1), mMax, kap: VISUAL_SAMPLE_CAP }; });
  if (vpAd === 'masaustu' && k === 'adiyaman') await p.screenshot({ path: path.join(SP, `mt_${surum}_${k}.png`), clip: await (await p.$('#tmSvg')).boundingBox() });
  await ctx.close(); return { o, c, hata: errs }; }
(async () => { const b = await chromium.launch(), OUT = { A: [], tarihsel: {} };
  for (const s of SURUM) for (const tz of TZ) for (const v of Object.keys(VP)) for (const pc of [false, true]) { const r = await testA(b, s, tz, v, pc); OUT.A.push({ surum: s, tz, vp: v, ...r }); }
  console.log('A tamam'); if (process.env.YALNIZ_A) { fs.writeFileSync(path.join(SP, 'site_duzeltme_A.json'), JSON.stringify(OUT.A, null, 1)); await b.close(); return; }
  for (const k of Object.keys(FIX)) for (const v of Object.keys(VP)) { const R = {}; for (const s of SURUM) R[s] = await tarihsel(b, s, k, v);
    const ref = R.ref.o, ayni = s => ['ser', 'stats', 'ben', 'n', 'gr'].every(f => R[s].o[f] === ref[f]);
    OUT.tarihsel[`${k}|${v}`] = Object.fromEntries(SURUM.map(s => [s, { hesapAyni: ayni(s), mtAyni: R[s].o.mt === ref.mt, ...R[s].c, hata: R[s].hata }])); console.log(k, v, 'tamam'); }
  fs.writeFileSync(path.join(SP, 'site_duzeltme_rapor.json'), JSON.stringify(OUT, null, 1)); await b.close(); })();
