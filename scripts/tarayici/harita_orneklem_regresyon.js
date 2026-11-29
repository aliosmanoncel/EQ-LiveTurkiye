// Harita görsel örneklemi (gorselOrneklem) — regresyon testi (CI dışı, elle; 2026-11-29).
// Sürümler KOK/ref (origin/main) ve KOK/H (yamalı) dizinlerinden :PORT ile sunulur (diğer dosyalar depoya sembolik bağlantı).
// Ölçütler (her yol × fikstür × görünüm):
//  1) Hesaplar (b(t), istatistik, G-R, Benioff, olay sayısı) ve M–t SVG ref ile BİREBİR aynı (M–t bu yamada değişmez).
//  2) Bölge katmanındaki işaretçi sayısı = zaman dengeli örneklem + örneklem dışındaki M ≥ 5 olay sayısı (sayfada bağımsız hesaplanır) → çift çizim yok.
//  3) Her M ≥ 5 olay haritada: koordinat anahtarı (4 ondalık) çoklu kümesiyle eşleştirme.
//  4) Olay sayısı ≤ 3000 ise işaretçi koordinat listesi ref ile aynı.
// Yollar: tarihsel mod (fetchRegionEventsFromHistorical), redrawRegionMarkers, canlı EMSC (normal + parçalı; yanıt fikstürden).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const LB = process.env.LB, SP = process.env.SP, ROOT = path.join(__dirname, '..', '..'), PORT = +(process.env.PORT || 8774);
const iso = t => (/[zZ]$|[+-]\d\d:?\d\d$/.test(t) ? t : t.replace(' ', 'T') + 'Z');
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')).events.map(e => ({ ...e, time: iso(e.time) }));
const FIX = { marmara: J('data/eq_marmara_catalog.json'), adiyaman: J('scripts/fixtures/gk74_ctx_adiyaman_catalog.json'), izmit_dogu: J('scripts/fixtures/gk74_ctx_izmit_dogu_catalog.json') };
const SURUM = ['ref', 'H'], VP = { masaustu: [{ width: 1400, height: 1000 }, 1], mobil: [{ width: 390, height: 844 }, 2] };
async function ortam(b, vp, dsf) { const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: dsf, serviceWorkers: 'block', timezoneId: 'Europe/Istanbul' });
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js', contentType: 'application/javascript' }));
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css', contentType: 'text/css' }));
  await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js', contentType: 'application/javascript' }));
  await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet/.test(u.href), r => r.abort()); return ctx; }
const hazir = fr => fr.waitForFunction(() => typeof events !== 'undefined' && typeof map !== 'undefined' && map && typeof fetchRegionEvents === 'function', null, { timeout: 90000 });
// Sayfa içi ölçüm: hesap özetleri + harita işaretçileri
const OLC = () => { const hsh = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(16) + ':' + s.length; };
  const mOf = e => e.mw ?? e.mag, k = (la, lo) => (+la).toFixed(4) + ',' + (+lo).toFixed(4), evs = typeof applyGk74Filter === 'function' ? applyGk74Filter(regionEvents) : regionEvents;
  const L0 = regionLayer ? regionLayer.getLayers().filter(l => l.getLatLng) : [], say = new Map(); L0.forEach(l => { const p = l.getLatLng(), kk = k(p.lat, p.lng); say.set(kk, (say.get(kk) || 0) + 1); });
  const base = timeBalancedSample(evs, VISUAL_SAMPLE_CAP), bs = new Set(base), ek = evs.length > VISUAL_SAMPLE_CAP ? evs.filter(e => mOf(e) >= 5 && !bs.has(e)).length : 0;
  const b5 = evs.filter(e => mOf(e) >= 5), g5 = new Map(); b5.forEach(e => { const kk = k(e.lat, e.lon); g5.set(kk, (g5.get(kk) || 0) + 1); });
  const eksik5 = [...g5.entries()].filter(([kk, c]) => (say.get(kk) || 0) < c).reduce((a, [, c]) => a + c, 0);
  return { hesap: { ser: hsh(JSON.stringify((lastBts.ser || lastBts.series).map(q => [q.t, q.b, q.lo, q.hi, q.t0, q.t1]))), stats: hsh((document.getElementById('tmStats') || {}).innerText || ''), ben: window.lastBenioff && lastBenioff.total, n: lastTmEvList.length, gr: JSON.stringify(lastGrSimple), mt: hsh(document.getElementById('tmSvg').innerHTML) },
    isaretci: L0.length, beklenen: base.length + ek, ornek: base.length, ek, m5: b5.length, m5Eksik: eksik5, koord: hsh(L0.map(l => k(l.getLatLng().lat, l.getLatLng().lng)).join(';')), durum: (document.getElementById('status') || {}).innerText || '' }; };
async function tarihsel(b, s, k, v) { const [vp, dsf] = VP[v], ctx = await ortam(b, vp, dsf), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/${s}/index.html`); const fr = p.mainFrame(); await hazir(fr); await fr.waitForTimeout(2500); const ev = FIX[k];
  const la = ev.map(e => e.lat), lo = ev.map(e => e.lon), bb = [Math.min(...la), Math.max(...la), Math.min(...lo), Math.max(...lo)];
  await fr.evaluate(({ ev, bb }) => { events = ev.map(e => ({ ...e, time: new Date(e.time) })); historicalMode = true; liveEvents = [];
    histSelWindow = { start: new Date('1900-01-01T00:00:00Z'), end: new Date('2026-12-31T00:00:00Z'), contiguous: true };
    regionIsCircle = false; regionIsPolygon = false; const bnd = L.latLngBounds([bb[0] - 0.01, bb[2] - 0.01], [bb[1] + 0.01, bb[3] + 0.01]); regionRect = L.rectangle(bnd).addTo(map); return fetchRegionEvents(bnd); }, { ev, bb });
  await fr.evaluate(() => { if (!showTimeMag) toggleTimeMag(); }); await fr.waitForFunction(n => document.querySelector('#tmSvg circle') && lastTmEvList.length === n && window.lastBenioff, ev.length, { timeout: 90000 }); await fr.waitForTimeout(1500);
  const a = await fr.evaluate(OLC); await fr.evaluate(() => redrawRegionMarkers()); await fr.waitForTimeout(500); const r = await fr.evaluate(OLC);
  if (v === 'masaustu' && k === 'marmara') { await fr.evaluate(() => { if (showTimeMag) toggleTimeMag(); map.fitBounds(regionRect.getBounds()); }); await fr.waitForTimeout(1500); await p.screenshot({ path: path.join(SP, `harita_${s}_marmara.png`) }); }
  await ctx.close(); return { tarihsel: a, redraw: r, hata: errs }; }
// Canlı EMSC (fikstürden yanıt, istenen pencereye uyulur)
const EV = FIX.adiyaman.filter(e => Date.parse(e.time) >= Date.parse('1998-01-01T00:00:00Z')); EV.forEach((e, i) => { e.eid = 'E' + i; });
const satir = e => `${e.eid}|${new Date(Date.parse(e.time)).toISOString().replace(/\.000Z$/, 'Z')}|${e.lat}|${e.lon}|${e.dep ?? 10}|EMSC|EMSC|EMSC|1|ml|${e.mw ?? e.mag}|EMSC|${e.place || 'CENTRAL TURKEY'}`;
const HDR = '#EventID|Time|Latitude|Longitude|Depth/km|Author|Catalog|Contributor|ContributorID|MagType|Magnitude|MagAuthor|EventLocationName\n';
const yanit = u => { const q = new URL(u).searchParams, t0 = Date.parse(q.get('starttime') + 'Z'), t1 = Date.parse(q.get('endtime') + 'Z'), yari = /\/count\?|orderby=time-asc/.test(u);
  const Lx = EV.filter(e => { const t = Date.parse(e.time); return t >= t0 && (yari ? t < t1 : t <= t1); }).sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
  return /\/count\?/.test(u) ? { ct: 'application/xml', body: `<Count><Events>${Lx.length}</Events></Count>` } : { ct: 'text/plain', body: HDR + Lx.map(satir).join('\n') }; };
async function canli(b, s, v, parcali) { const [vp, dsf] = VP[v], ctx = await ortam(b, vp, dsf);
  await ctx.route(/seismicportal\.eu/, r => { const y = yanit(r.request().url()); r.fulfill({ status: 200, contentType: y.ct, body: y.body }); });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(`http://localhost:${PORT}/${s}/index.html`); const fr = p.mainFrame(); await hazir(fr); await fr.waitForTimeout(2500);
  await fr.evaluate(async (parcali) => { historicalMode = false; regionSource = 'emsc'; const set = (id, v) => { const el = document.getElementById(id); if (el.type === 'checkbox') el.checked = v; else el.value = v; };
    set('regionDateFrom', '2000-01-01'); set('regionDateTo', '2026-11-28'); set('regionMagMin', '2.5'); set('regionLimit', '20000'); set('regionChunked', parcali);
    if (regionRect) { map.removeLayer(regionRect); regionRect = null; } regionIsCircle = false; regionIsPolygon = false;
    const bnd = L.latLngBounds([35.94, 37.05], [38.761, 40.63]); regionRect = L.rectangle(bnd).addTo(map); await fetchRegionEvents(bnd); if (!showTimeMag) toggleTimeMag(); }, parcali);
  await fr.waitForFunction(() => document.querySelector('#tmSvg circle') && lastTmEvList.length === regionEvents.length && window.lastBenioff, null, { timeout: 90000 }); await fr.waitForTimeout(1500);
  const r = await fr.evaluate(OLC); await ctx.close(); return { ...r, hata: errs }; }
(async () => { const b = await chromium.launch(), OUT = {};
  for (const v of Object.keys(VP)) { for (const k of Object.keys(FIX)) { const R = {}; for (const s of SURUM) R[s] = await tarihsel(b, s, k, v); OUT[`tarihsel|${k}|${v}`] = R; console.log('tarihsel', k, v); }
    for (const pc of [false, true]) { const R = {}; for (const s of SURUM) R[s] = await canli(b, s, v, pc); OUT[`canli${pc ? '-parcali' : ''}|adiyaman|${v}`] = R; console.log('canlı', pc, v); } }
  fs.writeFileSync(path.join(SP, 'harita_orneklem_rapor.json'), JSON.stringify(OUT, null, 1)); await b.close(); })();
