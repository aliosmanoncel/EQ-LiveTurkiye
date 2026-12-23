// Birim testi: karışık büyüklük ölçeği uyarısı (2026-12-22, #197). Fonksiyonlar index.html'den okunur.
// Denetlenen iddialar:
//   0. Mc kuralı (2026-12-23, #197): ikinci bağıntının payı ≥ %20 (MC_KURAL_ESIK) → en yüksek Mc_Mw ve onun ΔM'si; altında çoğunluk; sıra bağımsız.
//   1. Uyarı eşiği (MC_KARISIK_ESIK = %10) tek yerde tanımlıdır; payı tam %10 olan ikinci bağıntı uyarır, altındaki uyarmaz.
//   2. Dönüşüm yokken, tek bağıntıda ve aynı bağıntıyı kullanan türlerde (MD = ML) uyarı yoktur.
//   3. Uyarı olay sırasına bağlı değildir (Mc'nin kendisi #197'deki tam eşitlikte sıraya bağlı kalabilir).
//   4. Metin: paylar, Mc aralığı, tek cümlelik yönlendirme ve #171 bağlantısı.
//   5. Gerçek katalog (data/eq_historical.json, 1° hücreler, bütün dönüşüm seçenekleri): Mc, ΔM ve 'share', uyarı eklenmeden önceki
//      mcScale tanımıyla birebir aynıdır.
//   6. Kısa uyarı adları (Özet 16:9 ve poster): yalnız etkin uyarılar, sabit sırada, Türkçe ve İngilizce.
// Kullanım (depo kökünde): node scripts/test_mc_karisik.js [index.html]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const kok = path.join(__dirname, '..');
const src = fs.readFileSync(process.argv[2] || path.join(kok, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('bulunamadı: ' + a); return src.slice(i, j); };
const fn = ad => { const i = src.indexOf('\nfunction ' + ad + '('); if (i < 0) throw new Error('bulunamadı: ' + ad);
  const j = src.slice(i + 1).search(/\n(?=[^\s}])/); return src.slice(i + 1, i + 2 + j); };
const satir = a => { const i = src.indexOf('\n' + a); if (i < 0) throw new Error('bulunamadı: ' + a); return src.slice(i + 1, src.indexOf('\n', i + 1)); };
const c = {}; vm.createContext(c);
vm.runInContext([satir('const TURKEY_REGIONAL_BBOX'), satir('const HIGHMAG_QC_THRESHOLD'), satir('const NATIVE_MW_TYPES'), fn('inTurkeyRegional'), fn('isNativeMw'), fn('panelBaseMag'),
  cut('const MAG_CONVERSIONS = {', '// ── Magnitüd tipi duyarlılık'), fn('applyMagConversionForDisplay'), fn('turNorm'), cut('const MC_DM = 0.1;', '// Aki (1965) MLE b-değeri'),
  'var lastMcUyari = null, lastTurUyari = null;', 'globalThis.X = { MAG_CONVERSIONS, app: applyMagConversionForDisplay, sc: computeMcScale, srcMag: mcSrcMag, durum: mcKarisikDurum, html: mcKarisikHtml, uyari: aktifUyarilar, ESIK: MC_KARISIK_ESIK, KURAL: MC_KURAL_ESIK };'].join('\n'), c);
const X = c.X; let gecti = 0, kaldi = 0;
const ok = (k, m) => { if (k) gecti++; else { kaldi++; console.log('FAIL', m); } };
const ol = (mtype, n, mag = 2.8) => Array.from({ length: n }, () => ({ mtype, mag, lat: 39, lon: 35, dep: 10 }));   // YAPAY VERİ
const calis = (L, mod) => { const sc = X.sc(X.app(L, mod).list); return { sc, d: X.durum(sc) }; };
const MD = 'combined_dispatch_md';

// 0. Mc kuralı
{ const ML2 = 0.93 * 3 + 0.29, MD2 = 0.93 * (1.0313 * 3 - 0.7677) + 0.29, ya = (a, b) => Math.abs(a - b) < 1e-9, s = (a, b) => calis([...ol('md', a), ...ol('ml', b)], MD).sc, a = s(80, 20), z = s(81, 19), m = s(30, 70);
  ok(X.KURAL === 0.2 && src.split('MC_KURAL_ESIK =').length === 2, 'kural eşiği tek yerde ve %20');
  ok(ya(a.mc, ML2) && ya(a.dm, 0.093) && a.kural === 'enyuksek', 'ML payı tam %20 → en yüksek Mc (ML) ve ΔM'); ok(ya(z.mc, MD2) && z.kural === 'cogunluk', 'ML payı %19 → çoğunluk (MD)');
  ok(ya(m.mc, ML2) && m.kural === 'enyuksek', 'çoğunluk zaten en yüksekse Mc aynı');
  const E = [...ol('md', 50), ...ol('ml', 50)], p = q => { const r = calis(q, MD).sc; return r.mc + '|' + r.dm; }; ok(p(E) === p(E.slice().reverse()) && ya(calis(E, MD).sc.mc, ML2), 'tam eşitlik: Mc ve ΔM sıradan bağımsız');
  ok(/≥ %20: en yüksek Mc/.test(X.html(calis([...ol('md', 80), ...ol('ml', 20)], MD).d)) && /< %20: en çok olaya/.test(X.html(calis([...ol('md', 85), ...ol('ml', 15)], MD).d)), 'uyarı metni kullanılan kuralı yazar'); }
// 1. Eşik
ok(X.ESIK === 0.1 && src.split('MC_KARISIK_ESIK =').length === 2, 'eşik tek yerde ve %10');
{ const a = calis([...ol('md', 90), ...ol('ml', 10)], MD).d, b = calis([...ol('md', 91), ...ol('ml', 9)], MD).d;
  ok(a.on && Math.abs(a.pay2 - 0.1) < 1e-12, 'pay tam %10 → uyarı'); ok(!b.on, 'pay %9 → uyarı yok');
  ok(X.durum(calis([...ol('md', 85), ...ol('ml', 15)], MD).sc, 0.2).on === false, 'eşik parametresi değişince karar değişir (%15, eşik %20)'); }
// 2. Uyarı olmaması gereken durumlar
ok(!calis([...ol('md', 50), ...ol('ml', 50)], 'none').d.on, 'Original / None → uyarı yok');
ok(!calis(ol('ml', 100), MD).d.on, 'tek tür → uyarı yok');
ok(!calis([...ol('md', 50), ...ol('ml', 50)], 'combined_dispatch_md_eqml').d.on, 'MD = ML: aynı bağıntı → uyarı yok');
ok(X.durum(null).on === false && X.html(null) === '' && X.html({ on: false }) === '', 'Mc yoksa boş metin');
// 3. Sıra bağımsızlığı
{ const L = [...ol('md', 60), ...ol('ml', 40)], E = [...ol('md', 50), ...ol('ml', 50)], p = q => JSON.stringify(calis(q, MD).d);
  ok(p(L) === p(L.slice().reverse()), 'ters sırada aynı uyarı');
  const q = l => { const { mc, ...r } = calis(l, MD).d; return JSON.stringify(r); };
  ok(calis(E, MD).d.on && q(E) === q(E.slice().reverse()), 'tam eşitlikte paylar ve Mc aralığı sıradan bağımsız'); }
// 4. Metin
{ const { sc, d } = calis([...ol('md', 60), ...ol('ml', 40)], MD), h = X.html(d);
  ok(/MD %60/.test(h) && /ML %40/.test(h) && /100 olay/.test(h), 'metinde paylar ve olay sayısı');
  ok(Math.abs(d.mcMin - (0.93 * (1.0313 * 3 - 0.7677) + 0.29)) < 1e-9 && Math.abs(d.mcMax - (0.93 * 3 + 0.29)) < 1e-9 && d.mc === sc.mc, 'Mc aralığı iki bağıntının Mc = 3,0 değerleri');
  ok((h.match(/Ne yapmalı:/g) || []).length === 1 && /tek büyüklük türünün baskın olduğu döneme daraltıp/.test(h) && /issues\/171"/.test(h), 'tek cümlelik yönlendirme ve #171 bağlantısı');
  ok(!/undefined|NaN/.test(h), 'metinde boş değer yok'); }
// 4b. Az olay ve eşik yakını metni (2026-12-23)
{ const h = (a, b) => X.html(calis([...ol('md', a), ...ol('ml', b)], MD).d);
  ok(/MD %80,4 .*ML %19,6 /.test(h(41, 10)) && /< %20/.test(h(41, 10)), 'pay %19,6: "%20" ile "< %20" birlikte çıkmaz'); ok(/MD %80 .*ML %20 /.test(h(80, 20)), 'pay tam %20 ondalıksız'); ok(/MD %79,98 .*ML %20,02 /.test(h(3999, 1001)), 'pay %20,02: gereken kadar ondalık');
  ok(/yalnız 13 olaydan/.test(h(11, 2)) && !/yalnız/.test(h(60, 40)), '20\'den az olay → az olay notu'); ok(/tek olay kullanılan Mc'yi/.test(h(80, 20)) && !/tek olay/.test(h(60, 40)), 'eşiğe tek olay uzaklık → not');
  ok(!/tek olay/.test(h(20, 80)) && !/bir iki olay/.test(h(2, 11)) && /yalnız 13 olaydan hesaplandı\. /.test(h(2, 11)), 'çoğunluk zaten en yüksek Mc ise "Mc değişebilir" denmez');
  ok(/daraltmak b'yi daha da belirsizleştirir/.test(h(25, 24)) && !/döneme daraltıp/.test(h(25, 24)) && /döneme daraltıp/.test(h(26, 24)), '50\'den az olay → daraltma önerilmez'); }
// 5. Gerçek katalogda hesap yalnız ikinci bağıntının payı ≥ %20 iken değişir ve Mc hiçbir hücrede düşmez. Eski tanım (çoğunluk): 2026-12-21 sürümünden kopya
const eski = (L, m) => { const near = L.filter(e => Math.abs(X.srcMag(e) - m) <= 0.25 + 1e-9), conv = near.filter(e => e.mcv && X.MAG_CONVERSIONS[e.mcv]);
  if (!conv.length || conv.length < near.length / 2) return { mc: m, dm: 0.1 }; const cnt = new Map();
  conv.forEach(e => { const C = X.MAG_CONVERSIONS[e.mcv], f = x => C.convert({ ...e, mag: x }), a = f(m), d = f(m + 0.1) - a, k = a.toFixed(6) + '|' + d.toFixed(6), o = cnt.get(k) || { a, d, n: 0 }; o.n++; cnt.set(k, o); });
  const b = [...cnt.values()].sort((p, q) => q.n - p.n)[0]; return b.d > 0 ? { mc: b.a, dm: b.d, share: b.n / conv.length } : { mc: m, dm: 0.1 }; };
const J = JSON.parse(fs.readFileSync(path.join(kok, 'data', 'eq_historical.json'), 'utf8')), EV = (Array.isArray(J) ? J : J.events).filter(e => +e.mag > 0);
let hucre = 0, fark = 0, degisen = 0;
for (const kay of ['EMSC', 'ISC']) for (const mod of Object.keys(X.MAG_CONVERSIONS)) { let n = 0, u = 0; const g = new Map();
  for (const e of X.app(EV.filter(e => e.src === kay), mod).list) { const k = Math.floor(e.lat) + '|' + Math.floor(e.lon); (g.get(k) || g.set(k, []).get(k)).push(e); }
  for (const L of g.values()) { const s = X.sc(L); if (!s) continue; n++; const o = eski(L, s.mcSrc);
    const p2 = s.mapped && s.bag.length > 1 ? s.bag.map(z => z.n / s.bag.reduce((t, w) => t + w.n, 0)).sort((a, b) => b - a)[1] : 0;
    if (p2 >= 0.2 - 1e-9 ? s.mc < o.mc - 1e-9 : (s.mc !== o.mc || s.dm !== o.dm || s.share !== o.share)) fark++; if (s.mc > o.mc + 1e-9) degisen++; if (X.durum(s).on) u++; }
  hucre += n; if (mod === 'none') ok(u === 0, `${kay}: dönüşüm yokken uyarı yok`); console.log(`  ${kay} ${mod}: ${n} hücre, uyarı ${u}`); }
ok(hucre > 1000 && fark === 0, `kural dışı değişen hücre: ${fark}/${hucre}`); console.log(`  ${hucre} hesapta kuralla Mc'si yükselen: ${degisen}, kural dışı fark: ${fark}`);
// 6. Kısa uyarı adları
{ const on = { on: true }, ad = (...a) => X.uyari(...a).map(q => q[0]).join(' · ');
  ok(X.uyari(null, null, null).length === 0 && X.uyari({ on: false }, { on: false }, { on: false }).length === 0, 'etkin uyarı yoksa liste boş');
  ok(ad(on, { on: true, tur: 'tekMc' }, on) === 'Karışık büyüklük ölçeği · Katalog tamlığı · Büyüklük türü geçişi', 'üç uyarı sabit sırada');
  ok(ad(null, { on: true, tur: 'gecici' }, null) === 'Geçici tamlık eksikliği', 'geçici eksiklik ayrı adlandırılır');
  ok(X.uyari(on, on, on).every(q => q.length === 2 && q[0] && q[1] && q[0] !== q[1]), 'her adın İngilizcesi var'); }
console.log(`${kaldi ? '!! FAIL' : 'PASS'}: ${gecti} geçti, ${kaldi} kaldı`); process.exit(kaldi ? 1 : 0);
