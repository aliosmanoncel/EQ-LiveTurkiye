// Tarayıcı regresyon testi — AFAD kaynak doğruluğu (F0, 2026-12-07).
// Koşul: AFAD seçiliyken EMSC verisi AFAD olarak GÖSTERİLMEZ; AFAD verisi yoksa kaynak durumu açıkça yazılır.
// Kaynaklar farklı olay sayılarıyla taklit edilir: GitHub EMSC 7 · GitHub AFAD 5 · EMSC FDSN 9 · USGS 11. Canlı EMSC akışı yerine
// liveEvents dizisine 3 olay elle eklenir.
// Denetimler (her biri başarısızsa çıkış kodu 1):
//  A1 AFAD + 1 Hafta: 5 olay, durum "GitHub/AFAD"; canlı EMSC olayları karışmaz (EMSC'de 7+3=10 görünür).
//  A2 AFAD + 90 Gün ve AFAD + 1 Yıl: 0 olay; "AFAD kataloğu … penceresi için sunulmuyor" + "AFAD yerine EMSC verisi gösterilmez";
//     EMSC/USGS'ye istek gitmez; eq_annual.json (EMSC) okunmaz.
//  A3 AFAD dosyası alınamıyor (404): 0 olay; "AFAD kataloğu şu anda alınamadı"; EMSC/USGS yedeğine istek gitmez.
//  A4 AFAD dosyasında pencere içinde kayıt yok: 0 olay; "AFAD kataloğunda bu pencerede … kayıt yok".
//  A5 AFAD kapsamı eksik (complete=false): olaylar gösterilir; durumda "⚠️ AFAD verisi eksik: 2/30".
//  A5b Veri istenen başlangıçtan sonra başlıyor (coverage_start): durumda "⚠️ AFAD verisi yalnız … tarihinden itibaren var".
//  A6 EMSC etkilenmez: Kaynak EMSC'ye dönünce 7+3 olay, "GitHub/EMSC"; GitHub yoksa EMSC FDSN yedeği çalışır (9+3).
//  E  Sayfa hatası yok.
// Ağ gerekmez. Ortam: LB, SP, PORT (bkz. turkiye_entegrasyon_regresyon.js).
// Kullanım: LB=/tmp/lb SP=/tmp/sp PORT=8773 node scripts/tarayici/afad_kaynak_regresyon.js
const { chromium } = require('playwright');
const LB = process.env.LB, SP = process.env.SP || '.', PORT = process.env.PORT || '8773';
const sonuc = {}, hatalar = [], bekle = ms => new Promise(r => setTimeout(r, ms));
const dogrula = (ad, kosul, ayrinti) => { sonuc[ad] = kosul ? 'GEÇTİ' : 'KALDI'; if (!kosul) hatalar.push(ad + ': ' + JSON.stringify(ayrinti)); };
const olaylar = (n, et, gunOnce = 0) => Array.from({ length: n }, (_, i) => ({ lat: 37 + i * 0.3, lon: 28 + i * 1.1, dep: 10, mag: 3.5 + (i % 4) * 0.4,
  time: new Date(Date.now() - (gunOnce * 24 + i + 1) * 3600e3).toISOString(), place: `${et}-${i + 1}` }));
const emscText = () => '#EventID|Time|Latitude|Longitude|Depth/km|Author|Catalog|Contributor|ContributorID|MagType|Magnitude|MagAuthor|EventLocationName\n' +
  olaylar(9, 'EMSC').map((e, i) => [`T${i}`, e.time.replace('Z', ''), e.lat, e.lon, e.dep, 'EMSC', 'EMSC-RTS', 'EMSC', `T${i}`, 'ml', e.mag, 'EMSC', e.place].join('|')).join('\n');
(async () => {
  const b = await chromium.launch(); const tumErr = []; let isiDuzeltmesi = null;
  const sayfa = async (afad = 'normal', github = 'ok') => {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 860 }, serviceWorkers: 'block' });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    const sayac = { fdsn: 0, annual: 0 };
    if (ctx.routeWebSocket) await ctx.routeWebSocket(/./, ws => ws.close());
    await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js', contentType: 'application/javascript' }));
    await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css', contentType: 'text/css' }));
    await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js', contentType: 'application/javascript' }));
    await ctx.route(u => /raw\.githubusercontent\.com\/aliosmanoncel\/EQ-LiveTurkiye\/main\/data\/eq_\w+\.json/.test(u.href), r => {
      const u = r.request().url();
      if (/eq_annual\.json/.test(u)) sayac.annual++;
      if (/_afad\.json/.test(u)) {
        if (afad === '404') return r.fulfill({ status: 404, body: 'yok' });
        const ev = afad === 'bos' ? olaylar(5, 'AFAD', 60) : olaylar(5, 'AFAD');   // 'bos': kayıtlar pencerenin dışında
        const ek = afad === 'eksik' ? { chunks: 30, chunks_failed: [['a', 'b']], chunks_at_limit: [['c', 'd']], complete: false }
          : afad === 'gec' ? { chunks: 30, chunks_failed: [], chunks_at_limit: [], complete: true, requested_start: '2026-11-07T16:00:00Z', coverage_start: '2026-11-27T16:14:27Z' }
          : { chunks: 7, chunks_failed: [], chunks_at_limit: [], complete: true };
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ generated: new Date().toISOString(), events: ev, ...ek }) });
      }
      if (github === '404') return r.fulfill({ status: 404, body: 'yok' });
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ generated: new Date().toISOString(), events: olaylar(7, 'EMSC') }) }); });
    await ctx.route(u => /seismicportal\.eu\/fdsnws|earthquake\.usgs\.gov\/fdsnws/.test(u.href), r => { sayac.fdsn++; return r.fulfill({ status: 200, contentType: 'text/plain', body: emscText() }); });
    await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet|raw\.githubusercontent\.com\/aliosmanoncel|seismicportal\.eu\/fdsnws|earthquake\.usgs\.gov\/fdsnws/.test(u.href), r => r.abort());
    await p.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof loadData === 'function' && typeof events !== 'undefined' && events.length > 0, null, { timeout: 60000 });
    if (isiDuzeltmesi === null) isiDuzeltmesi = await p.evaluate(() => !!(L.HeatLayer && L.HeatLayer.prototype._eqSafeRedraw));
    await p.evaluate(() => { for (let i = 0; i < 3; i++) liveEvents.push({ lat: 39 + i * .1, lon: 30, dep: 5, mag: 3.2, place: 'CANLI-EMSC', time: new Date() }); });
    return { p, ctx, errs, sayac }; };
  const sec = async (p, h, kaynak) => { await p.evaluate(([h, k]) => { document.querySelector(`.tbtn[data-h="${h}"]`).click(); const s = document.getElementById('srcSel'); s.value = k; s.dispatchEvent(new Event('change')); }, [h, kaynak]); await bekle(2500); };
  const d = p => p.evaluate(() => ({ n: events.length, gorunen: liveEv().length + events.length, status: document.getElementById('statusTxt').textContent,
    canliIsaret: map.hasLayer(liveMarkers) }));
  // A1 + A6 (normal)
  { const { p, ctx, errs, sayac } = await sayfa();
    await sec(p, 168, 'afad'); const a1 = await d(p);
    dogrula('A1_afad_1hafta', a1.n === 5 && a1.gorunen === 5 && /^5 deprem · GitHub\/AFAD/.test(a1.status) && !a1.canliIsaret, a1);
    await p.screenshot({ path: `${SP}/F0-afad-1hafta.png` });
    // A2
    for (const [h, ad] of [[2160, '90g'], [8760, '1yil']]) {
      const f0 = sayac.fdsn, an0 = sayac.annual; await sec(p, h, 'afad'); const a2 = await d(p);
      dogrula(`A2_afad_${ad}`, a2.n === 0 && a2.gorunen === 0 && /AFAD kataloğu .* penceresi için sunulmuyor/.test(a2.status) && /AFAD yerine EMSC verisi gösterilmez/.test(a2.status) &&
        sayac.fdsn === f0 && sayac.annual === an0, { a2, fdsn: sayac.fdsn - f0, annual: sayac.annual - an0 });
      if (ad === '90g') await p.screenshot({ path: `${SP}/F0-afad-90gun-sunulmuyor.png` });
    }
    await sec(p, 168, 'emsc'); const a6 = await d(p);
    dogrula('A6_emsc_etkilenmez', a6.n === 7 && a6.gorunen === 10 && /GitHub\/EMSC/.test(a6.status) && a6.canliIsaret, a6);
    tumErr.push(...errs); await ctx.close(); }
  // A3
  { const { p, ctx, errs, sayac } = await sayfa('404'); const f0 = sayac.fdsn; await sec(p, 168, 'afad'); const a3 = await d(p);
    dogrula('A3_afad_alinamadi', a3.n === 0 && /AFAD kataloğu şu anda alınamadı/.test(a3.status) && sayac.fdsn === f0, { a3, fdsn: sayac.fdsn - f0 });
    tumErr.push(...errs); await ctx.close(); }
  // A4
  { const { p, ctx, errs } = await sayfa('bos'); await sec(p, 168, 'afad'); const a4 = await d(p);
    dogrula('A4_afad_kayit_yok', a4.n === 0 && /AFAD kataloğunda bu pencerede .* kayıt yok/.test(a4.status), a4); tumErr.push(...errs); await ctx.close(); }
  // A5
  { const { p, ctx, errs } = await sayfa('eksik'); await sec(p, 168, 'afad'); const a5 = await d(p);
    dogrula('A5_afad_eksik_kapsam', a5.n === 5 && /⚠️ AFAD verisi eksik: 2\/30/.test(a5.status), a5);
    await p.screenshot({ path: `${SP}/F0-afad-eksik-kapsam.png` }); tumErr.push(...errs); await ctx.close(); }
  // A5b — veri istenen başlangıçtan sonra başlıyor (baştaki günler boş)
  { const { p, ctx, errs } = await sayfa('gec'); await sec(p, 168, 'afad'); const a5b = await d(p);
    dogrula('A5b_afad_gec_baslangic', a5b.n === 5 && /⚠️ AFAD verisi yalnız 2026-11-27 tarihinden itibaren var \(istenen: 2026-11-07\)/.test(a5b.status), a5b);
    await p.screenshot({ path: `${SP}/F0-afad-gec-baslangic.png` }); tumErr.push(...errs); await ctx.close(); }
  // A6b — EMSC yedeği (GitHub yok) hâlâ çalışır
  { const { p, ctx, errs } = await sayfa('normal', '404'); await bekle(1000); const a6b = await d(p);
    dogrula('A6b_emsc_fdsn_yedegi', a6b.n === 9 && /EMSC \(doğrudan\)/.test(a6b.status), a6b); tumErr.push(...errs); await ctx.close(); }
  // leaflet.heat getSize hatası PR #79 ile düzeltildi. Düzeltme sayfada yoksa (PR #79 öncesi main) yalnız bu hata ayrı sayılır;
  // düzeltme varsa denetim istisnasızdır.
  const isi = /reading 'getSize'/, diger = isiDuzeltmesi ? tumErr : tumErr.filter(e => !isi.test(e));
  if (!isiDuzeltmesi) sonuc.BILINEN_leaflet_heat_getSize_PR79_oncesi = tumErr.length - diger.length;
  dogrula('E_sayfa_hatasi_yok', diger.length === 0, diger);
  await b.close();
  console.log(JSON.stringify({ sonuc, hatalar }, null, 1));
  process.exit(hatalar.length ? 1 : 0);
})();
