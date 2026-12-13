// Tarayıcı regresyon testi: Sismoloji Laboratuvarı (G–R vatandaş/uzman prototipi, lab/gr-lab/grlab.js), 2026-12-13.
// İki sunucu: REF = ana dal (main) kopyası, YENI = prototip dalı. Denetimler (her biri başarısızsa çıkış kodu 1):
//  Y1  ?grlab yokken prototip dalında grlab.js İSTENMEZ, #grlab / #grlabBtn öğesi yok ve sayfanın istek kümesi (sorgu dizgisi
//      atılmış adresler) ana dalla AYNI.
//  H1  Hesap eşitliği: aynı veride Mc (computeMcScale, computeMc, P30.mcMaxc), yerel b (computeBvalue, computeBvalueBender,
//      bCiFields, bConfidence95), GR Poisson (grPoissonP, poissonGarwood, P30.poissonGA), GK74 (gk74Decluster: tutulan/çıkarılan),
//      P30 (eqP30.hesapla, 4 nokta) çıktıları ana dal, prototip dalı (parametresiz) ve prototip dalı ?grlab=1 (laboratuvar açılıp
//      vatandaş + uzman hesapları çalıştıktan SONRA) üç durumda birebir aynı (JSON karşılaştırması).
//  V1  Vatandaş ekranı 360×640, 390×844 ve 1366×860: grafik, iki kaydırıcı, gösterge görünür; yatay taşma yok; kaydırıcılar en az 30 px.
//  V2  Kaydırıcı a ve b değişince simülasyon çizgisi (#grlabSim) değişir; gözlem noktaları (.grlabObs) değişmez.
//  V3  Gözlem / simülasyon ayrımı: gözlem dolu turuncu nokta, simülasyon gri KESİKLİ çizgi; MLE/dışkestirim çizgisi vatandaş ekranında yok.
//  V4  Dil: vatandaş ekranında "olasılık" ve "%" yok; "tahmin" yalnız uyarı kutusunda; karşılaştırma tablosunda Mmax üstü büyüklük yok.
//  I1  İkiz Faylar: 4 deney düğmesi; Deney 1'de iki çizgi aynı, Deney 2–4'te farklı; gerçek veri noktası yok; tablo ve gösterge
//      "Fay A / Fay B" der, San Andreas / Kuzey Anadolu adı tabloda ve göstergede geçmez; "simülasyondur" uyarısı görünür.
//  U1  Uzman: MLE çizgisi yalnız Mc…Mmax aralığında; dışkestirim varsayılan kapalı, açılınca ayrı (noktalı) çizgi + "gözlem değil" etiketi.
//  U2  Uzman: laboratuvarın b, Mc, Bender b ve %95 aralığı, aynı sayfada sitenin fonksiyonlarıyla doğrudan hesaplananla aynı.
//  U3  Yeterlilik: N = 49 → sonuç yok; N = 120 → düşük güven; N = 400 → yeterli (sentetik G–R, b = 1, sitenin analiz zinciri).
//  U5  Ortak eşik (Mref): gözlenen aralıkta sayım/T gösterilir; aralık dışında (ör. 8,5) değer verilmez.
//  U6  Bölge ve tarih seçimi: N bağımsız sayımla aynı; 1964 başlangıçta Mc ≥ katalog tamlık tabanı 4,5.
//  U7  Dönüşüm seçimi ve duyarlılık tablosu (tüm MAG_CONVERSIONS; seçili satır = ana sonuç; uyarı).
//  U8  Katalog bilgisi, tür tablosu, yöntem açıklaması, sınıf (ΔM) sayıları.
//  U9  Bölge Analizi 360 ve 390 px'te taşmasız.
//  U4  En küçük kareler ayrı kutuda ve yanlılık uyarısıyla.
//  E   Sayfa hatası (pageerror) yok; dış (CDN) isteği yok (Leaflet yerel kopyadan verilir, öteki dış istekler reddedilir ve sayılır).
// Ortam: LB = leaflet@1.9.4 ve leaflet.heat@0.2.0 klasörü (npm pack), SP = ekran görüntüsü klasörü, REF / YENI = sunucu kökleri.
// Kullanım: LB=/tmp/lb SP=/tmp/sp REF=http://localhost:8781 YENI=http://localhost:8782 node scripts/tarayici/grlab_prototip_regresyon.js
const { chromium } = require('playwright'); const fs = require('fs');
const LB = process.env.LB, SP = process.env.SP || '.', REF = process.env.REF || 'http://localhost:8781', YENI = process.env.YENI || 'http://localhost:8782';
const sonuc = {}, hatalar = [], ayrinti = {};
const dogrula = (ad, kosul, a) => { sonuc[ad] = kosul ? 'GEÇTİ' : 'KALDI'; ayrinti[ad] = a; if (!kosul) hatalar.push(ad + ': ' + JSON.stringify(a).slice(0, 600)); };

// Hesap paketi: sayfanın KENDİ fonksiyonlarıyla, sabit veride
const HESAP = async () => {
  const cat = await (await fetch('data/eq_historical.json')).json();
  const kutu = (ev, la, lo) => ev.filter(e => e.lat >= la[0] && e.lat <= la[1] && e.lon >= lo[0] && e.lon <= lo[1]);
  const hav = (a, b, c, d) => { const r = Math.PI / 180, h = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)); };
  const pencere = (y0, y1) => filterHistoricalWindow(cat, null, y0, y1).events;
  const kumeler = {
    tr_1998_2024: kutu(pencere(1998, 2024), [36, 42], [26, 45]),
    tr_1964_2024: kutu(pencere(1964, 2024), [36, 42], [26, 45]),
    tr_1900_2024: kutu(pencere(1900, 2024), [36, 42], [26, 45]),
    marmara_100km: pencere(1998, 2026).filter(e => hav(40.7, 29.0, e.lat, e.lon) <= 100),
    kmaras_100km: pencere(2000, 2026).filter(e => hav(37.2, 37.0, e.lat, e.lon) <= 100) };
  const out = {};
  for (const [ad, ev] of Object.entries(kumeler)) {
    const mags = ev.map(e => e.mw ?? e.mag).filter(m => m > 0), ms = computeMcScale(ev), mc = ms ? ms.mc : null, dm = ms ? ms.dm : 0.1;
    const sub = mags.filter(m => m >= mc - 1e-9), b = computeBvalue(mags, mc, dm);
    const gk = gk74Decluster(ev.filter(e => (e.mw ?? e.mag) >= 4), [], null);
    out[ad] = { n: ev.length, mcScale: ms, mc2: computeMc(ev), p30mc: eqP30.mcMaxc(mags), b, bBender: computeBvalueBender(mags, mc, dm),
      ci: bCiFields(b, sub.length, sub.map(m => m - mc), dm), ciNorm: bConfidence95(b, sub.length),
      gkKeep: gk.keep.size, gkRemoved: gk.removed, gkKeepIds: [...gk.keep].map(e => e.id).sort().slice(0, 50).join(','),
      grP: [grPoissonP(0.05, 30), grPoissonP(sub.length / 27 * 10 ** (-b * (7 - mc)), 50)], garwood: poissonGarwood(sub.length), ga: eqP30.poissonGA(sub.length) };
  }
  const p30ev = kumeler.tr_1998_2024.map(e => ({ t: e.time.getTime() / 1000, lat: e.lat, lon: e.lon, mag: e.mw ?? e.mag }));
  const bit = Date.UTC(2024, 11, 31) / 1000;
  out.p30 = [[40.7, 29.0], [37.2, 37.0], [38.4, 27.1], [39.9, 41.3]].map(([la, lo]) => { const r = eqP30.hesapla(p30ev, la, lo, bit, 3.0, null); return { ...r, merkez: undefined }; });
  return out;
};

(async () => {
  const b = await chromium.launch(); let disIstek = [];
  const sayfa = async (taban, yol, w = 1366, h = 860) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', isMobile: w < 600, hasTouch: w < 600, deviceScaleFactor: w < 600 ? 2 : 1 });
    const p = await ctx.newPage(); const errs = [], istek = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('request', r => istek.push(r.url()));
    await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js', contentType: 'application/javascript' }));
    await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css', contentType: 'text/css' }));
    await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js', contentType: 'application/javascript' }));
    await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet/.test(u.href), r => { disIstek.push(r.request().url()); return r.abort(); });
    await p.goto(taban + yol, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof computeMcScale === 'function' && typeof map !== 'undefined' && window.eqP30, null, { timeout: 60000 });
    await p.waitForTimeout(2500);
    return { p, ctx, errs, istek }; };
  const yerel = (ist, taban) => [...new Set(ist.filter(u => u.startsWith(taban)).map(u => u.slice(taban.length).split('?')[0]))].sort();
  const tumErr = [];

  // Y1 + H1 (ana dal ve parametresiz prototip)
  const A = await sayfa(REF, '/index.html'), Bn = await sayfa(YENI, '/index.html');
  const yA = yerel(A.istek, REF), yB = yerel(Bn.istek, YENI);
  const domB = await Bn.p.evaluate(() => ({ lab: !!document.getElementById('grlab'), btn: !!document.getElementById('grlabBtn'), g: typeof window.eqGrLab }));
  dogrula('Y1_parametresiz_yukleme_yok', !yB.some(u => /grlab/.test(u)) && JSON.stringify(yA) === JSON.stringify(yB) && !domB.lab && !domB.btn && domB.g === 'undefined',
    { ana: yA, prototip: yB, dom: domB });
  const hA = await A.p.evaluate(HESAP), hB = await Bn.p.evaluate(HESAP);
  tumErr.push(...A.errs, ...Bn.errs); await A.ctx.close(); await Bn.ctx.close();

  // Prototip ?grlab=1 — masaüstü; vatandaş + uzman hesaplarından SONRA hesap paketi
  const C = await sayfa(YENI, '/index.html?grlab=1');
  await C.p.waitForSelector('#grlabGrafik svg', { timeout: 60000 });
  await C.p.screenshot({ path: `${SP}/G1-masaustu-1366-vatandas.png` });
  const v2a = await C.p.evaluate(() => ({ sim: document.getElementById('grlabSim').outerHTML, obs: [...document.querySelectorAll('.grlabObs')].map(c => c.getAttribute('cy')).join(',') }));
  await C.p.evaluate(() => { const a = document.getElementById('grlabA'); a.value = '6.5'; a.dispatchEvent(new Event('input')); const b = document.getElementById('grlabB'); b.value = '0.8'; b.dispatchEvent(new Event('input')); });
  const v2b = await C.p.evaluate(() => ({ sim: document.getElementById('grlabSim').outerHTML, obs: [...document.querySelectorAll('.grlabObs')].map(c => c.getAttribute('cy')).join(','),
    av: document.getElementById('grlabAv').textContent, bv: document.getElementById('grlabBv').textContent }));
  dogrula('V2_kaydirici_etkilesimi', v2a.sim !== v2b.sim && v2a.obs === v2b.obs && v2a.obs.length > 0 && v2b.av === '6,5' && v2b.bv === '0,80', { once: v2a.sim, sonra: v2b.sim, av: v2b.av, bv: v2b.bv });
  await C.p.click('#grlabUydur'); await C.p.waitForTimeout(200);
  await C.p.screenshot({ path: `${SP}/G2-masaustu-1366-vatandas-uydurulmus.png` });
  const v3 = await C.p.evaluate(() => { const s = document.getElementById('grlabSim'), o = document.querySelector('.grlabObs');
    return { simKesik: !!s.getAttribute('stroke-dasharray'), simRenk: s.getAttribute('stroke'), obsDolu: o.getAttribute('fill'), mle: !!document.getElementById('grlabMle'), disk: !!document.getElementById('grlabDisk') }; });
  dogrula('V3_gozlem_simulasyon_ayrimi', v3.simKesik && v3.simRenk === '#cbd5e1' && v3.obsDolu === '#f59e0b' && !v3.mle && !v3.disk, v3);
  const v4 = await C.p.evaluate(() => { const g = document.getElementById('grlabGovde'), u = document.getElementById('grlabTahminDegil');
    const metin = g.innerText, disari = metin.replace(u.innerText, ''), R = eqGrLab.durum().REFR;
    const satir = [...document.querySelectorAll('#grlabKars tr td:first-child')].map(td => parseFloat(td.textContent.replace('M ', '').replace(',', '.')));
    return { olasilik: /olasılık/i.test(metin), yuzde: /%/.test(metin), tahminDisari: /tahmin/i.test(disari), mMax: R.mMax, satir, N: R.N, mc: R.mc, b: R.b, a: R.a }; });
  dogrula('V4_vatandas_dili_ve_diskestirim_yok', !v4.olasilik && !v4.yuzde && !v4.tahminDisari && v4.satir.every(M => M <= v4.mMax) && v4.satir.length > 0, v4);
  // İkiz Faylar
  await C.p.click('.sekme button[data-mod=ikiz]'); await C.p.waitForSelector('#grlabIkizGrafik svg');
  const ik = {};
  for (const d of [0, 1, 2, 3]) { await C.p.click(`#grlabDeneyler button[data-d="${d}"]`); await C.p.waitForTimeout(100);
    ik[d] = await C.p.evaluate(() => { const g = id => { const l = document.getElementById(id); return ['x1', 'y1', 'x2', 'y2'].map(k => l.getAttribute(k)).join(','); };
      return { A: g('grlabSimA'), B: g('grlabSimB'), obs: document.querySelectorAll('#grlabIkizGrafik .grlabObs, #grlabIkizGrafik .grlabObsEksik').length,
        tablo: document.getElementById('grlabIkizTablo').innerText, lej: document.querySelector('#grlabIkizGrafik .grlab-lej').innerText,
        uyari: document.getElementById('grlabIkizUyari').innerText, bas: document.querySelector('#grlabDeneyler button[aria-pressed=true]').dataset.d }; });
    if (d === 3) await C.p.screenshot({ path: `${SP}/G5-masaustu-1366-ikiz-faylar-deney4.png` }); }
  const adYok = x => !/San Andreas|Kuzey Anadolu/.test(x.tablo + x.lej);
  dogrula('I1_ikiz_faylar', ik[0].A === ik[0].B && [1, 2, 3].every(d => ik[d].A !== ik[d].B) && [0, 1, 2, 3].every(d => ik[d].obs === 0 && adYok(ik[d]) && /simülasyondur/.test(ik[d].uyari) && /Fay A/.test(ik[d].lej) && ik[d].bas === String(d)), ik);
  // Uzman
  await C.p.click('.sekme button[data-mod=uzman]'); await C.p.waitForSelector('#grlabSonuc', { timeout: 60000 });
  await C.p.screenshot({ path: `${SP}/G3-masaustu-1366-uzman.png`, fullPage: false });
  const u1a = await C.p.evaluate(() => { const R = eqGrLab.durum().uzR, l = document.getElementById('grlabMle');
    return { disk: !!document.getElementById('grlabDisk'), x1: +l.getAttribute('x1'), x2: +l.getAttribute('x2'), mc: R.mc, mMax: R.mMax, lej: document.querySelector('#grlab .grlab-lej').innerText }; });
  await C.p.click('#grlabDiskK'); await C.p.waitForTimeout(200);
  const u1b = await C.p.evaluate(() => ({ disk: !!document.getElementById('grlabDisk'), lej: document.querySelector('#grlab .grlab-lej').innerText,
    kesik: document.getElementById('grlabDisk') && document.getElementById('grlabDisk').getAttribute('stroke-dasharray') }));
  await C.p.screenshot({ path: `${SP}/G4-masaustu-1366-uzman-diskestirim-acik.png` });
  // Grafik ölçeği: x = L + (M − xMin)/(8 − xMin)·pw; MLE uçları Mc ve Mmax'a karşılık gelmeli
  const u1x = await C.p.evaluate(() => { const R = eqGrLab.durum().uzR, xMin = Math.max(1, Math.floor(R.mc - 1)), X = M => 44 + (M - xMin) / (8 - xMin) * 286; return [X(R.mc), X(R.mMax)]; });
  dogrula('U1_mle_gozlenen_aralikta_diskestirim_ayri', !u1a.disk && Math.abs(u1a.x1 - u1x[0]) < 0.01 && Math.abs(u1a.x2 - u1x[1]) < 0.01 && !/dışkestirim/i.test(u1a.lej)
    && u1b.disk && /gözlem değil/.test(u1b.lej) && !!u1b.kesik, { u1a, u1b, u1x });
  const u2 = await C.p.evaluate(async () => { const R = eqGrLab.durum().uzR, u = eqGrLab.durum().uz;
    const q = await eqGrLab.bolgeOlaylar({ lat: u.lat, lon: u.lon, r: u.r, t0: u.t0, t1: u.t1 }), ev = applyMagConversionForDisplay(q.ev, 'none').list;
    const mags = ev.map(e => e.mw ?? e.mag).filter(m => m > 0), ms = computeMcScale(ev), sub = mags.filter(m => m >= ms.mc - 1e-9), b = computeBvalue(mags, ms.mc, ms.dm);
    const ci = bCiFields(b, sub.length, sub.map(m => m - ms.mc), ms.dm);
    return { lab: { mc: R.mc, b: R.b, bB: R.bBender, lo: R.ci.lo, hi: R.ci.hi, N: R.N }, site: { mc: ms.mc, b, bB: computeBvalueBender(mags, ms.mc, ms.dm), lo: ci.lo, hi: ci.hi, N: sub.length },
      tablo: document.getElementById('grlabSonuc').innerText }; });
  dogrula('U2_uzman_sonuclari_site_fonksiyonlariyla_ayni', JSON.stringify(u2.lab) === JSON.stringify(u2.site), u2);
  const u4 = await C.p.evaluate(() => { const k = document.getElementById('grlabLsqKutu'); return { var: !!k, uyari: k && /yanlıdır/.test(k.innerText) && /kullanılmaz/.test(k.innerText), ayri: k && !document.getElementById('grlabSonuc').contains(k) }; });
  dogrula('U4_en_kucuk_kareler_ayri_ve_uyarili', u4.var && u4.uyari && u4.ayri, u4);
  // U5 — ortak eşik: Mref gözlenen tam aralıkta → gözlenen yıllık sayı = sayım/T; dışında → değer yok
  const u5 = await C.p.evaluate(async () => { const R = eqGrLab.durum().uzR, set = async v => { const i = document.getElementById('grlabMref'); i.value = v; i.dispatchEvent(new Event('change')); await new Promise(r => setTimeout(r, 50)); };
    await set('4'); const ic = document.getElementById('grlabMref'), t1 = ic ? document.getElementById('grlabMrefTablo').innerText : null;
    const n4 = R.noktalar.find(p => Math.abs(p.M - 4) < 1e-6).n;
    await set('8.5'); const dis = !!document.getElementById('grlabMrefDisi') && !document.getElementById('grlabMrefTablo');
    await set('4'); return { t1, beklenen: (n4 / R.T).toFixed(1).replace('.', ','), dis }; });
  dogrula('U5_ortak_esik_ve_aralik_disi', !!u5.t1 && u5.t1.includes(u5.beklenen) && u5.dis, u5);
  // U6 — bölge ve tarih seçimi: N sayfada bağımsız (büyük daire, tarih) sayımla aynı; uzun pencerede Mc katalog tamlık tabanının altına inmez
  const setForm = async (o) => { await C.p.evaluate(o => { for (const [k, v] of Object.entries(o)) { const e = document.getElementById(k); e.value = v; } }, o); await C.p.click('#grlabHesap'); await C.p.waitForFunction(() => { const R = eqGrLab.durum().uzR; return R && (R.durum === 'yok' || document.getElementById('grlabSonuc')); }, null, { timeout: 60000 }); };
  await setForm({ grlabLat: '38.00', grlabLon: '27.00', grlabR: '120', grlabT0: '2005-01-01', grlabT1: '2020-12-31', grlabConv: 'none' });
  const u6a = await C.p.evaluate(async () => { const R = eqGrLab.durum().uzR, cat = await (await fetch('data/eq_historical.json')).json();
    const h = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)); };
    const t0 = Date.parse('2005-01-01T00:00:00Z'), t1 = Date.parse('2020-12-31T23:59:59.999Z');
    const n = cat.events.filter(e => (e.mag || 0) > 0 && Date.parse(e.time.endsWith('Z') || /[+-]\d\d:?\d\d$/.test(e.time) ? e.time : e.time) >= t0 && Date.parse(e.time) <= t1 && h(38, 27, e.lat, e.lon) <= 120).length;
    return { lab: R.nTum, bagimsiz: n, T: R.T, mc: R.mc }; });
  await setForm({ grlabT0: '1964-01-01', grlabT1: '2024-12-31' });
  const u6b = await C.p.evaluate(() => { const R = eqGrLab.durum().uzR; return { mc: R.mc, maxc: R.mcMaxc, taban: R.mcTaban, uyg: !!R.mcTabanUyg, metin: document.getElementById('grlabSonuc').innerText.split('\n')[0] }; });
  dogrula('U6_bolge_tarih_secimi_ve_tamlik_tabani', Math.abs(u6a.lab - u6a.bagimsiz) <= 0 && Math.abs(u6a.T - 16) < 0.01 && u6b.taban === 4.5 && u6b.mc >= 4.5 && u6b.uyg && /tamlık tabanı 4,5/.test(u6b.metin), { u6a, u6b });
  await C.p.screenshot({ path: `${SP}/G6-masaustu-1366-bolge-1964.png` });
  // U7 — dönüşüm seçimi ve duyarlılık tablosu: tüm bağıntılar listelenir, seçili satır vurgulu, çatallanan yollar uyarısı var
  await setForm({ grlabLat: '40.70', grlabLon: '29.00', grlabR: '150', grlabT0: '1998-01-01', grlabT1: '2024-12-31', grlabConv: 'civgin2019' });
  await C.p.click('#grlabDuyBtn'); await C.p.waitForSelector('#grlabDuyTablo', { timeout: 120000 });
  const u7 = await C.p.evaluate(() => { const rows = [...document.querySelectorAll('#grlabDuyTablo tr')].slice(1), D = eqGrLab.durum();
    const sec = rows.filter(r => r.style.background).map(r => r.cells[0].innerText); const k = D.uzDuy.find(d => d.k === 'civgin2019');
    return { n: rows.length, nConv: Object.keys(MAG_CONVERSIONS).length, sec, uyari: /duyarlılık analizidir/.test(document.getElementById('grlabDuyKutu').innerText) && /güzel/.test(document.getElementById('grlabDuyKutu').innerText),
      ayni: k && Math.abs(k.R.b - D.uzR.b) < 1e-12 && k.R.N === D.uzR.N, katalog: document.getElementById('grlabKatalog').innerText.includes('Çıvgın') }; });
  dogrula('U7_donusum_ve_duyarlilik', u7.n === u7.nConv && u7.sec.length === 1 && /Çıvgın/.test(u7.sec[0]) && u7.uyari && u7.ayni && u7.katalog, u7);
  await C.p.screenshot({ path: `${SP}/G7-masaustu-1366-duyarlilik.png`, fullPage: false });
  // U8 — katalog bilgisi, tür tablosu ve yöntem açıklaması
  const u8 = await C.p.evaluate(() => ({ kat: !!document.getElementById('grlabKatalog'), tur: document.querySelectorAll('#grlabTurTablo tr').length, yontem: (document.getElementById('grlabYontem') || {}).textContent || '', inc: document.querySelectorAll('.grlabInc').length }));
  dogrula('U8_katalog_tur_yontem_sinif', u8.kat && u8.tur >= 2 && /Aki–Utsu/.test(u8.yontem) && /Tinti–Mulargia/.test(u8.yontem) && /tamlık tablosu/.test(u8.yontem) && u8.inc > 5, { ...u8, yontem: u8.yontem.slice(0, 80) });
  await setForm({ grlabConv: 'none' });
  // U3 — sentetik G–R (b = 1, ΔM = 0,1, Mc = 3,0): sitenin analiz zinciriyle yeterlilik kapısı
  const u3 = await C.p.evaluate(() => { let s = 12345; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    // Mc'yi sabitlemek için 200 olay M 3,0 sınıfında (maks. eğrilik → Mc = 3,0 + 0,2 = 3,2); hedef sayıda olay M ≥ 3,2'den G–R (b = 1) ile.
    // Böylece Mc üstü N tam olarak hedef sayıdır ve kapı sitenin kendi zinciriyle (computeMcScale → computeBvalue) sınanır.
    const kos = n => { const ev = []; for (let i = 0; i < 200; i++) ev.push({ mag: 3.0, mw: 3.0, time: new Date(Date.UTC(2020, 0, 1) + i * 6e4), lat: 39, lon: 35, mtype: 'ml' });
      for (let i = 0; i < n; i++) { const m = Math.round((3.15 - Math.log10(1 - rnd())) * 10) / 10; ev.push({ mag: m, mw: m, time: new Date(Date.UTC(2021, 0, 1) + i * 36e5), lat: 39, lon: 35, mtype: 'ml' }); }
      const R = eqGrLab.analiz(ev, 1); return { N: R.N, mc: R.mc, durum: R.durum }; };
    return { n49: kos(49), n50: kos(50), n120: kos(120), n199: kos(199), n200: kos(200), n400: kos(400) }; });
  dogrula('U3_yeterlilik_kapisi', [['n49', 49, 'yok'], ['n50', 50, 'dusuk'], ['n120', 120, 'dusuk'], ['n199', 199, 'dusuk'], ['n200', 200, 'yeterli'], ['n400', 400, 'yeterli']].every(([k, n, d]) => u3[k].N === n && u3[k].mc === 3.2 && u3[k].durum === d), u3);
  const hC = await C.p.evaluate(HESAP);
  tumErr.push(...C.errs); await C.ctx.close();
  const esit = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  dogrula('H1_hesap_esitligi_ana_vs_prototip', esit(hA, hB), { farkli: Object.keys(hA).filter(k => !esit(hA[k], hB[k])) });
  dogrula('H1_hesap_esitligi_ana_vs_prototip_grlab_acik', esit(hA, hC), { farkli: Object.keys(hA).filter(k => !esit(hA[k], hC[k])) });
  fs.writeFileSync(`${SP}/hesap_paketi_ana.json`, JSON.stringify(hA, null, 1));
  ayrinti.hesapOzet = Object.fromEntries(Object.entries(hA).filter(([k]) => k !== 'p30').map(([k, v]) => [k, { n: v.n, mc: v.mcScale && v.mcScale.mc, b: v.b, bBender: v.bBender, ci: [v.ci.lo, v.ci.hi, v.ci.ciM], gkKeep: v.gkKeep, gkRemoved: v.gkRemoved }]));
  ayrinti.p30 = hA.p30.map(r => ({ durum: r.durum, n: r.n, mc: r.mc, p30: r.p30, guven: r.guven }));

  // V1 — mobil ve masaüstü yerleşim (vatandaş)
  for (const [w, h] of [[360, 640], [390, 844], [1366, 860]]) {
    const D = await sayfa(YENI, '/index.html?grlab=1', w, h);
    await D.p.waitForSelector('#grlabGrafik svg', { timeout: 60000 }); await D.p.waitForTimeout(300);
    const g = await D.p.evaluate(() => { const r = id => { const e = typeof id === 'string' ? document.querySelector(id) : id, q = e.getBoundingClientRect(); return { w: Math.round(q.width), h: Math.round(q.height), l: Math.round(q.left), r: Math.round(q.right) }; };
      const kok = document.getElementById('grlab'); return { svg: r('#grlabGrafik svg'), a: r('#grlabA'), b: r('#grlabB'), lej: r('#grlab .grlab-lej'), tasma: kok.scrollWidth > kok.clientWidth + 1, iw: innerWidth,
        yazi: parseFloat(getComputedStyle(document.querySelector('#grlab .ana')).fontSize) }; });
    dogrula(`V1_${w}_yerlesim`, g.svg.w >= Math.min(300, w - 40) && g.svg.r <= w && g.a.h >= 30 && g.b.h >= 30 && g.a.r <= w && !g.tasma && g.yazi >= 14, g);
    await D.p.screenshot({ path: `${SP}/M-${w}-vatandas-ust.png` });
    if (w < 600) { await D.p.evaluate(() => document.getElementById('grlabA').scrollIntoView({ block: 'start' })); await D.p.waitForTimeout(150);
      await D.p.screenshot({ path: `${SP}/M-${w}-vatandas-kaydiricilar.png` });
      await D.p.evaluate(() => document.getElementById('grlabTahminDegil').scrollIntoView({ block: 'center' })); await D.p.waitForTimeout(150);
      await D.p.screenshot({ path: `${SP}/M-${w}-vatandas-tablolar.png` });
      // Dokunmayla kaydırma: a kaydırıcısının sağ ucuna dokun → değer artmalı
      const once = await D.p.evaluate(() => document.getElementById('grlabA').value);
      await D.p.evaluate(() => document.getElementById('grlabA').scrollIntoView({ block: 'center' }));
      const kq = await D.p.evaluate(() => { const q = document.getElementById('grlabA').getBoundingClientRect(); return { x: q.right - 6, y: q.top + q.height / 2 }; });
      await D.p.touchscreen.tap(kq.x, kq.y); await D.p.waitForTimeout(200);
      const sonra = await D.p.evaluate(() => ({ v: document.getElementById('grlabA').value, et: document.getElementById('grlabAv').textContent }));
      dogrula(`V1_${w}_dokunma`, +sonra.v > +once && parseFloat(sonra.et.replace(',', '.')) === +sonra.v, { once, sonra });
      await D.p.click('.sekme button[data-mod=ikiz]'); await D.p.click('#grlabDeneyler button[data-d="3"]'); await D.p.waitForTimeout(150);
      const ig = await D.p.evaluate(() => { const k = document.getElementById('grlab'); return { tasma: k.scrollWidth > k.clientWidth + 1, svg: Math.round(document.querySelector('#grlabIkizGrafik svg').getBoundingClientRect().width) }; });
      dogrula(`I1_${w}_ikiz_yerlesim`, !ig.tasma && ig.svg >= Math.min(300, w - 40), ig);
      await D.p.screenshot({ path: `${SP}/M-${w}-ikiz-faylar.png` });
      await D.p.evaluate(() => document.getElementById('grlabIkizTablo').scrollIntoView({ block: 'start' })); await D.p.waitForTimeout(150);
      await D.p.screenshot({ path: `${SP}/M-${w}-ikiz-faylar-tablo.png` });
      await D.p.click('.sekme button[data-mod=uzman]'); await D.p.waitForSelector('#grlabSonuc', { timeout: 60000 }); await D.p.waitForTimeout(200);
      const uo = await D.p.evaluate(() => { const k = document.getElementById('grlab'); return { tasma: k.scrollWidth > k.clientWidth + 1, sel: Math.round(document.getElementById('grlabConv').getBoundingClientRect().right), w: innerWidth, svg: Math.round(document.querySelector('#grlabSonuc') ? 1 : 0) }; });
      dogrula(`U9_${w}_bolge_analizi_mobil`, !uo.tasma && uo.sel <= uo.w && uo.svg === 1, uo);
      await D.p.screenshot({ path: `${SP}/M-${w}-uzman.png` });
      await D.p.evaluate(() => document.getElementById('grlabSonuc').scrollIntoView({ block: 'start' })); await D.p.waitForTimeout(150);
      await D.p.screenshot({ path: `${SP}/M-${w}-uzman-sonuc.png` }); }
    tumErr.push(...D.errs); await D.ctx.close();
  }
  dogrula('E_sayfa_hatasi_yok', tumErr.length === 0, tumErr.slice(0, 5));
  ayrinti.disIstekReddedilen = [...new Set(disIstek.map(u => u.split('?')[0]))].sort();
  dogrula('E_prototip_dis_istek_eklemiyor', !ayrinti.disIstekReddedilen.some(u => /chart\.js|jsdelivr|grlab/.test(u)), ayrinti.disIstekReddedilen);
  await b.close();
  fs.writeFileSync(`${SP}/grlab_rapor.json`, JSON.stringify({ sonuc, ayrinti }, null, 1));
  console.log(JSON.stringify(sonuc, null, 1)); if (hatalar.length) { console.log(hatalar.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(2); });
