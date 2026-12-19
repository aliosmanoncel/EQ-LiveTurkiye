// Tarayıcı kabul testi — dinamik katalog veri kalitesi (QC-1…QC-4, 2026-12-14, Rapor 4 Bölüm 6).
// Ağ gerekmez: EMSC ve USGS FDSN yanıtları taklit edilir.
// Denetimler (her biri başarısızsa çıkış kodu 1):
//  K1  Eksik/kesilmiş katalogda Mc hesaplanmaz:
//      K1a EMSC tek sorgu limite takılır (500/500) → bölge bilgi kutusunda "Mc/b: hesaplanmadı", Auto-Mc yok.
//      K1b Aynı katalog limitin altında (499 olay) → Auto-Mc gösterilir (kontrol).
//      K1c USGS parçalı sorguda bölünemeyen 20.000'lik parça (anyCapped) → "hesaplanmadı".
//  K2  Katalog kesme sınırı (en küçük M = MAXC) → Mc yerine açıklayıcı uyarı:
//      K2a EMSC, M 2,0'da kesilmiş katalog → "Mc/b: belirlenemez … M 2.0'de kesilmiş", Auto-Mc yok.
//      K2b Doğal (kesilmemiş) katalog → Auto-Mc gösterilir, uyarı yok.
//      K2c Elle Mc (2,5) girilince b hesaplanır, kesme uyarısı eklenir.
//      K2d Tarihsel Katalog modunda kural uygulanmaz (davranış değişmez).
//      K2e (v2) Gerçek EMSC Türkiye 2016 dağılımı (2,0 altında %1,2 sızıntı) uçtan uca → "belirlenemez".
//      K2f (v2) Saf sınıflayıcı dkKesmeSinifla, gerçek katalog fikstürü (238 pencere: EMSC/USGS dinamik, statik
//          tarihsel ve Marmara) üzerinde Python referans kuralıyla BİREBİR aynı karar (parite).
//  K3  USGS 20.000 sınırına ulaşan parça yeniden bölünür: count servisi eskimiş (gerçeğin %60'ı) → plan 1 parça,
//      sorgu 20.000 döner → yeniden bölünür; tüm 25.000 olay benzersiz gelir, anyCapped=false, nResplit ≥ 1.
//  K4  USGS kaynak ajans ve olay türü korunur: parseGeoJSON net/sources/evtype alanlarını taşır; bilgi kutusu
//      "USGS kaynak ağ" ve "deprem dışı" sayısını gösterir; olaylar süzülmez (N aynı).
//  K5  (düzeltme 3 + C2) Son sayım: bir alt aralığın sayımı kalıcı olarak hatalı 0 dönerse eksik indirme sessizce
//      kabul edilmez — C2 sonrası tek kurtarma turu (yeniden sayım) açığı kapatamaz → AÇIK HATA: durum satırında
//      "hâlâ … olay eksik … eksik katalogla analiz yapılmadı" (uçtan uca, fetchRegionEventsLive üzerinden).
//      (C2 öncesi davranış: eksik bayrağı + "EKSİK İNDİRME" + "Mc/b: hesaplanmadı".)
//  E   Sayfa hatası yok.
// Ortam: LB (leaflet paketleri), PORT (yerel sunucu), BEKLENEN=yeni|eski (eski: main davranışını belgelemek için,
//        çıkış kodu her zaman 0, sonuçlar yazdırılır).
// Kullanım: LB=/tmp/lb PORT=8781 node scripts/tarayici/dinamik_katalog_qc_regresyon.js
const { chromium } = require('playwright');
const LB = process.env.LB, PORT = process.env.PORT || '8781', ESKI = process.env.BEKLENEN === 'eski';
const sonuc = {}, hatalar = [];
const dogrula = (ad, kosul, ayrinti) => { sonuc[ad] = kosul ? 'GEÇTİ' : 'KALDI'; if (!kosul) hatalar.push(ad + ': ' + JSON.stringify(ayrinti).slice(0, 400)); };

// Sentetik büyüklükler (tekrarlanabilir LCG)
function rng(seed) { let s = seed >>> 0; return () => ((s = (1664525 * s + 1013904223) >>> 0) / 4294967296); }
function grMags(n, mmin, b, seed, detect) {   // detect: { mu, sd } → altında olasılıksal algılama (doğal katalog)
  const r = rng(seed), out = [];
  while (out.length < n) {
    // kesik katalog: alt sınıf tam genişlikte (gerçek kataloglar 0,1 adımla raporlar) → mmin − 0,05'ten başla
    const m = (detect ? detect.mu - 1.2 : mmin - 0.05) - Math.log10(1 - r()) / b;
    if (detect) { const z = (m - detect.mu) / detect.sd, p = 0.5 * (1 + Math.tanh(0.8 * z * 1.2)); if (r() > p) continue; }
    out.push(Math.round(m * 10) / 10);
  }
  return out;
}
const T0 = Date.parse('2020-01-01T00:00:00Z'), T1 = Date.parse('2021-01-01T00:00:00Z');
const emscText = mags => '#EventID|Time|Latitude|Longitude|Depth/km|Author|Catalog|Contributor|ContributorID|MagType|Magnitude|MagAuthor|EventLocationName\n' +
  mags.map((m, i) => [`2020_${String(i).padStart(7, '0')}`, new Date(T1 - (i + 1) * 3600e3 * 8).toISOString().replace('Z', ''), (40.5 + (i % 10) * 0.03).toFixed(3), (29 + (i % 7) * 0.04).toFixed(3), 10, 'EMSC', 'EMSC-RTS', 'EMSC', i, 'ML', m.toFixed(1), 'EMSC', 'TEST'].join('|')).join('\n');

// USGS sahte veri tabanı: 25.000 olay, eşit aralıklı; count servisi "eskimiş" (gerçeğin %60'ı).
const NUS = 25000, usTimes = Array.from({ length: NUS }, (_, i) => T0 + Math.floor((i + 0.5) * (T1 - T0) / NUS));
const usMags = grMags(NUS, 2.5, 1.0, 7);
const usNet = i => (i % 10 === 0 ? 'ak' : 'us'), usType = i => (i % 97 === 0 ? 'quarry blast' : 'earthquake');
let sayimOran = 0.6, sifirAralik = null;   // K5 için: doğru sayım + bir alt aralıkta hatalı 0
function usgsYanit(url, sayac) {
  const u = new URL(url), q = u.searchParams;
  const t0 = Date.parse(q.get('starttime') + (/Z$/.test(q.get('starttime')) ? '' : 'Z')), t1 = Date.parse(q.get('endtime') + (/Z$/.test(q.get('endtime')) ? '' : 'Z'));
  const idx = []; for (let i = 0; i < NUS; i++) if (usTimes[i] >= t0 && usTimes[i] <= t1) idx.push(i);
  if (/\/count/.test(u.pathname)) { sayac.count++; if (sifirAralik && t0 >= sifirAralik[0] && t1 <= sifirAralik[1]) return { count: 0 }; return { count: Math.round(idx.length * sayimOran) }; }
  sayac.query++;
  const lim = +(q.get('limit') || 20000), sec = idx.slice(0, lim);
  return { type: 'FeatureCollection', features: sec.map(i => ({ type: 'Feature', id: `us${i}`,
    properties: { mag: usMags[i], magType: 'mb', place: 'TEST', time: usTimes[i], net: usNet(i), sources: `,${usNet(i)},`, type: usType(i) },
    geometry: { type: 'Point', coordinates: [29 + (i % 50) * 0.01, 40.5 + (i % 30) * 0.01, 10] } })) };
}

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 860 }, serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  p.on('dialog', d => d.accept());
  const sayac = { count: 0, query: 0 }; let emscGovde = '';
  if (ctx.routeWebSocket) await ctx.routeWebSocket(/./, ws => ws.close());
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js', contentType: 'application/javascript' }));
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css', contentType: 'text/css' }));
  await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js', contentType: 'application/javascript' }));
  await ctx.route(u => /seismicportal\.eu\/fdsnws/.test(u.href), r => r.fulfill({ status: 200, contentType: 'text/plain', body: emscGovde }));
  await ctx.route(u => /earthquake\.usgs\.gov\/fdsnws/.test(u.href), r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(usgsYanit(r.request().url(), sayac)) }));
  await ctx.route(u => /raw\.githubusercontent\.com/.test(u.href), r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ generated: new Date().toISOString(), events: [] }) }));
  await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet|seismicportal\.eu\/fdsnws|earthquake\.usgs\.gov\/fdsnws|raw\.githubusercontent\.com/.test(u.href), r => r.abort());
  await p.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof fetchRegionEventsLive === 'function' && typeof map !== 'undefined' && map._loaded, null, { timeout: 60000 });

  // Ortak: bölge dikdörtgeni, tarih aralığı, kaynak
  const hazirla = (kaynak, opts = {}) => p.evaluate(([kaynak, o]) => {
    historicalMode = !!o.tarihsel; regionSource = kaynak;
    if (regionRect) map.removeLayer(regionRect);
    regionRect = L.rectangle([[40.4, 28.8], [41.0, 29.6]]).addTo(map); regionIsPolygon = false; regionIsCircle = false;
    document.getElementById('regionDateFrom').value = '2020-01-01'; document.getElementById('regionDateTo').value = '2020-12-31';
    document.getElementById('regionLimit').value = String(o.limit || 500);
    document.getElementById('regionOrder').value = 'time';
    document.getElementById('regionMagMin').value = o.magMin || ''; document.getElementById('regionMcOverride').value = o.mcOverride || '';
    document.getElementById('regionChunked').checked = !!o.parcali;
  }, [kaynak, opts]);
  const infoMetni = () => p.evaluate(() => document.getElementById('regionInfo').textContent);
  const calistir = (kaynak) => p.evaluate(k => fetchRegionEventsLive(regionRect.getBounds(), k).then(() => ({ N: regionEvents.length, capped: regionCapped, info: document.getElementById('regionInfo').textContent })), kaynak);

  // K1a/K1b — EMSC tek sorgu limiti
  const dogal = grMags(500, 1.5, 1.0, 11, { mu: 2.2, sd: 0.25 });
  emscGovde = emscText(dogal); await hazirla('emsc', { limit: 500 });
  const k1a = await calistir('emsc');
  dogrula('K1a_limitte_Mc_yok', k1a.capped && /Mc\/b: hesaplanmadı/.test(k1a.info) && !/Auto-Mc/.test(k1a.info), k1a);
  emscGovde = emscText(dogal.slice(0, 499)); await hazirla('emsc', { limit: 500 });
  const k1b = await calistir('emsc');
  dogrula('K1b_limit_alti_Mc_var', !k1b.capped && /Auto-Mc/.test(k1b.info), k1b);

  // K2 — kesme sınırı
  const kesik = grMags(400, 2.0, 1.0, 21);   // en küçük 2,0 = tepe
  emscGovde = emscText(kesik); await hazirla('emsc', { limit: 2000 });
  const k2a = await calistir('emsc');
  dogrula('K2a_kesmede_uyari', /Mc\/b: belirlenemez/.test(k2a.info) && /M 2\.0'de kesilmiş/.test(k2a.info) && !/Auto-Mc/.test(k2a.info), k2a);
  emscGovde = emscText(grMags(400, 1.5, 1.0, 31, { mu: 2.2, sd: 0.25 })); await hazirla('emsc', { limit: 2000 });
  const k2b = await calistir('emsc');
  dogrula('K2b_dogal_katalog_Mc_var', /Auto-Mc/.test(k2b.info) && !/kesilmiş görünüyor/.test(k2b.info), k2b);
  emscGovde = emscText(kesik); await hazirla('emsc', { limit: 2000, mcOverride: '2.5' });
  const k2c = await calistir('emsc');
  dogrula('K2c_elle_Mc_b_var_uyari_ekli', /Selected-Mc = 2\.5/.test(k2c.info) && /b = \d/.test(k2c.info) && /kesilmiş görünüyor/.test(k2c.info), k2c);
  const k2d = await p.evaluate(([mags]) => { historicalMode = true; document.getElementById('regionMcOverride').value = ''; const ev = mags.map((m, i) => ({ mag: m, time: new Date(1.6e12 + i * 1e6) }));
    const s = computeRegionStatsLine(ev, 'time', false, null); historicalMode = false; return s; }, [kesik]);
  dogrula('K2d_tarihselde_kural_yok', /Auto-Mc/.test(k2d) && !/belirlenemez/.test(k2d), k2d.slice(0, 200));

  // K2e — gerçek 2016 dağılımı (fikstürden), uçtan uca
  const FX = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'fixtures', 'qc2_gercek_katalog_histogramlari.json'), 'utf8'));
  const h16 = FX.find(f => f.id === 'EMSC dinamik|Türkiye|2016').h, m16 = [];
  Object.entries(h16).forEach(([b, n]) => { for (let i = 0; i < n; i++) m16.push(+b / 10); });
  emscGovde = emscText(m16); await hazirla('emsc', { limit: 20000 });
  const k2e = await calistir('emsc');
  dogrula('K2e_gercek_2016_sizintili_kesme', /Mc\/b: belirlenemez/.test(k2e.info) && /M 2\.0'de kesilmiş/.test(k2e.info) && !/Auto-Mc/.test(k2e.info), { N: k2e.N, info: k2e.info.slice(-300) });
  // K2f — parite (saf fonksiyon)
  const k2f = await p.evaluate(fx => { if (typeof dkKesmeSinifla !== 'function') return { yok: true };
    const fark = []; let n = 0;
    for (const f of fx) { const k = []; for (const [b, c] of Object.entries(f.h)) for (let i = 0; i < c; i++) k.push(+b);
      const r = dkKesmeSinifla(k); const js = k.length < 50 ? null : !!r; n++; if (js !== f.beklenen) fark.push([f.id, js, f.beklenen]); }
    return { n, fark: fark.slice(0, 5), nFark: fark.length }; }, FX);
  dogrula('K2f_python_parite_238', !k2f.yok && k2f.n === FX.length && k2f.nFark === 0, k2f);

  // K3 — USGS yeniden bölme
  const k3 = await p.evaluate(() => fetchUsgsChunked(regionRect.getBounds(), new Date('2020-01-01T00:00:00Z'), new Date('2020-12-31T23:59:59Z'), { magMin: 0 })
    .then(r => ({ N: r.events.length, anyCapped: r.info.anyCapped, nResplit: r.info.nResplit ?? null, nChunks: r.info.nChunks, uniq: new Set(r.events.map(e => e.eid)).size })));
  dogrula('K3_20000_parca_yeniden_bolunur', k3.N === NUS && k3.uniq === NUS && !k3.anyCapped && k3.nResplit >= 1, { ...k3, sayac });

  // K1c — bölünemeyen parça (anyCapped) → Mc yok: regionCapped=true ile bilgi kutusu
  const k1c = await p.evaluate(() => { regionSource = 'usgs'; regionCapped = true; regionOrderUsed = 'chunked'; renderRegionInfo(); const t = document.getElementById('regionInfo').textContent; regionCapped = false; return t; });
  dogrula('K1c_parca_sinirinda_Mc_yok', /Mc\/b: hesaplanmadı/.test(k1c) && !/Auto-Mc/.test(k1c), k1c.slice(-300));

  // K4 — USGS ajans/olay türü
  await hazirla('usgs', { limit: 20000 });
  const k4 = await p.evaluate(() => {
    const js = { features: [{ id: 'a1', properties: { mag: 3.1, magType: 'ml', place: 'x', time: 1.6e12, net: 'ak', sources: ',ak,us,', type: 'quarry blast' }, geometry: { coordinates: [29, 40.6, 5] } }] };
    const e = parseGeoJSON(js)[0]; return { net: e.net, sources: e.sources, evtype: e.evtype }; });
  const k4b = await p.evaluate(() => { const t0 = new Date('2020-12-01T00:00:00Z'); document.getElementById('regionDateFrom').value = '2020-12-01';
    return fetchRegionEventsLive(regionRect.getBounds(), 'usgs').then(() => ({ N: regionEvents.length, nDisi: regionEvents.filter(e => e.evtype && e.evtype !== 'earthquake').length,
      info: document.getElementById('regionInfo').textContent })); });
  dogrula('K4a_parse_alanlari', k4.net === 'ak' && k4.sources === ',ak,us,' && k4.evtype === 'quarry blast', k4);
  dogrula('K4b_bilgi_kutusu_ve_suzme_yok', /USGS kaynak ağ: us %\d+ · ak %\d+/.test(k4b.info) && new RegExp(`${k4b.nDisi} deprem dışı`).test(k4b.info) && k4b.nDisi > 0, { N: k4b.N, nDisi: k4b.nDisi, info: k4b.info.slice(-400) });

  // K5 — son sayım ve eksik indirme (uçtan uca)
  sayimOran = 1; sifirAralik = [Date.parse('2020-06-30T00:00:00Z'), Date.parse('2021-01-01T00:00:00Z')];   // ikinci yarının parçası (plan ~2 Temmuz'da böler)
  await hazirla('usgs', { limit: 20000, parcali: true });
  const k5 = await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'usgs').then(() => ({ capped: regionCapped,
    info: document.getElementById('regionInfo').textContent, log: (document.getElementById('regionChunkLog') || {}).textContent || '',
    durum: document.getElementById('statusTxt').textContent, durumHata: !!document.querySelector('#statusTxt .err'),
    eksik: regionChunkInfo && regionChunkInfo.eksik })).catch(e => ({ hata: String(e) })));
  sayimOran = 0.6; sifirAralik = null;
  const k5Eski = k5.capped === true && !!k5.eksik && /EKSİK İNDİRME/.test(k5.log) && /Mc\/b: hesaplanmadı/.test(k5.info) && !/Auto-Mc/.test(k5.info);
  const k5Yeni = k5.durumHata && /hâlâ [\d.]+ olay eksik/.test(k5.durum || '') && /eksik katalogla analiz yapılmadı/.test(k5.durum || '');
  dogrula('K5_eksik_indirme_sessiz_kabul_yok', ESKI ? k5Eski : k5Yeni, { eksik: k5.eksik, hata: k5.hata, durum: (k5.durum || '').slice(0, 260), info: (k5.info || '').slice(-200), log: (k5.log || '').slice(0, 300) });

  dogrula('E_sayfa_hatasi_yok', errs.length === 0, errs);
  await b.close();
  console.log(JSON.stringify(sonuc, null, 1));
  if (hatalar.length) console.log('KALANLAR:\n' + hatalar.join('\n'));
  process.exit(ESKI ? 0 : hatalar.length ? 1 : 0);
})();
