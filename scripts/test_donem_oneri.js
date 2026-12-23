// Birim testi: dönem önerisi (#171 K2/K4, 2026-12-23). Fonksiyonlar index.html'den okunur. Madde 6 dışında kataloglar YAPAY VERİ.
// Denetlenen iddialar:
//   1. Sahte kırılım ≤ %5: Mc'si, türü ve kesmesi sabit 20 yıllık katalog; yılda 50 / 100 / 300 / 1000 olay, her düzey ayrı (sabit tohum).
//   2. Yakalama: Mc 0,5 değişince ≥ %90, kırılım yılı ±1 içinde. Fark < 0,3 ya da bir yanda 2 yıldan az → kırılım yok; tek artçı yılı kırmaz.
//   3. Tür sınırı: Md → ML kırılır; karışık yıl çoğunluğun yanında kalır; Mc aynı olsa da birleştirilmez.
//   4. Kesme düzeyi: 2018–2022 kesik dönemi ayrılır; aynı düzeyde tek yıllık ara kırılım açmaz; dönem Mc'si kesmenin en az 0,1 üstündedir.
//   5. K4: 50'den az olaylı dönemde Mc yok; N(M ≥ Mc) < 50 ise b yok; baştaki dönem basamak almaz, aradaki komşularına katılmaz.
//   6. Gerçek veri: data/eq_marmara_emsc_ml20.txt (EMSC, 1998–2019) → 2012'de MD → ML; 2002–2003 (M 2,9) ve 2015'ten sonra (M 2,0) kesme.
// Kullanım (depo kökünde): node scripts/test_donem_oneri.js [index.html]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const s = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const fn = ad => { const i = s.indexOf('\nfunction ' + ad + '('); if (i < 0) throw new Error('bulunamadı: ' + ad); const j = s.slice(i + 1).search(/\n(?=[^\s}])/); return s.slice(i + 1, i + 2 + j); };
const li = a => { const i = s.indexOf('\n' + a); if (i < 0) throw new Error('bulunamadı: ' + a); return s.slice(i + 1, s.indexOf('\n', i + 1)); };
const c = { console }; vm.createContext(c);
vm.runInContext([li('const KESME_R'), li('const DONEM_KESME'), li('const TUR_QC'), li('const DONEM_ONER'), ...['turNorm', 'turSayac', 'turYillikSay', 'dkKesmeSinifla', 'dkDonemKesmeSinifla', 'mcSrcMag', 'computeMcSrc',
  'computeBvalue', 'donemOnerSaf', 'donemOner', 'donemOnerHtml', 'donemOnerBasamak'].map(fn), `const MC_DM = 0.1, MAG_CONVERSIONS = {}; function bCiFields(b) { return { lo: b, hi: b }; }`, fn('mcScale'), fn('bGridList'), fn('mcKarisikDurum'), li('const MC_KARISIK_ESIK'), fn('mcScaleDonem'), li('const TUR_KARISIM'), fn('turKarisimDurum'), fn('turKarisimMetni'), `var mcConversionMode = 'none'; function fmtM(v) { return (+v).toFixed(1); } function bGridVals(v) { return { vals: v, nOff: 0 }; }`,
  'globalThis.X = { saf: donemOnerSaf, tam: donemOner, html: donemOnerHtml, bas: donemOnerBasamak, mc: computeMcSrc };'].join('\n'), c);
const X = c.X; let gecti = 0, kaldi = 0; const ok = (k, m, ek) => { if (k) gecti++; else { kaldi++; console.log('FAIL', m, ek === undefined ? '' : JSON.stringify(ek)); } };
let u = 1712; const R = () => { u = (u + 0x6D2B79F5) | 0; let t = Math.imul(u ^ u >>> 15, 1 | u); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const yil = (o, y, n, mu, sig = 0.2, kes = 0, mt = 'ml') => { let i = 0; while (i < n) { const m = mu - 1.2 - Math.log10(1 - R()); if (R() > 1 / (1 + Math.exp(-1.7 * (m - mu) / sig))) continue; const k = Math.round(m * 10); if (k < kes && R() > 0.01) continue; o.push({ y, k, mt }); i++; } return o; };
const kat = (y0, y1, n, f) => { const o = []; for (let y = y0; y <= y1; y++) { const q = f(y); yil(o, y, q.n ?? n, q.mu ?? 2, q.sig ?? 0.2, q.kes ?? 0, q.mt ?? 'ml'); } return o; };
const kisa = L => L.map(p => [p.y0, p.y1, p.mc, p.neden]);
// 1
for (const [n, K] of [[50, 300], [100, 300], [300, 150], [1000, 60]]) for (const sig of [0.1, 0.3]) { let f = 0; for (let i = 0; i < K; i++) if (X.saf(kat(2005, 2024, n, () => ({ sig }))).length > 1) f++; ok(f / K <= 0.05, `sahte kırılım, ${n} olay/yıl, σ ${sig}`, f / K); console.log(`sahte kırılım ${n}/yıl σ ${sig}: ${f}/${K}`); }
// 2
for (const n of [50, 100, 300]) { let d = 0; const K = 100; for (let i = 0; i < K; i++) { const L = X.saf(kat(2005, 2024, n, y => ({ mu: y < 2013 ? 2.5 : 2 }))); if (L.length === 2 && Math.abs(L[1].y0 - 2013) <= 1) d++; } ok(d / K >= 0.9, `0,5'lik Mc değişimi, ${n} olay/yıl`, d); console.log(`yakalama ${n}/yıl: ${d}/${K}`); }
{ let f = 0; for (let i = 0; i < 60; i++) if (X.saf(kat(2005, 2024, 1000, y => ({ mu: y < 2013 ? 2.1 : 2 }))).length > 1) f++; ok(f <= 3, "0,1'lik Mc değişimi kırılım değildir", f); }
{ let f = 0; for (let i = 0; i < 60; i++) if (X.saf(kat(2005, 2024, 300, y => y === 2015 ? { mu: 2.6, n: 1500 } : {})).length > 1) f++; ok(f <= 3, 'tek artçı yılı kırılım değildir', f); }
ok(X.saf(kat(2005, 2024, 300, y => ({ mu: y === 2024 ? 1.4 : 2 }))).length === 1, 'son tek yıl → kırılım yok (en az 2 yıl)');
{ const o = kat(2005, 2024, 200, y => ({ mu: y < 2013 ? 2.5 : 2 })), L = X.saf(o), L2 = X.saf(o.slice().reverse()); ok(JSON.stringify(L) === JSON.stringify(L2), 'sonuç olay sırasına bağlı değil');
  L.forEach(p => ok(p.mc === X.mc(o.filter(q => q.y >= p.y0 && q.y <= p.y1).map(q => ({ mag: q.k / 10 }))), 'dönem Mc = computeMcSrc', p)); }
// 3
{ const o = [...kat(2005, 2010, 200, () => ({ mt: 'md' })), ...yil([], 2011, 80, 2, 0.2, 0, 'md'), ...yil([], 2011, 120, 2, 0.2, 0, 'ML'), ...kat(2012, 2020, 200, () => ({ mt: 'ML' }))], L = X.saf(o);
  ok(L.length === 2 && L[1].y0 === 2011 && /tür MD → ML/.test(L[1].neden), 'Md → ML; karışık 2011 çoğunluk (ML) yanında; aynı Mc birleştirilmez', kisa(L)); }
// 4
{ const L = X.saf(kat(2010, 2026, 300, y => ({ mu: 1.5, kes: y >= 2018 && y <= 2022 ? 20 : 0 }))), p = L.find(q => q.kesme); ok(L.length === 3 && p && p.y0 === 2018 && p.y1 === 2022 && p.mc >= 2.1, 'kesik dönem ayrılır', kisa(L)); }
{ const kes = (ara, m2 = 20) => X.saf(kat(2008, 2025, 300, y => ara.includes(y) ? { mu: 2.5 } : y > ara[0] ? { mu: m2 / 10 - 0.5, kes: m2 } : { mu: 1.5, kes: 20 }));
  const L1 = kes([2014]), L2 = kes([2014, 2015]), L3 = kes([2014], 24);
  ok(L1.length === 1 && L1[0].kesme === 2, 'aynı düzeyde tek yıllık ara kırılım açmaz', kisa(L1)); ok(L2.length === 3, 'iki yıllık ara kesmeyi böler', kisa(L2)); ok(L3.length === 2 && L3[1].kesme === 2.4, 'düzey değişirse kırılır', kisa(L3)); }
// 5
{ const ev = ol => ol.map((q, i) => ({ mag: q.k / 10, mtype: q.mt, time: new Date(Date.UTC(q.y, 5, 1) + i) }));
  const A = [...kat(2000, 2000, 30, () => ({ mu: 3, mt: 'mb' })), ...kat(2001, 2010, 300, () => ({ mt: 'md' })), ...yil([], 2011, 30, 3, 0.2, 0, 'Mw'), ...kat(2012, 2020, 300, () => ({ mt: 'ml' }))], L = X.tam(ev(A)), st = X.bas(L);
  ok(L.length === 4 && L[0].mc === null && L[2].mc === null && L[0].b === null, "50'den az olay: Mc ve b yok, komşuya katılmaz", kisa(L));
  ok(st.length === 3 && st[0].start === '2001-01-01' && st[1].start === '2011-01-01' && +st[1].mc === Math.max(L[1].mc, L[3].mc), 'basamaklar', st);
  ok(/50'den az olay: Mc ve b verilmez/.test(X.html(L)) && !/NaN|undefined|null/.test(X.html(L)), 'öneri metni', X.html(L));
  const B = X.tam(ev(kat(2010, 2011, 30, () => ({})))); ok(B.length === 1 && B[0].mc !== null && B[0].nMc < 50 && B[0].b === null && /b verilmez/.test(X.html(B)), 'N(M≥Mc) < 50 → b yok', B);
  ok(X.tam([]).length === 0 && X.bas([]).length === 0, 'boş liste'); }
// 6
{ const o = fs.readFileSync(path.join(__dirname, '..', 'data', 'eq_marmara_emsc_ml20.txt'), 'utf8').split('\n').map(l => l.split('|')).filter(q => q.length > 10 && +q[10] > 0).map(q => ({ y: +q[1].slice(0, 4), k: Math.round(+q[10] * 10), mt: q[9] })), L = X.saf(o);
  ok(L.some(p => p.y0 === 2012 && /MD → ML/.test(p.neden)) && L.some(p => p.y0 === 2002 && p.y1 === 2003 && p.kesme === 2.9) && L.some(p => p.y0 === 2015 && p.kesme === 2), 'Marmara EMSC', kisa(L)); console.log('Marmara:', JSON.stringify(kisa(L))); }
{ const E = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'eq_marmara_catalog.json'), 'utf8')).events.filter(e => e.time >= '2012' && e.lat >= 40 && e.lat <= 41.5 && e.lon >= 26 && e.lon <= 31), L = X.saf(E.map(e => ({ y: +e.time.slice(0, 4), k: Math.round(e.mag * 10), mt: 'ml' })));
  ok(L.length === 1 && L[0].kesme === 2, 'Marmara 2012–2025: 2014 sahte kırılım yapmaz', kisa(L)); }
console.log(`${kaldi ? 'FAIL' : 'PASS'}: ${gecti} geçti, ${kaldi} kaldı`); process.exit(kaldi ? 1 : 0);
