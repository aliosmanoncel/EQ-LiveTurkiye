// Birim testi: dönem içi katalog kesmesi (#171 K5, 2026-12-23). Fonksiyonlar index.html'den okunur. Bütün kataloglar YAPAY VERİ.
// Denetlenen iddialar:
//   1. Dokuz yılın beşi M 2,0'da kesikken bütün dönemi tek blok sınayan QC-2 yakalamaz, yıl yıl sınama 2018–2022'yi bulur (#171 örneği).
//   2. Tek kesik yıl, 50'den az olaylı yıllar ve kesiksiz katalog bulgu vermez; değerlendirilemeyen yıl diziyi böler.
//   3. Kullanılan Mc (otomatik ya da elle) kesmenin en az 0,1 üstündeyse bilgi düzeyi, değilse uyarı; bütün dönem kesikse eski QC-2 geçerli.
//   4. Durum 'kismen_kesik' olur; Türkçe ve İngilizce metinler; EMSC/USGS canlı sorgusu dışında kural uygulanmaz.
//   5. Yakalama: 5 kesik + 4 kesiksiz yıl, %1 sızıntı; yılda 50 olayda ≥ %80, 100 ve üstünde ≥ %95 (200 katalog, sabit tohum).
//   6. Yanlış alarm ≤ %5: 20 yıllık kesiksiz katalog, yılda 50 / 100 / 300 / 1000 olay, her düzey ayrı (300 katalog, sabit tohum).
// Kullanım (depo kökünde): node scripts/test_donem_kesme.js [index.html]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const s = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const fn = ad => { const i = s.indexOf('\nfunction ' + ad + '('); if (i < 0) throw new Error('bulunamadı: ' + ad); const j = s.slice(i + 1).search(/\n(?=[^\s}])/); return s.slice(i + 1, i + 2 + j); };
const li = a => { const i = s.indexOf('\n' + a); if (i < 0) throw new Error('bulunamadı: ' + a); return s.slice(i + 1, s.indexOf('\n', i + 1)); };
const c = { ov: '', vk: 'emsc', console }; vm.createContext(c);
vm.runInContext([li('const KESME_R'), li('const DONEM_KESME'), li('const durumKesik'), fn('dkKesmeSinifla'), fn('dkKesmeTespit'), fn('dkKesmeMetni'), fn('dkDonemKesmeSinifla'), fn('dkDonemKesmeTespit'), fn('dkDonemKesmeMetni'),
  fn('bolgeKatalogDurumu'), fn('bolgeKatalogDurumMetni'), fn('bolgeKatalogDurumMetniEN'), fn('mcSrcMag'), fn('computeMcSrc'),
  `var regionVeriDurumu = null, regionSonucEski = null, regionEvents = [];
   function regionVeriKaynagi() { return vk; } function regionSourceLabel(k) { return k; } function bolgeKatalogNedeni() { return null; } function computeMc(l) { return computeMcSrc(l); }
   var document = { getElementById: id => id === 'regionMcOverride' ? { value: ov } : null };
   globalThis.X = { blok: dkKesmeSinifla, donem: dkDonemKesmeSinifla, tespit: dkDonemKesmeTespit, metin: dkDonemKesmeMetni, durum: bolgeKatalogDurumu, dm: bolgeKatalogDurumMetni, en: bolgeKatalogDurumMetniEN };`].join('\n'), c);
const X = c.X; let gecti = 0, kaldi = 0; const ok = (k, m, ek) => { if (k) gecti++; else { kaldi++; console.log('FAIL', m, ek === undefined ? '' : JSON.stringify(ek)); } };
let u = 171; const R = () => { u = (u + 0x6D2B79F5) | 0; let t = Math.imul(u ^ u >>> 15, 1 | u); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const yil = (n, mu, kes, siz = 0.01, sig = 0.2) => { const o = []; while (o.length < n) { const m = mu - 1.2 - Math.log10(1 - R()); if (R() > 1 / (1 + Math.exp(-1.7 * (m - mu) / sig))) continue; const k = Math.floor(m * 10 + 0.5); if (kes && k < kes && R() > siz) continue; o.push(k); } return o; };
const kat = (y0, y1, n, mu, kes, siz) => { const o = []; for (let y = y0; y <= y1; y++) for (const k of yil(n, mu, kes ? kes(y) : 0, siz)) o.push({ y, k }); return o; };
const ev = ol => ol.map(q => ({ mag: q.k / 10, time: new Date(Date.UTC(q.y, 5, 1)) }));
// 1–3
// #171'deki gibi: kesik yıllar az, sonraki yıllar çok olaylı (algılama iyileşmiş) → otomatik Mc kesmenin altında kalır
const A = [...kat(2018, 2022, 200, 1.3, () => 20, 0.002), ...kat(2023, 2026, 1500, 1.3)], rA = X.donem(A);
ok(X.blok(A.map(q => q.k)) === null, 'tek blok QC-2 örneği yakalamaz (açığın kendisi)');
ok(rA && rA.donemler.length === 1 && rA.donemler[0].y0 === 2018 && rA.donemler[0].y1 === 2022 && rA.m === 2, 'yıl yıl sınama: 2018–2022, M 2,0', rA);
ok(X.donem(kat(2018, 2026, 400, 1.5, y => y === 2020 ? 20 : 0)) === null, 'tek kesik yıl → bulgu yok');
ok(X.donem([...kat(2018, 2019, 60, 1.5), ...kat(2020, 2020, 2000, 1.5, () => 20), ...kat(2021, 2022, 60, 1.5)]) === null, 'az olaylı kesiksiz yıl, çok olaylı kesik komşuya katılmaz');
{ const r = X.donem([...kat(2008, 2014, 300, 2.6, () => 20, 0), ...kat(2015, 2025, 600, 1.5, () => 20, 0)]);   // Marmara örneği: ilk yılların doğal tepesi M ≈ 2,7
  ok(r && r.donemler.length === 1 && r.donemler[0].y0 === 2015 && r.donemler[0].y1 === 2025, 'doğal Mc'+"'si kesmenin üstünde olan yıllar kesik sayılmaz", r); }
ok(X.donem(kat(2018, 2026, 400, 1.5)) === null, 'kesiksiz katalog → bulgu yok');
ok(X.donem(kat(2018, 2026, 49, 1.5, () => 20)) === null, 'yılda 49 olay → değerlendirilmez');
ok(X.donem([...kat(2018, 2018, 400, 1.5, () => 20), ...kat(2019, 2019, 20, 1.5, () => 20), ...kat(2020, 2020, 400, 1.5, () => 20), ...kat(2021, 2024, 400, 1.5)]) === null, 'az olaylı yıl diziyi böler');
{ const r = X.donem([...kat(2000, 2002, 400, 2.6, () => 29), ...kat(2003, 2010, 200, 1.5), ...kat(2011, 2013, 200, 1.5, () => 20)]); ok(r && r.donemler.length === 2 && r.m === 2.9, 'iki ayrı kesik dönem; m en yüksek kesme', r); }
c.ov = ''; const dA = X.durum(ev(A)); ok(dA.durum === 'kismen_kesik' && dA.uyariGerekir && !dA.dogrulanmis && dA.kesme.Mc < 2.1, 'otomatik Mc kesmenin altında → uyarı', [dA.durum, dA.kesme && dA.kesme.Mc]);
c.ov = '2.5'; const dB = X.durum(ev(A)); ok(dB.durum === 'kismen_kesik' && !dB.uyariGerekir && dB.bilgiDuzeyi, 'elle Mc 2,5 → bilgi düzeyi');
c.ov = '2.0'; ok(X.durum(ev(A)).uyariGerekir, 'elle Mc = kesme değeri → uyarı kalır'); c.ov = '';
{ const G = ev([...kat(1998, 2014, 800, 2.8), ...kat(2015, 2025, 60, 1.5, () => 20)]), r = X.durum(G); ok(r.durum === 'kismen_kesik' && !r.uyariGerekir, 'otomatik Mc zaten kesmenin üstünde → uyarı değil bilgi', [r.durum, r.metin]); }
{ const r = X.durum(ev(kat(2018, 2022, 400, 1.5, () => 20))); ok(r.durum === 'kesik' && r.neden === 'kaynak-kesmesi', 'bütün dönem kesik → eski QC-2 durumu', r.durum); }
ok(X.durum(ev(kat(2018, 2026, 400, 1.5))).durum === 'tam', 'kesiksiz katalog → tam');
// 4
ok(/2018–2022 \(M 2,0\)/.test(X.dm(dA)) && /kesmenin üstünde değil/.test(X.dm(dA)) && /en az 2,1 olarak/.test(X.dm(dA)) && !/undefined|NaN/.test(X.dm(dA)), 'Türkçe metin', X.dm(dA));
ok(/2018–2022 \(M 2\.0\)/.test(X.en(dA)) && /not above the cut-off/.test(X.en(dA)) && /is above the cut-off/.test(X.en(dB)), 'İngilizce metin', X.en(dA));
for (const vk of ['tarihsel', 'afad', 'scedc']) { c.vk = vk; ok(X.durum(ev(A)).durum === 'tam', vk + ' kaynağında kural uygulanmaz'); } c.vk = 'emsc';
for (const [n, en] of [[50, 0.8], [100, 0.95], [300, 0.95], [1000, 0.95]]) { let a = 0, t5 = 0; const T = n === 1000 ? 60 : 200; for (let t = 0; t < T; t++) { const r = X.donem(kat(2018, 2026, n, 1.5, y => y < 2023 ? 20 : 0)); if (r) { a++; if (r.donemler.length === 1 && r.donemler[0].y0 === 2018 && r.donemler[0].y1 === 2022) t5++; } }
  ok(a / T >= en, `yakalama (yılda ${n} olay) ≥ ${en}`, a / T); console.log(`  yılda ${n} olay: yakalama ${a}/${T}, dönem tam ${t5}/${T}`); }
// 6
for (const n of [50, 100, 300, 1000]) { let a = 0; const T = 300; for (let t = 0; t < T; t++) if (X.donem(kat(2000, 2019, n, 2))) a++; ok(a / T <= 0.05, `yanlış alarm ≤ %5 (yılda ${n} olay)`, a / T); console.log(`  yılda ${n} olay: yanlış alarm ${a}/${T}`); }
console.log(`${kaldi ? '!! FAIL' : 'PASS'}: ${gecti} geçti, ${kaldi} kaldı`); process.exit(kaldi ? 1 : 0);
