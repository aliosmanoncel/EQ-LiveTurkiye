// Tarayıcı regresyon testi: AFAD Hazard servisi yanıt vermediğinde bilgilendirme (2026-12-07).
// Dört durum ayrı tutulur: yavaş yanıt (< 15 sn, uyarı yok) · yanıt yok (≥ 15 sn, 'noresponse') · başarısız ('unreachable'/'partial') · başarılı ('ok').
// Denetimler (her biri başarısızsa çıkış kodu 1):
//  Y1  4 sn gecikmeli BAŞARILI yanıt: bekleme sırasında ve sonrasında uyarı yok.
//  Y2  4 sn gecikmeli HATA: bekleme sırasında uyarı yok; yanıt gelince 'unreachable'.
//  Y3  Yanıt yok: 10. sn'de uyarı yok; 16. sn'de 'noresponse'; bekleyen istekler sonra BAŞARIYLA yanıtlanınca uyarı kendiliğinden kalkar.
//  Y4  Yanıt yok → bekleyen istekler sonra HATA ile yanıtlanınca 'unreachable'.
//  Y5  Karışık: karoların yarısı hemen yüklenir, yarısı yanıt vermez → 16. sn'de 'noresponse'; sonra başarılı yanıt → uyarı kalkar.
//  Y6  Yanıt yok sürerken katman kapatılır → uyarı kalkar; sonra gelen yanıtlar uyarıyı geri getirmez.
//  Y7  İstekler İPTAL EDİLMEZ: 'noresponse' gösterilirken bekleyen istek sayısı değişmez; ek istek başlatılmaz.
//  R   Önceki davranış: anında hata → 'unreachable'; yarısı hata → 'partial'; servis dönüp harita kaydırılınca eski boş karolar varken 'partial' sürer.
//  K1  Hazard / Risk / Av.Hazard adres ve parametreleri beklenen değerlerde; Risk ve Av.Hazard karoları yükleniyor.
//  E   Sayfa hatası yok.
// Ağ gerekmez. Ortam: LB = leaflet@1.9.4 ve leaflet.heat@0.2.0 klasörü (npm pack), SP = ekran görüntüsü klasörü, PORT = yerel sunucu (varsayılan 8773).
// Kullanım: LB=/tmp/lb SP=/tmp/sp PORT=8773 node scripts/tarayici/hazard_uyari_yanit_yok_regresyon.js   (~3 dk; 15 sn eşiği gerçek süreyle sınanır)
const { chromium } = require('playwright');
const LB = process.env.LB, SP = process.env.SP || '.', PORT = process.env.PORT || '8773';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64');
const sonuc = {}, hatalar = [], bekle = ms => new Promise(r => setTimeout(r, ms));
const dogrula = (ad, kosul, ayrinti) => { sonuc[ad] = kosul ? 'GEÇTİ' : 'KALDI'; if (!kosul) hatalar.push(ad + ': ' + JSON.stringify(ayrinti)); };
(async () => {
  const b = await chromium.launch(); const tumErr = [];
  // mod: 'ok' | 'fail' | 'hang' | 'mixed' (çift sıradakiler hemen başarılı, tekler bekler) ; gecikme ms
  const S = { mod: 'fail', gecikme: 0, n: 0, bekleyen: [] };
  const serbestBirak = async basarili => { const l = S.bekleyen.splice(0); for (const r of l) { try { basarili ? await r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : await r.abort(); } catch (e) {} } return l.length; };
  const sayfa = async (w, h) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', isMobile: w < 600, hasTouch: w < 600 });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js', contentType: 'application/javascript' }));
    await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css', contentType: 'text/css' }));
    await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js', contentType: 'application/javascript' }));
    await ctx.route(u => /tucbs-public-api\.csb\.gov\.tr/.test(u.href), async r => {
      const i = S.n++; if (S.gecikme) await bekle(S.gecikme);
      if (S.mod === 'hang' || (S.mod === 'mixed' && i % 2 === 1)) { S.bekleyen.push(r); return; }
      return S.mod === 'fail' || (S.mod === 'half' && i % 2 === 1) ? r.abort() : r.fulfill({ status: 200, contentType: 'image/png', body: PNG }); });
    await ctx.route(u => /eu-risk\.eucentre\.it|efehrmaps\.ethz\.ch/.test(u.href), r => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
    await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet|tucbs-public-api|eu-risk\.eucentre|efehrmaps/.test(u.href), r => r.abort());
    await p.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof toggleLayer === 'function' && typeof map !== 'undefined', null, { timeout: 60000 }); await bekle(1500);
    await p.evaluate(() => { setScope('tr'); map.setView([39, 35], 6, { animate: false }); });
    return { p, ctx, errs }; };
  const not = p => p.evaluate(() => { const s = document.getElementById('layerSvcNote');
    return { durum: getComputedStyle(s).display !== 'none' ? s.dataset.state : 'yok', metin: s.textContent.slice(0, 70) }; });
  const ac = async (p, mod, gecikme = 0) => { Object.assign(S, { mod, gecikme, n: 0 }); S.bekleyen.length = 0; await p.evaluate(() => { toggleLayer('hazard'); }); };
  // Y1 / Y2 — yavaş yanıt
  for (const [ad, mod, beklenen] of [['Y1_yavas_basarili', 'ok', 'yok'], ['Y2_yavas_hata', 'fail', 'unreachable']]) {
    const { p, ctx, errs } = await sayfa(1366, 860); await ac(p, mod, 4000);
    await bekle(2000); const a = await not(p); await bekle(4500); const c = await not(p);
    dogrula(ad, a.durum === 'yok' && c.durum === beklenen, { beklemede: a, sonra: c }); tumErr.push(...errs); await ctx.close(); }
  // Y3 / Y4 / Y7 — yanıt yok, sonra başarılı / hata
  for (const [ad, basarili, beklenen] of [['Y3_yanit_yok_sonra_basarili', true, 'yok'], ['Y4_yanit_yok_sonra_hata', false, 'unreachable']]) {
    const { p, ctx, errs } = await sayfa(1366, 860); await ac(p, 'hang');
    await bekle(10000); const t10 = await not(p); await bekle(6500); const t16 = await not(p);
    const istek16 = S.n, bekleyen16 = S.bekleyen.length;
    if (basarili) { await p.screenshot({ path: `${SP}/B-masaustu-yanit-yok.png` }); }
    await bekle(3000); const istek19 = S.n;
    if (basarili) dogrula('Y7_istekler_iptal_edilmez', bekleyen16 > 0 && S.bekleyen.length === bekleyen16 && istek19 === istek16, { bekleyen16, simdi: S.bekleyen.length, istek16, istek19 });
    const sb = await serbestBirak(basarili); await bekle(1500); const son = await not(p);
    dogrula(ad, t10.durum === 'yok' && t16.durum === 'noresponse' && /15 saniyedir yanıt vermiyor/.test(t16.metin) && son.durum === beklenen, { t10, t16, serbestBirakilan: sb, son });
    if (basarili) await p.screenshot({ path: `${SP}/B-masaustu-yanit-geldi-uyari-kalkti.png` });
    tumErr.push(...errs); await ctx.close(); }
  // Y5 — karışık
  { const { p, ctx, errs } = await sayfa(1366, 860); await ac(p, 'mixed');
    await bekle(16500); const t16 = await not(p); await serbestBirak(true); await bekle(1500); const son = await not(p);
    dogrula('Y5_karisik', t16.durum === 'noresponse' && son.durum === 'yok', { t16, son }); tumErr.push(...errs); await ctx.close(); }
  // Y6 — katman kapatılır (mobil boyutta: durum mantığı ekran boyutundan bağımsız)
  { const { p, ctx, errs } = await sayfa(390, 844); await ac(p, 'hang');
    await bekle(16500); const t16 = await not(p);
    await p.screenshot({ path: `${SP}/B-mobil-390-yanit-yok.png` });
    await p.evaluate(() => { toggleLayer('hazard'); }); await bekle(500); const kapali = await not(p);
    await serbestBirak(false); await bekle(2500); const son = await not(p);
    dogrula('Y6_katman_kapatilinca', t16.durum === 'noresponse' && kapali.durum === 'yok' && son.durum === 'yok', { t16, kapali, son }); tumErr.push(...errs); await ctx.close(); }
  // R — önceki davranış + K1
  { const { p, ctx, errs } = await sayfa(1366, 860);
    await p.evaluate(() => { toggleLayer('risk'); toggleLayer('euhaz'); }); await ac(p, 'fail'); await bekle(2500); const r1 = await not(p);
    await p.evaluate(() => { toggleLayer('hazard'); }); await ac(p, 'half'); await bekle(2500); const r2 = await not(p);
    await p.evaluate(() => { toggleLayer('hazard'); }); await ac(p, 'fail'); await p.evaluate(() => { map.setView([38.5, 31], 7, { animate: false }); }); await bekle(2500);
    S.mod = 'ok'; await p.evaluate(() => { map.panBy([300, 0], { animate: false }); }); await bekle(2500); const r3 = await not(p);
    dogrula('R_onceki_davranis', r1.durum === 'unreachable' && r2.durum === 'partial' && r3.durum === 'partial', { r1, r2, r3 });
    const k = await p.evaluate(() => { const f = l => ({ url: l._url, layers: l.wmsParams && l.wmsParams.layers, version: l.wmsParams && l.wmsParams.version, opacity: l.options.opacity,
      yuklu: l._container ? l._container.querySelectorAll('img.leaflet-tile-loaded').length : 0 }); return { hazard: f(hazardLayer), risk: f(riskLayer), euhaz: f(euHazLayer) }; });
    dogrula('K1_katmanlar', k.hazard.url === 'https://tucbs-public-api.csb.gov.tr/trk_afad_tdth_wms' && k.hazard.layers === '58' && k.hazard.version === '1.3.0' && k.hazard.opacity === 0.8 &&
      k.risk.url === 'https://maps.eu-risk.eucentre.it/mapproxy/European_Risk_Index_Gridded/wmts/seismic-risk/webmercator/{z}/{x}/{y}.png' &&
      k.euhaz.url === 'https://efehrmaps.ethz.ch/cgi-bin/mapserv?map=/var/www/mapfile/eshm20data.map' && k.euhaz.layers === 'seismic-hazard' && k.risk.yuklu > 0 && k.euhaz.yuklu > 0, k);
    tumErr.push(...errs); await ctx.close(); }
  dogrula('E_sayfa_hatasi_yok', tumErr.length === 0, tumErr);
  await b.close();
  console.log(JSON.stringify({ sonuc, hatalar }, null, 1));
  process.exit(hatalar.length ? 1 : 0);
})();
