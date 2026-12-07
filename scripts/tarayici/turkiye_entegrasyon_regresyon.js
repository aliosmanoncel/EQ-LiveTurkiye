// Tarayıcı regresyon testi — Türkiye entegrasyonu: altı bileşen birlikte (2026-12-07).
// Bileşenler: AFAD Hazard (TUCBS WMS) · AFAD deprem kataloğu (GitHub statik) · EMSC (GitHub statik + FDSN) ·
//             Risk (ESRM20) · Av.Hazard (ESHM20) · VS30 (yerel PNG). Global modun USGS kaynağı yalnız mod geçişi için taklit edilir.
// Her kaynak FARKLI sayıda olayla yanıtlanır; böylece hangi kaynağın yüklendiği olay sayısından anlaşılır:
//   GitHub EMSC dosyaları 7 · GitHub AFAD dosyaları 5 · EMSC FDSN 9 · USGS FDSN 11.
// Denetimler (ekran: masaüstü 1366×860 ve mobil 390×844; her biri başarısızsa çıkış kodu 1):
//  T1 Türkiye modu: katalog GitHub/EMSC (7); dört katman (Hazard, Risk, Av.Hazard, VS30) birlikte açık; karolar yüklü; uyarı yok.
//  T2 AFAD kataloğu (Kaynak: AFAD, 1 Hafta): 5 olay; katmanlar etkilenmez.
//  T3 EMSC modu: katalog EMSC FDSN (9); katmanlar açık kalır.  T4 Global modu: katalog USGS (11); katmanlar açık kalır.
//  T5 Türkiye'ye dönüş: katalog yeniden GitHub/EMSC (7).
//  V1 VS30 noktası (Ankara): yaklaşık sınıf + VS30 değeri + AFAD TDTH yönlendirme kutusu. V2 ABD noktası: "henüz eklenmedi", araç kutusu yok.
//  C1 Katman çakışması: dört katman ayrı kapsayıcılarda, birbirini haritadan kaldırmıyor; notlar birbiriyle ve
//     (mobilde) yakınlaştırma / Paneller düğmeleriyle çakışmıyor.
//  K1 Dört katman kapatılınca hiçbiri haritada kalmıyor; servis uyarısı ve kapsam notu gizli.
//  O1 GitHub verisi yok (404) → Türkiye modunda EMSC FDSN yedeğine geçer (9).
//  O2 Tüm katalog kaynakları erişilemez → "Deprem kataloğu kaynakları yanıt vermedi" mesajı; AFAD Hazard uyarısı ÇIKMAZ (iki sorun karışmaz).
//  O3 AFAD Hazard servisi erişilemez, katalog sağlam → Hazard uyarısı 'unreachable'; katalog (7) ve Risk/Av.Hazard karoları etkilenmez.
//  O4 Risk servisi erişilemez → AFAD Hazard uyarısı ÇIKMAZ; Hazard ve Av.Hazard karoları yüklü.
//  K2 Katman adresleri ve parametreleri beklenen değerlerde (Hazard, Risk, Av.Hazard).
//  E  Sayfa hatası (pageerror) yok. leaflet.heat'in bilinen getSize hatası ayrı sayılır (BILINEN_leaflet_heat_getSize).
// Ağ gerekmez. Ortam: LB = leaflet@1.9.4 ve leaflet.heat@0.2.0 klasörü (npm pack), SP = ekran görüntüsü klasörü, PORT = yerel sunucu (varsayılan 8773).
// Kullanım: LB=/tmp/lb SP=/tmp/sp PORT=8773 node scripts/tarayici/turkiye_entegrasyon_regresyon.js
const { chromium } = require('playwright');
const LB = process.env.LB, SP = process.env.SP || '.', PORT = process.env.PORT || '8773';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64');
const sonuc = {}, hatalar = [], bekle = ms => new Promise(r => setTimeout(r, ms));
const dogrula = (ad, kosul, ayrinti) => { sonuc[ad] = kosul ? 'GEÇTİ' : 'KALDI'; if (!kosul) hatalar.push(ad + ': ' + JSON.stringify(ayrinti)); };
// ── Fikstürler: zamanlar "şimdi"ye göre üretilir (her zaman penceresinin içinde kalır)
const olaylar = (n, etiket) => Array.from({ length: n }, (_, i) => ({ lat: 37 + i * 0.3, lon: 28 + i * 1.1, dep: 10, mag: 3.5 + (i % 4) * 0.4,
  time: new Date(Date.now() - (i + 1) * 3600e3).toISOString(), place: `${etiket}-${i + 1}` }));
const github = etiket => JSON.stringify({ generated: new Date().toISOString(), events: olaylar(etiket === 'AFAD' ? 5 : 7, etiket) });
const emscText = () => '#EventID|Time|Latitude|Longitude|Depth/km|Author|Catalog|Contributor|ContributorID|MagType|Magnitude|MagAuthor|EventLocationName\n' +
  olaylar(9, 'EMSC').map((e, i) => [`T${i}`, e.time.replace('Z', ''), e.lat, e.lon, e.dep, 'EMSC', 'EMSC-RTS', 'EMSC', `T${i}`, 'ml', e.mag, 'EMSC', e.place].join('|')).join('\n');
const usgsJson = () => JSON.stringify({ type: 'FeatureCollection', features: olaylar(11, 'USGS').map((e, i) => ({ type: 'Feature', id: `us${i}`,
  geometry: { type: 'Point', coordinates: [e.lon, e.lat, e.dep] }, properties: { mag: e.mag, magType: 'mb', place: e.place, time: Date.parse(e.time) } })) });
(async () => {
  const b = await chromium.launch(); const tumErr = [];
  const sayfa = async (w, h, ariza = {}) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', isMobile: w < 600, hasTouch: w < 600 });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    if (ctx.routeWebSocket) await ctx.routeWebSocket(/./, ws => ws.close());   // EMSC canlı akışı: deterministik olsun diye kapalı
    await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js', contentType: 'application/javascript' }));
    await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css', contentType: 'text/css' }));
    await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js', contentType: 'application/javascript' }));
    const png = (r, kapali) => kapali ? r.abort() : r.fulfill({ status: 200, contentType: 'image/png', body: PNG });
    await ctx.route(u => /tucbs-public-api\.csb\.gov\.tr/.test(u.href), r => png(r, ariza.hazard));
    await ctx.route(u => /eu-risk\.eucentre\.it/.test(u.href), r => png(r, ariza.risk));
    await ctx.route(u => /efehrmaps\.ethz\.ch/.test(u.href), r => png(r, ariza.euhaz));
    await ctx.route(u => /raw\.githubusercontent\.com\/aliosmanoncel\/EQ-LiveTurkiye\/main\/data\/eq_(hour|daily|week|month|annual)(_afad|_usgs)?\.json/.test(u.href), r =>
      ariza.github === 'abort' ? r.abort() : ariza.github === '404' ? r.fulfill({ status: 404, body: 'yok' }) :
      r.fulfill({ status: 200, contentType: 'application/json', body: github(/_afad\.json/.test(r.request().url()) ? 'AFAD' : 'EMSC') }));
    await ctx.route(u => /seismicportal\.eu\/fdsnws\/event\/1\/query/.test(u.href), r => ariza.fdsn ? r.abort() : r.fulfill({ status: 200, contentType: 'text/plain', body: emscText() }));
    await ctx.route(u => /earthquake\.usgs\.gov\/fdsnws\/event\/1\/query/.test(u.href), r => ariza.fdsn ? r.abort() : r.fulfill({ status: 200, contentType: 'application/json', body: usgsJson() }));
    await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet|tucbs-public-api|eu-risk\.eucentre|efehrmaps|raw\.githubusercontent\.com\/aliosmanoncel\/EQ-LiveTurkiye\/main\/data\/eq_|seismicportal\.eu\/fdsnws\/event|earthquake\.usgs\.gov\/fdsnws\/event/.test(u.href), r => r.abort());
    await p.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof toggleLayer === 'function' && typeof map !== 'undefined' && typeof loadData === 'function', null, { timeout: 60000 });
    return { p, ctx, errs }; };
  const olaySayisi = (p, n, ms = 20000) => p.waitForFunction(n => typeof events !== 'undefined' && events.length === n, n, { timeout: ms }).then(() => true, () => false);
  const durum = p => p.evaluate(() => ({ n: typeof events !== 'undefined' ? events.length : null, status: document.getElementById('statusTxt').textContent,
    svc: (() => { const s = document.getElementById('layerSvcNote'); return getComputedStyle(s).display !== 'none' ? s.dataset.state : 'yok'; })(),
    cov: getComputedStyle(document.getElementById('layerCovNote')).display !== 'none' }));
  const katmanlar = p => p.evaluate(() => { const f = l => l ? { acik: map.hasLayer(l), yuklu: l._container ? l._container.querySelectorAll('img.leaflet-tile-loaded').length : null,
      url: l._url || null, layers: l.wmsParams ? l.wmsParams.layers : null, version: l.wmsParams ? l.wmsParams.version : null, opacity: l.options ? l.options.opacity : null } : { acik: false };
    return { hazard: f(hazardLayer), risk: f(riskLayer), euhaz: f(euHazLayer), vs30: { acik: !!(vs30Layer && map.hasLayer(vs30Layer)) } }; });
  const dortAcik = k => k.hazard.acik && k.risk.acik && k.euhaz.acik && k.vs30.acik;
  const notCakisma = p => p.evaluate(() => { const r = id => { const e = document.getElementById(id) || document.querySelector(id); if (!e || !e.offsetParent || getComputedStyle(e).display === 'none') return null; return e.getBoundingClientRect(); };
    const kes = (a, c) => a && c && !(a.right <= c.left || a.left >= c.right || a.bottom <= c.top || a.top >= c.bottom);
    const s = r('layerSvcNote'), c = r('layerCovNote'), z = r('.leaflet-control-zoom'), m = r('mDockAll');
    return { svcCov: kes(s, c), svcZoom: kes(s, z), covZoom: kes(c, z), svcPaneller: kes(s, m), covPaneller: kes(c, m) }; });
  const kipler = [['masaustu', 1366, 860], ['mobil', 390, 844]];
  for (const [ad, w, h] of kipler) {
    const { p, ctx, errs } = await sayfa(w, h);
    // T1
    const t1n = await olaySayisi(p, 7); const t1durum = (await durum(p)).status;   // katalog durumu, katmanlar durum satırını yazmadan önce
    await p.evaluate(() => { map.setView([39, 35], 6, { animate: false }); ['hazard', 'risk', 'euhaz', 'vs30'].forEach(t => toggleLayer(t)); });
    await p.waitForFunction(() => vs30Layer && map.hasLayer(vs30Layer), null, { timeout: 15000 }).catch(() => {}); await bekle(2500);
    const k1 = await katmanlar(p), d1 = await durum(p);
    dogrula(`T1_${ad}_turkiye`, t1n && /GitHub\/EMSC/.test(t1durum) && dortAcik(k1) && k1.hazard.yuklu > 0 && k1.risk.yuklu > 0 && k1.euhaz.yuklu > 0 && d1.svc === 'yok', { t1durum, d1, k1 });
    await p.screenshot({ path: `${SP}/T-${ad}-turkiye-dort-katman.png` });
    dogrula(`C1_${ad}_cakisma`, await p.evaluate(() => new Set([hazardLayer, riskLayer, euHazLayer].map(l => l._container)).size === 3) &&
      Object.values(await notCakisma(p)).every(v => !v), await notCakisma(p));
    // V1 / V2
    await p.evaluate(() => { vs30Query(L.latLng(39.93, 32.85), 'click'); }); await bekle(2000);
    const v1 = await p.evaluate(() => { const c = document.querySelector('.vs30-pop .leaflet-popup-content'); return c ? c.innerText : ''; });
    dogrula(`V1_${ad}_vs30_ankara`, /VS30 ≈ \d+ m\/s/.test(v1) && /Z[A-E]/.test(v1) && /Resmî değer: AFAD TDTH/.test(v1), v1.slice(0, 160));
    await p.evaluate(() => { map.closePopup(); });
    // T2 AFAD kataloğu
    await p.evaluate(() => { document.querySelector('.tbtn[data-h="168"]').click(); }); await olaySayisi(p, 7);
    await p.evaluate(() => { const s = document.getElementById('srcSel'); s.value = 'afad'; s.dispatchEvent(new Event('change')); });
    const t2n = await olaySayisi(p, 5), k2 = await katmanlar(p);
    dogrula(`T2_${ad}_afad_katalogu`, t2n && dortAcik(k2), { n: (await durum(p)).n, k2 });
    await p.evaluate(() => { const s = document.getElementById('srcSel'); s.value = 'emsc'; s.dispatchEvent(new Event('change')); }); await olaySayisi(p, 7);
    // T3 / T4 / T5
    for (const [kod, mod, n, re] of [['T3', 'emsc', 9, /EMSC \(doğrudan\)/], ['T4', 'global', 11, /USGS \(doğrudan\)/], ['T5', 'tr', 7, /GitHub\/EMSC/]]) {
      await p.evaluate(m => { setScope(m); }, mod); const ok = await olaySayisi(p, n); await bekle(1500);
      const k = await katmanlar(p), d = await durum(p);
      dogrula(`${kod}_${ad}_${mod}`, ok && re.test(d.status) && dortAcik(k), { d, k });
      if (kod === 'T4') {
        await p.evaluate(() => { vs30Query(L.latLng(39, -98), 'click'); }); await bekle(1500);
        const v2 = await p.evaluate(() => { const c = document.querySelector('.vs30-pop .leaflet-popup-content'); return c ? c.innerText : ''; });
        dogrula(`V2_${ad}_vs30_abd`, /henüz eklenmedi/.test(v2) && !/Resmî değer/.test(v2), v2.slice(0, 120)); await p.evaluate(() => { map.closePopup(); });
        await p.screenshot({ path: `${SP}/T-${ad}-global.png` });
      }
    }
    // K1 kapat
    await p.evaluate(() => { ['hazard', 'risk', 'euhaz', 'vs30'].forEach(t => toggleLayer(t)); }); await bekle(800);
    const kk = await katmanlar(p), dk = await durum(p);
    dogrula(`K1_${ad}_kapat`, !kk.hazard.acik && !kk.risk.acik && !kk.euhaz.acik && !kk.vs30.acik && dk.svc === 'yok', { kk, dk });
    dogrula(`K2_${ad}_adresler`, k1.hazard.url === 'https://tucbs-public-api.csb.gov.tr/trk_afad_tdth_wms' && k1.hazard.layers === '58' && k1.hazard.version === '1.3.0' && k1.hazard.opacity === 0.8 &&
      k1.risk.url === 'https://maps.eu-risk.eucentre.it/mapproxy/European_Risk_Index_Gridded/wmts/seismic-risk/webmercator/{z}/{x}/{y}.png' &&
      k1.euhaz.url === 'https://efehrmaps.ethz.ch/cgi-bin/mapserv?map=/var/www/mapfile/eshm20data.map' && k1.euhaz.layers === 'seismic-hazard', k1);
    tumErr.push(...errs.map(e => ad + ': ' + e)); await ctx.close();
  }
  // Erişim sorunları (masaüstü; O3 ayrıca mobil)
  { const { p, ctx, errs } = await sayfa(1366, 860, { github: '404' }); const ok = await olaySayisi(p, 9);
    dogrula('O1_github_yok_emsc_yedegi', ok && /EMSC \(doğrudan\)/.test((await durum(p)).status), await durum(p)); tumErr.push(...errs); await ctx.close(); }
  { const { p, ctx, errs } = await sayfa(1366, 860, { github: 'abort', fdsn: true });
    await p.evaluate(() => { map.setView([39, 35], 6, { animate: false }); toggleLayer('hazard'); });
    const msg = await p.waitForFunction(() => /Deprem kataloğu kaynakları yanıt vermedi/.test(document.getElementById('statusTxt').textContent), null, { timeout: 30000 }).then(() => true, () => false);
    await bekle(1500); const d = await durum(p);
    dogrula('O2_katalog_yok_hazard_uyarisi_cikmaz', msg && d.svc === 'yok', d);
    await p.screenshot({ path: `${SP}/O2-katalog-yok-hazard-saglam.png` }); tumErr.push(...errs); await ctx.close(); }
  for (const [ad, w, h] of kipler) {
    const { p, ctx, errs } = await sayfa(w, h, { hazard: true }); await olaySayisi(p, 7);
    await p.evaluate(() => { map.setView([39, 35], 6, { animate: false }); ['risk', 'euhaz', 'hazard'].forEach(t => toggleLayer(t)); }); await bekle(3000);
    const d = await durum(p), k = await katmanlar(p);
    dogrula(`O3_${ad}_hazard_yok_katalog_saglam`, d.svc === 'unreachable' && d.n === 7 && !/yanıt vermedi/.test(d.status) && k.risk.yuklu > 0 && k.euhaz.yuklu > 0 && k.hazard.yuklu === 0, { d, k });
    await p.screenshot({ path: `${SP}/O3-${ad}-hazard-yok-katalog-saglam.png` }); tumErr.push(...errs); await ctx.close(); }
  { const { p, ctx, errs } = await sayfa(1366, 860, { risk: true }); await olaySayisi(p, 7);
    await p.evaluate(() => { map.setView([39, 35], 6, { animate: false }); ['risk', 'euhaz', 'hazard'].forEach(t => toggleLayer(t)); }); await bekle(3000);
    const d = await durum(p), k = await katmanlar(p);
    dogrula('O4_risk_yok_hazard_uyarisi_cikmaz', d.svc === 'yok' && k.hazard.yuklu > 0 && k.euhaz.yuklu > 0 && k.risk.yuklu === 0, { d, k }); tumErr.push(...errs); await ctx.close(); }
  // BİLİNEN HATA (ayrı düzeltme PR'ı): leaflet.heat 0.2.0, ısı katmanı kaldırılırken zamanlanmış yeniden çizimi iptal etmiyor →
  // "Cannot read properties of null (reading 'getSize')" (_redraw). Yalnız bu hata ayrı sayılır; başka her sayfa hatası testi düşürür.
  const BILINEN = /reading 'getSize'/; const bilinen = tumErr.filter(e => BILINEN.test(e)), diger = tumErr.filter(e => !BILINEN.test(e));
  sonuc.BILINEN_leaflet_heat_getSize = bilinen.length;
  dogrula('E_sayfa_hatasi_yok', diger.length === 0, diger);
  await b.close();
  console.log(JSON.stringify({ sonuc, hatalar }, null, 1));
  process.exit(hatalar.length ? 1 : 0);
})();
