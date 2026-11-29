// PR-1 (eksik derinlik null koruma + derinlik süzgeci kural (b)) — regresyon testi (CI dışı, elle; 2026-11-29).
// Sürümler KOK/ref (origin/main) ve KOK/pr1 (bu dal) ayrı dizinlerden sunulur (diğer dosyalar depoya sembolik bağlantı). Sunucu :8774 → KOK.
// T1  Süzgeç kapalı, gerçek veri (Adıyaman / İzmit-doğu / Marmara fikstürleri): b(t), istatistik, G-R, Benioff, olay sayısı, M–t SVG,
//     bölge durum satırı ref ile BİREBİR aynı (veride null derinlik yok → bugünkü sonuçlar değişmemeli). Masaüstü + mobil.
// T2  Yapay null derinlikli olaylar (Adıyaman + 5 null + 3 tam 0 km): hata yok; süzgeç kapalıyken hepsi dahil; bölge derinlik süzgeci
//     0–30 km etkinken null hariç, 0 km dahil, durum satırında "derinliği bilinmeyen 5 olay"; ana harita süzgecinde de aynı kural.
// T3  Ayrıştırıcılar: parseEMSCText / parseGeoJSON / depNum / depTxt.
// T4  Canlı EMSC yolu (sahte yanıt, boş derinlik) — açılır pencere hatasız, "bilinmiyor".
// T5  AFAD bölge yolu (sahte JSON, dep: null) — süzgeç kuralı + durum satırı.
// T6  EMSC WebSocket (sahte bağlantı, boş derinlik) — olay eklenir, açılır pencere "bilinmiyor".
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const LB = process.env.LB, SP = process.env.SP, ROOT = path.join(__dirname, '..', '..'), PORT = 8774;
const iso = t => (/[zZ]$|[+-]\d\d:?\d\d$/.test(t) ? t : t.replace(' ', 'T') + 'Z');
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')).events.map(e => ({ ...e, time: iso(e.time) }));
const FIX = { adiyaman: J('scripts/fixtures/gk74_ctx_adiyaman_catalog.json'), izmit_dogu: J('scripts/fixtures/gk74_ctx_izmit_dogu_catalog.json'), marmara: J('data/eq_marmara_catalog.json') };
const VP = { masaustu: [{ width: 1400, height: 1000 }, 1], mobil: [{ width: 390, height: 844 }, 2] };
const YAPAY = [...[0, 1, 2, 3, 4].map(i => ({ time: `2010-0${i + 1}-15T10:00:00Z`, lat: 37.6 + i * 0.05, lon: 38.4, dep: null, mag: 3.5, mw: 3.5, mtype: 'mw', place: 'YAPAY-NULL', src: 'EMSC' })),
  ...[0, 1, 2].map(i => ({ time: `2011-0${i + 1}-15T10:00:00Z`, lat: 37.7, lon: 38.5 + i * 0.05, dep: 0, mag: 3.6, mw: 3.6, mtype: 'mw', place: 'YAPAY-SIFIR', src: 'EMSC' }))];
async function ortam(b, vp, dsf, ws) { const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: dsf, serviceWorkers: 'block', timezoneId: 'Europe/Istanbul' });
  if (ws) await ctx.addInitScript(() => { window.WebSocket = class { constructor() { setTimeout(() => { this.onopen && this.onopen();
    this.onmessage && this.onmessage({ data: JSON.stringify({ action: 'create', data: { lat: 38.4, lon: 38.4, mag: 3.4, depth: '', flynn_region: 'YAPAY-WS', time: new Date().toISOString() } }) }); }, 6000); } close() {} send() {} }; });
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js', contentType: 'application/javascript' }));
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css', contentType: 'text/css' }));
  await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js', contentType: 'application/javascript' }));
  await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet/.test(u.href), r => r.abort()); return ctx; }
const hazir = fr => fr.waitForFunction(() => typeof events !== 'undefined' && typeof map !== 'undefined' && map && typeof fetchRegionEvents === 'function', null, { timeout: 90000 });
const oku = fr => fr.evaluate(() => ({ ser: JSON.stringify((lastBts.ser || lastBts.series).map(q => [q.t, q.b, q.lo, q.hi, q.t0, q.t1])), stats: (document.getElementById('tmStats') || {}).innerText || '',
  ben: window.lastBenioff && window.lastBenioff.total, n: lastTmEvList.length, gr: JSON.stringify(lastGrSimple), mt: document.getElementById('tmSvg').innerHTML, durum: (document.getElementById('statusTxt') || {}).innerText || '' }));
async function yukle(fr, ev, dep) { const la = ev.map(e => e.lat), lo = ev.map(e => e.lon), bb = [Math.min(...la), Math.max(...la), Math.min(...lo), Math.max(...lo)];
  return fr.evaluate(async ({ ev, bb, dep }) => { events = ev.map(e => ({ ...e, time: new Date(e.time) })); historicalMode = true; liveEvents = [];
    histSelWindow = { start: new Date('1900-01-01T00:00:00Z'), end: new Date('2026-12-31T00:00:00Z'), contiguous: true };
    document.getElementById('regionDepMin').value = dep ? dep[0] : ''; document.getElementById('regionDepMax').value = dep ? dep[1] : '';
    if (regionRect) { try { map.removeLayer(regionRect); } catch (e) {} regionRect = null; }
    regionIsCircle = false; regionIsPolygon = false; const bnd = L.latLngBounds([bb[0] - 0.01, bb[2] - 0.01], [bb[1] + 0.01, bb[3] + 0.01]); regionRect = L.rectangle(bnd).addTo(map); await fetchRegionEvents(bnd);
    const y = regionEvents.filter(e => /YAPAY/.test(e.place));
    return { n: regionEvents.length, yapayNull: y.filter(e => e.dep == null).length, yapaySifir: y.filter(e => e.dep === 0).length, durum: (document.getElementById('statusTxt') || {}).innerText || '' }; }, { ev, bb, dep }); }
async function sayfa(b, s, vpAd, ws) { const [vp, dsf] = VP[vpAd], ctx = await ortam(b, vp, dsf, ws), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/${s}/index.html`); await hazir(p.mainFrame()); await p.waitForTimeout(2500); return { ctx, p, fr: p.mainFrame(), errs }; }
(async () => { const b = await chromium.launch(), OUT = { T1: {}, T2: {}, T3: {}, T4: {}, T5: {}, T6: {} };
  // T1
  for (const k of Object.keys(FIX).filter(k => !process.env.T1_BOLGE || k === process.env.T1_BOLGE)) for (const v of Object.keys(VP).filter(v => !process.env.T1_VP || v === process.env.T1_VP)) { const R = {};
    for (const s of ['ref', 'pr1']) { const { ctx, fr, errs } = await sayfa(b, s, v); const y = await yukle(fr, FIX[k]);
      await fr.evaluate(() => { if (!showTimeMag) toggleTimeMag(); }); await fr.waitForFunction(n => document.querySelector('#tmSvg circle') && lastTmEvList.length === n && window.lastBenioff, FIX[k].length, { timeout: 90000 }); await fr.waitForTimeout(2000);
      R[s] = { ...(await oku(fr)), yukle: y, hata: errs.slice() }; await ctx.close(); }
    OUT.T1[`${k}|${v}`] = { ayni: ['ser', 'stats', 'ben', 'n', 'gr', 'mt'].filter(f => R.ref[f] !== R.pr1[f]),   // genel durum satırı arka plan yükleyicisinin geri sayımıyla değişir; bölge durumu ayrıca karşılaştırılır (bolgeDurumAyni)
 n: R.pr1.n, durum: { ref: R.ref.durum, pr1: R.pr1.durum }, bolgeDurumAyni: R.ref.yukle.durum === R.pr1.yukle.durum, bolgeDurum: R.pr1.yukle.durum, hata: [...R.ref.hata, ...R.pr1.hata] }; console.log('T1', k, v); }
  if (process.env.YALNIZ_T1) { fs.writeFileSync(path.join(SP, 'pr1_T1.json'), JSON.stringify(OUT.T1, null, 1)); await b.close(); return; }
  // T2 (+ ana harita süzgeci)
  for (const v of Object.keys(VP)) for (const s of ['ref', 'pr1']) { const { ctx, fr, errs } = await sayfa(b, s, v); const ev = FIX.adiyaman.concat(YAPAY);
    const kapali = await yukle(fr, ev), acik = await yukle(fr, ev, ['0', '30']);
    const ana = await fr.evaluate(() => { ['fDepMin', 'fDepMax'].forEach((id, i) => document.getElementById(id).value = i ? '30' : '0'); applyFilterInputs(); const a = document.getElementById('filterCount').textContent;
      resetFilterInputs(); return { acik: a, kapali: document.getElementById('filterCount').textContent }; });
    OUT.T2[`${s}|${v}`] = { kapali, acik, ana, hata: errs.slice() }; await ctx.close(); }
  console.log('T2');
  // T3
  { const { ctx, fr, errs } = await sayfa(b, 'pr1', 'masaustu'); OUT.T3 = await fr.evaluate(() => {
      const t = '#EventID|Time|Latitude|Longitude|Depth/km|Author|Catalog|Contributor|ContributorID|MagType|Magnitude|MagAuthor|EventLocationName\n' +
        'a|2020-01-01T00:00:00Z|38|38||EMSC|EMSC|EMSC|1|ml|3.1|EMSC|X\nb|2020-01-01T00:00:00Z|38|38|0|EMSC|EMSC|EMSC|1|ml|3.1|EMSC|X\nc|2020-01-01T00:00:00Z|38|38|12.5|EMSC|EMSC|EMSC|1|ml|3.1|EMSC|X';
      const g = { features: [[38, 38, null], [38, 38, 0], [38, 38, 7.2]].map((c, i) => ({ id: 'u' + i, geometry: { coordinates: c }, properties: { mag: 3, time: 0 } })) };
      return { emsc: parseEMSCText(t).map(e => e.dep), usgs: parseGeoJSON(g).map(e => e.dep), depNum: ['', ' ', null, undefined, 'abc', NaN, '0', 0, '5.5', 5.5].map(depNum),
        depTxt: [null, 0, 12.34].map(d => depTxt(d)) }; }); OUT.T3.hata = errs; await ctx.close(); }
  console.log('T3');
  // T4 canlı EMSC (sahte yanıt)
  for (const s of ['ref', 'pr1']) { const [vp, dsf] = VP.masaustu, ctx = await ortam(b, vp, dsf);
    await ctx.route(/seismicportal\.eu/, r => r.fulfill({ status: 200, contentType: 'text/plain', body: '#EventID|Time|Latitude|Longitude|Depth/km|Author|Catalog|Contributor|ContributorID|MagType|Magnitude|MagAuthor|EventLocationName\n' +
      'n1|2020-05-01T00:00:00Z|37.5|38.5||EMSC|EMSC|EMSC|1|ml|3.1|EMSC|YAPAY-NULL\nz1|2020-05-02T00:00:00Z|37.6|38.5|0|EMSC|EMSC|EMSC|1|ml|3.2|EMSC|YAPAY-SIFIR\nk1|2020-05-03T00:00:00Z|37.7|38.5|9|EMSC|EMSC|EMSC|1|ml|3.3|EMSC|NORMAL' }));
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(`http://localhost:${PORT}/${s}/index.html`); await hazir(p.mainFrame()); await p.waitForTimeout(2500);
    OUT.T4[s] = { ...(await p.evaluate(async () => { historicalMode = false; regionSource = 'emsc'; document.getElementById('regionDateFrom').value = '2020-01-01'; document.getElementById('regionDateTo').value = '2020-12-31';
      document.getElementById('regionChunked').checked = false; document.getElementById('regionDepMin').value = ''; document.getElementById('regionDepMax').value = '';
      if (regionRect) { map.removeLayer(regionRect); regionRect = null; } const bnd = L.latLngBounds([37, 38], [38, 39]); regionRect = L.rectangle(bnd).addTo(map); await fetchRegionEvents(bnd);
      const pop = []; regionLayer.eachLayer(l => { const c = l.getPopup && l.getPopup() && l.getPopup().getContent(); if (c) pop.push((String(c).match(/Depth: ([^<]*)/) || [])[1]); });
      return { dep: regionEvents.map(e => e.dep), popup: pop.sort() }; })), hata: errs }; await ctx.close(); }
  console.log('T4');
  // T5 AFAD (sahte JSON)
  for (const s of ['ref', 'pr1']) for (const dep of [null, ['0', '30']]) { const [vp, dsf] = VP.masaustu, ctx = await ortam(b, vp, dsf);
    await ctx.route(/eq_[a-z]+_afad\.json/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ generated: new Date().toISOString(), events: [
      { lat: 37.5, lon: 38.5, dep: null, mag: 3.1, mw: 3.1, mtype: 'ML', place: 'YAPAY-NULL', time: '2026-11-29T10:00:00Z' }, { lat: 37.6, lon: 38.5, dep: 0, mag: 3.2, mtype: 'ML', place: 'YAPAY-SIFIR', time: '2026-11-29T10:00:00Z' },
      { lat: 37.7, lon: 38.5, dep: 9, mag: 3.3, mtype: 'ML', place: 'NORMAL', time: '2026-11-29T10:00:00Z' }] }) }));
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(`http://localhost:${PORT}/${s}/index.html`); await hazir(p.mainFrame()); await p.waitForTimeout(2500);
    OUT.T5[`${s}|${dep ? 'süzgeç 0–30' : 'süzgeç kapalı'}`] = { ...(await p.evaluate(async dep => { historicalMode = false; regionSource = 'afad';
      document.getElementById('regionDepMin').value = dep ? dep[0] : ''; document.getElementById('regionDepMax').value = dep ? dep[1] : '';
      if (regionRect) { map.removeLayer(regionRect); regionRect = null; } regionIsCircle = false; regionIsPolygon = false; const bnd = L.latLngBounds([37, 38], [38, 39]); regionRect = L.rectangle(bnd).addTo(map); await fetchRegionEvents(bnd);
      return { olaylar: regionEvents.map(e => `${e.place}:${e.dep}`).sort(), durum: (document.getElementById('statusTxt') || {}).innerText || '' }; }, dep)), hata: errs }; await ctx.close(); }
  console.log('T5');
  // T6 WebSocket (sahte bağlantı)
  for (const s of ['ref', 'pr1']) { const { ctx, p, errs } = await sayfa(b, s, 'masaustu', true); await p.waitForTimeout(7000);
    OUT.T6[s] = { ...(await p.evaluate(() => { const L0 = liveEvents.filter(e => e.place === 'YAPAY-WS'); const pop = []; liveMarkers.eachLayer(l => { const c = l.getPopup && l.getPopup() && l.getPopup().getContent(); if (c && /YAPAY-WS/.test(c)) pop.push(String(c).split('<br>')[2]); });
      return { eklendi: L0.length, dep: L0.map(e => e.dep), popup: pop }; })), hata: errs }; await ctx.close(); }
  fs.writeFileSync(path.join(SP, 'pr1_rapor.json'), JSON.stringify(OUT, null, 1)); console.log('bitti'); await b.close(); })();
