// Birim testi: dönem içi karışım (#171 K3/K3b, 2026-12-23). Fonksiyonlar index.html'den okunur.
// Denetlenen iddialar:
//   1. K3: dönüşüm seçiliyken Mc ± 0,25'te ikinci bağıntı ≥ %20 → en yüksek Mc_Mw ve onun ΔM'si; < %20 → çoğunluk. Tek Mc yolu (computeMcScale) aynı kuralı kullanır (#197). Uyarı %10'dan başlar.
//   2. Sıra bağımsızlığı: tam eşitlik dahil, 200 rastgele sırada aynı Mc, ΔM, b ve uyarı.
//   3. Taşıma: basamak tam Mc ve ΔM'yi taşır; dönüşüm değişince ya da Mc elle değişince düşer; bağlantıya 0,1 ızgarasında yukarı yuvarlanır.
//   4. Dönüşümsüz basamaklarda csAkiB, csAkiBRange, b(t) ve sınıf listesi eski tanımla bit düzeyinde aynıdır.
//   5. b: ML → Mw (eğim 0,93) dönüşmüş yapay katalogda basamak b'si, kaynak ölçeğindeki b / 0,93'e tam eşittir.
//   6. K3b: tek türlü 600 yapay katalogda uyarı yok; eşik tam %10'da uyarır, altında uyarmaz; N < 50'de uyarmaz; türü bilinmeyen sayılmaz.
//   7. K3b, Marmara (data/eq_marmara_emsc_ml20.txt): %5 / %10 / %15 eşiklerinde 2005–2011 ve 2012–2019 kararları.
//   8. index.html içindeki betiklerin söz dizimi geçerlidir (diğer birim testleri fonksiyonları tek tek okur, sayfa düzeyindeki hatayı görmez).
// Kullanım (depo kökünde): node scripts/test_donem_karisim.js [index.html]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), kok = path.join(__dirname, '..');
const src = fs.readFileSync(process.argv[2] || path.join(kok, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('bulunamadı: ' + a); return src.slice(i, j); };
const fn = ad => { const i = src.indexOf('\nfunction ' + ad + '('); if (i < 0) throw new Error('bulunamadı: ' + ad); const j = src.slice(i + 1).search(/\n(?=[^\s}])/); return src.slice(i + 1, i + 2 + j); };
const li = a => { const i = src.indexOf('\n' + a); if (i < 0) throw new Error('bulunamadı: ' + a); return src.slice(i + 1, src.indexOf('\n', i + 1)); };
const c = { console }; vm.createContext(c);
vm.runInContext([li('const TURKEY_REGIONAL_BBOX'), li('const HIGHMAG_QC_THRESHOLD'), li('const NATIVE_MW_TYPES'), ...['inTurkeyRegional', 'isNativeMw', 'panelBaseMag'].map(fn),
  cut('const MAG_CONVERSIONS = {', '// ── Magnitüd tipi duyarlılık'), fn('applyMagConversionForDisplay'), li('const KESME_R'), li('const DONEM_KESME'), li('const TUR_QC'), li('const DONEM_ONER'),
  ...['turNorm', 'turSayac', 'turYillikSay', 'dkKesmeSinifla', 'dkDonemKesmeSinifla'].map(fn), cut('const MC_DM = 0.1;', '// Aki (1965) MLE b-değeri'), fn('computeBvalue'),
  `var B_GRID_MODE = 'sinif', lastMcUyari = null, lastTurUyari = null, mcConversionMode = 'none', csSteps = [], csEnabled = true; function bCiFields(b) { return { lo: b, hi: b }; }`,
  ...['bGridOffCount', 'bGridRound', 'bGridVals', 'bGridList', 'csValidSteps', 'csMcS', 'csGridList', 'csMcAt', 'csDmAt', 'csAkiB', 'csAkiBRange', 'csSinifItems', 'donemOnerSaf', 'donemOner', 'donemOnerHtml', 'donemOnerBasamak'].map(fn),
  `globalThis.X = { app: applyMagConversionForDisplay, sc: computeMcScale, scD: (L) => mcScaleDonem(L, computeMcSrc(L)), oner: donemOner, html: donemOnerHtml, bas: donemOnerBasamak, tk: turKarisimDurum, tkm: turKarisimMetni,
    grid: csGridList, mcAt: csMcAt, dmAt: csDmAt, aki: csAkiB, akiR: csAkiBRange, sinif: csSinifItems, uyari: aktifUyarilar, steps: (st, mod) => { csSteps = st; mcConversionMode = mod; return csValidSteps(); }, mod: m => { mcConversionMode = m; } };`].join('\n'), c);
const X = c.X; let gecti = 0, kaldi = 0; const ok = (k, m, ek) => { if (k) gecti++; else { kaldi++; console.log('FAIL', m, ek === undefined ? '' : JSON.stringify(ek)); } };
let u = 1713; const R = () => { u = (u + 0x6D2B79F5) | 0; let t = Math.imul(u ^ u >>> 15, 1 | u); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const karistir = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ev = (mtype, n, mag, y = 2015) => Array.from({ length: n }, (_, i) => ({ mtype, mag: typeof mag === 'function' ? mag() : mag, lat: 39, lon: 35, dep: 10, time: new Date(Date.UTC(y, 3, 1) + i * 1000) }));
const MD = 'combined_dispatch_md', ML2MW = m => 0.93 * m + 0.29, MD2MW = m => ML2MW(1.0313 * m - 0.7677), ya = (a, b) => Math.abs(a - b) < 1e-9;
// 1
{ const f = (a, b) => X.app([...ev('md', a, 2.8), ...ev('ml', b, 2.8)], MD).list, k = X.scD(f(80, 20)), z = X.scD(f(81, 19)), y = X.scD(f(91, 9)), v = X.sc(f(80, 20));
  ok(k.karisik && ya(k.mc, ML2MW(3)) && ya(k.dm, 0.093), 'ML payı %20 → en yüksek Mc (ML) ve ΔM', k); ok(z.karisik && ya(z.mc, MD2MW(3)), 'ML payı %19 → çoğunluk (MD), uyarı var', z); ok(!y.karisik && ya(y.mc, MD2MW(3)), 'ML payı %9 → uyarı yok');
  ok(v.mc === k.mc && v.dm === k.dm, 'tek Mc yolu ve dönem kipi aynı kuralı kullanır', v.mc); ok(!X.scD(X.app(ev('ml', 100, 2.8), MD).list).karisik, 'tek tür → karışım yok'); ok(X.scD(X.app(ev('ml', 100, 2.8), 'none').list).mapped === false, 'dönüşüm yok → eşleme yok'); }
// Yapay ML / MD katalogları (b = 1, Mc ≈ 2)
const yap = (mt, y0, y1, n, b = 1, kay = 0) => { const o = []; for (let y = y0; y <= y1; y++) o.push(...ev(mt, n, () => { for (;;) { const m = 0.8 - Math.log10(1 - R()) / b; if (R() < 1 / (1 + Math.exp(-1.7 * (m - 2) / 0.2))) return Math.round((m + kay) * 10) / 10; } }, y)); return o; };
// 2
{ const esit = X.app([...ev('md', 50, 2.8), ...ev('ml', 50, 2.8)], MD).list, s0 = JSON.stringify([X.scD(esit).mc, X.scD(esit).dm]); let f = 0; for (let i = 0; i < 200; i++) { const r = X.scD(karistir(esit)); if (JSON.stringify([r.mc, r.dm]) !== s0) f++; } ok(f === 0, 'tam eşitlikte Mc ve ΔM sıradan bağımsız', f);
  X.mod(MD); const K = X.app([...yap('md', 2010, 2014, 60, 1, 1), ...yap('ml', 2010, 2014, 60, 1, 1), ...yap('ml', 2015, 2019, 120, 1, 1)], MD).list, oz = L => JSON.stringify(X.oner(L).map(p => [p.y0, p.y1, p.mc, p.dm, p.nMc, p.b && p.b.toFixed(10), p.turK, p.karisik && p.karisik.mc])), a = oz(K); let g = 0; for (let i = 0; i < 200; i++) if (oz(karistir(K)) !== a) g++; ok(g === 0, 'öneri (Mc, ΔM, N, b, uyarılar) sıradan bağımsız', g);
  const H = X.html(X.oner(K)); ok(/Karışık büyüklük ölçeği/.test(H) && !/undefined|NaN|null/.test(H), 'öneri metni', H); }
// 3
{ X.mod('civgin2019'); const K = X.app(yap('ml', 2010, 2019, 200), 'civgin2019').list, st = X.bas(X.oner(K)), v = X.steps(st, 'civgin2019')[0];
  ok(st.length === 1 && ya(v.dm, 0.093) && ya((v.mc - 0.29) / 0.93 * 10, Math.round((v.mc - 0.29) / 0.93 * 10)), 'basamak tam Mc ve ΔM taşır', [st, v]);
  const w = X.steps(st, 'none')[0]; ok(!w.dm && w.mc === parseFloat(st[0].mc), 'dönüşüm değişince taşınan değer kullanılmaz', w);
  ok(X.steps([{ start: '2010-01-01', mc: '2.3' }], 'civgin2019')[0].dm === undefined, 'elle basamakta ΔM yok');
  ok(/s\.dm \? \(Math\.ceil\(s\.mcT \* 10 - 1e-6\) \/ 10\)\.toFixed\(1\)/.test(src) && /\['dm', 'mcT', 'cv'\]\.forEach\(k => delete/.test(src), 'bağlantı ve elle düzenleme kuralı'); }
// 4. Eski tanım (2026-12-23, PR 2 sürümünden kopya)
{ const eAki = I => { if (I.length < 10) return null; const d = I.reduce((a, q) => a + (q.m - q.mc), 0) / I.length + 0.05; return d > 0 ? Math.LOG10E / d : null; }; let f = 0;
  for (let i = 0; i < 300; i++) { const I = yap('ml', 2010, 2010, 40).map((e, q) => ({ m: e.mag, mc: q % 2 ? 2 : 2.4, t: q })).filter(q => q.m >= q.mc); if (X.aki(I) !== eAki(I) || X.sinif(I, 0.1) !== I) f++; } ok(f === 0, 'dönüşümsüz csAkiB ve sınıf listesi birebir aynı', f);
  const L = yap('ml', 2010, 2010, 50); ok(X.grid(L, [{ t: 0, mc: 2 }]).list === L, 'dönüşümsüz ızgara listesi değişmez'); }
// 5
{ X.mod('civgin2019'); let f = 0; const bs = [], eski = []; for (let i = 0; i < 40; i++) { const N = yap('ml', 2010, 2014, 1000).filter(e => e.mag <= 6), /* geçerlilik aralığı */ K = X.app(N, 'civgin2019').list, st = X.steps(X.bas(X.oner(K)), 'civgin2019'), G = X.grid(K, st).list, t = e => e.time.getTime();
    const I = G.map(e => ({ m: e.mw ?? e.mag, mc: X.mcAt(t(e), st), dm: X.dmAt(t(e), st) })).filter(q => q.mc !== null && q.m >= q.mc - 1e-9), b = X.aki(I);
    const mcK = Math.round((st[0].mc - 0.29) / 0.93 * 10) / 10, bK = X.aki(N.filter(e => e.mag >= mcK - 1e-9).map(e => ({ m: e.mag, mc: mcK }))); if (Math.abs(b * 0.93 - bK) > 1e-9) f++; bs.push(b);
    const mc = Math.ceil(st[0].mc * 10 - 1e-6) / 10; eski.push(X.aki(G.map(e => ({ m: e.mw ?? e.mag, mc })).filter(q => q.m >= q.mc - 1e-9))); }
  const ort = a => a.reduce((x, y) => x + y, 0) / a.length; console.log(`b: taşınmış Mc/ΔM ${ort(bs).toFixed(3)} · yukarı yuvarlanmış Mc, ΔM = 0,1 (önceki yol) ${ort(eski).toFixed(3)}`); ok(f === 0, 'taşınmış basamakta b = kaynak ölçeğindeki b / 0,93 (tam)', f); }
// 6
{ let f = 0; for (const n of [50, 100, 300, 1000]) for (let i = 0; i < 150; i++) { const L = yap(['ml', 'md', 'mb', 'mw'][i % 4], 2010, 2010, n); if (X.tk(L.map(e => ({ m: e.mag, mt: e.mtype })), 2).on) f++; } ok(f === 0, 'tek türlü 600 katalogda K3b uyarısı yok', f);
  const T = (a, b, d = 0) => X.tk([...ev('md', a, 3), ...ev('ml', b, 3), ...ev('', d, 3)].map(e => ({ m: e.mag, mt: e.mtype })), 2.9); ok(T(90, 10).on && !T(91, 9).on, 'eşik tam %10');
  ok(!T(30, 15).on, 'N < 50 → uyarı yok'); ok(T(90, 10, 500).on && T(90, 10, 500).n === 100, 'türü bilinmeyen olay paya girmez'); ok(/^Dönemde birden çok büyüklük türü var; b ölçek etkisi taşıyabilir: M ≥ Mc olaylarında MD %90, ML %10 \(N = 100\)$/.test(X.tkm(T(90, 10))), 'homojen karışım metni', X.tkm(T(90, 10)));
  ok(X.uyari(null, null, null, { on: true }).length === 1 && X.uyari(null, null, null, null).length === 0, 'kısa uyarı adı'); }
// 7
{ const D = fs.readFileSync(path.join(kok, 'data', 'eq_marmara_emsc_ml20.txt'), 'utf8').split('\n').map(l => l.split('|')).filter(q => q.length > 10 && +q[10] > 0 && +q[2] >= 40 && +q[2] <= 41.5 && +q[3] >= 26 && +q[3] <= 31).map(q => ({ y: +q[1].slice(0, 4), m: Math.round(+q[10] * 10) / 10, mt: q[9] }));
  const A = D.filter(e => e.y >= 2005 && e.y <= 2011), B = D.filter(e => e.y >= 2012), k = [0.05, 0.10, 0.15].map(p => [X.tk(A, 2.9, p).on, X.tk(B, 2.2, p).on]); ok(JSON.stringify(k) === '[[true,false],[true,false],[false,false]]', 'Marmara eşik duyarlılığı', k);
  const m = X.tkm(X.tk(A, 2.9)); console.log('Marmara 2005–2011:', m); ok(/^Tür büyüklükle değişiyor; b ölçek etkisi taşıyabilir: M ≥ Mc olaylarında MD %86, ML %12, mb %2 \(N = 979\); M ≥ 3,4 olaylarında MD %\d+$/.test(m), 'Marmara metni', m); }
// 8
{ let n = 0, h = ''; for (const m of src.matchAll(/<script(?![^>]*src=)([^>]*)>([\s\S]*?)<\/script>/g)) { if (/json|importmap|module/.test(m[1])) continue; n++; try { new vm.Script(m[2]); } catch (e) { h = e.message; } } ok(n >= 3 && !h, 'betik söz dizimi', [n, h]); }
console.log(`${kaldi ? 'FAIL' : 'PASS'}: ${gecti} geçti, ${kaldi} kaldı`); process.exit(kaldi ? 1 : 0);
