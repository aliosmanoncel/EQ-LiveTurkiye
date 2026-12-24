// Olasılıksal Artçı Özeti testleri (omori-fc-2026-12-23). Fonksiyonlar index.html'den okunur, kopya tutulmaz.
// Kullanım (depo kökünde): node scripts/test_omori_fc.js [index.html]
'use strict';
const fs = require('fs'), path = require('path'), X = require('./omori_fc_yukle.js')(process.argv[2]);
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : '  !!  ') + m); };
const near = (a, b, t) => Math.abs(a - b) <= t, F = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/omori_fc_muradiye_20261219.json')));
const A = F.olaylar_t_gun_M.map(([t, m]) => ({ t, m })), T = F.T_gun, tNow = 3.7555;   // 2026-12-23 18.44 TSİ
const kos = (A, T, Mc, o = {}) => { const S = 0.05, k = A.filter(e => e.m >= Mc - 1e-9 && e.t > S && e.t <= T), r = X.omoriUtsuFit(k.map(e => e.t), S, T);
  const q = { t0ms: Date.parse(F.ana_sok.time), tNow: o.tNow ?? T, Mc, Mana: o.Mana ?? 5.7, R: 48.8, olaylar: A, b: X.omoriFcB(k.map(e => e.m), Mc, o.b) };
  return { r, o: q, h: X.omoriFcHesap(k.map(e => e.t), r, q) }; };
const al = (h, dt, M) => h.satir.find(s => s.dt === dt && s.M === M), v = (x, d = 2) => x.toFixed(d);

console.log('\n1. Analitik');
{ const f = t => 42.15 * Math.pow(t + 1e-5, -0.517); let s = 0; const n = 20000; for (let i = 0; i < n; i++) s += f(3.7 + (i + 0.5) * 7 / n) * 7 / n;
  ok(near(X.omoriFcLambda(42.15, 1e-5, 0.517, 1, 1.8, 1.8, 3.7, 10.7), s, 1e-5), `Λ_Mc kapalı biçim = sayısal integral (${v(s, 4)})`);
  const L = (p, a, b) => X.omoriFcLambda(10, 0.05, p, 1, 2, 3, a, b);
  ok(near(L(1, 3, 33), L(1 + 1e-6, 3, 33), 1e-5) && near(L(1, 3, 33), Math.log(33.05 / 3.05), 1e-9), 'p = 1: logaritmik sınır, süreklilik');
  ok(near(L(0.52, 3, 4) + L(0.52, 4, 33), L(0.52, 3, 33), 1e-10), 'pencereler toplanabilir');
  ok(near(L(1, 3, 4) / X.omoriFcLambda(10, 0.05, 1, 1, 2, 4, 3, 4), 10, 1e-9), 'b = 1: M≥3 / M≥4 oranı = 10');
  ok(X.omoriFcLambda(10, 0.05, 1, 1, 3.2, 3, 3, 4) === null && X.omoriFcP(null) === null, 'M < Mc → null (aşağı ölçekleme yok)');
  ok(near(X.omoriFcP(1e-12), 1e-12, 1e-20), 'küçük Λ: expm1 doğruluğu'); }

console.log('\n2. Panel regresyonu (Muradiye, Mw 5,7)');
const m = kos(A, T, 1.8, { tNow });
ok(m.r.N === 141 && near(m.r.p, 0.517, 6e-4) && near(m.r.K, 42.15, 0.01) && m.r.c < 1.05e-5, `N = ${m.r.N}, p = ${v(m.r.p, 3)}, K = ${v(m.r.K)}, c = ${m.r.c.toExponential(2)} (ekran görüntüsüyle aynı)`);
ok(m.o.b.kaynak === 'veri' && near(m.o.b.b, 0.91, 0.01), `b diziden: ${v(m.o.b.b)} ± ${v(m.o.b.sb)}`);
for (const s of m.h.satir) console.log(`      ${String(s.dt).padStart(2)} g M≥${s.M}: Λ_MLE ${v(s.lamMLE)} | Λ medyan ${v(s.lam)} [${v(s.lamLo)}–${v(s.lamHi)}] P ${v(s.P)} [${v(s.Plo)}–${v(s.Phi)}] N ${s.nLo}–${s.nHi} | p=1: Λ ${v(s.p1.lam)} P [${v(s.p1.Plo)}–${v(s.p1.Phi)}] N ${s.p1.nLo}–${s.p1.nHi}`);
ok(JSON.stringify(m.h) === JSON.stringify(kos(A, T, 1.8, { tNow }).h), 'tohumlu: aynı girdi → aynı çıktı');

console.log('\n3. c sınırda: uyarı davranışı');
ok(m.h.kapi.duzey === 'dusuk' && m.h.kapi.dusuk.some(x => /c arama sınırında/.test(x)), 'kapı = dusuk; c nedeni yazılı');
ok(m.h.kapi.dusuk.some(x => /büyük artçı \(M 5,3/.test(x)), 'M 5,3 büyük artçı uyarısı');
ok(m.h.kapi.dusuk.some(x => /KS p = 0,046/.test(x)), 'KS p = 0,046: kapı uyarısı');
{ const H = X.omoriFcHtml(m.h, m.o); ok(/DÜŞÜK GÜVEN/.test(H) && !/<b>%/.test(H), 'düşük güvende tek nokta % yok');
  const C = X.omoriFcCumle(m.h, 1, m.o); console.log('      ' + C);
  ok(/^Düşük güvenli, deneysel/.test(C) && /resmî uyarı değildir/.test(C) && /AFAD/.test(C) && !/kesin|doğruluk|%100|NaN|undefined|null/.test(C), 'cümle: düşük güven + resmî uyarı değil; mutlak ifade yok'); }

console.log('\n3b. Yayın metni sınırları');
{ const C = X.omoriFcCumle(m.h, 1, m.o), H = X.omoriFcHtml(m.h, m.o), yok = /^Yayın cümlesi verilmiyor/;
  ok(/nominal %95/.test(C) && /iki modelin/.test(C), 'cümle aralığın düzeyini ve zarfı yazar');
  ok(/M≥3 [^;]*; bu eşik geçmiş dizilerle sınanmadı\)/.test(C) && (C.match(/sınanmadı/g) || []).length === 1, 'cümlede yalnız M≥3 "sınanmadı" etiketli');
  ok((H.match(/M≥3‡/g) || []).length === 3 && !/M≥4‡/.test(H) && /en düşük sınanan M≥3,5/.test(H), 'tabloda M≥3‡ (3 satır), M≥4 etiketsiz');
  for (const d of [7, 30]) { const c = X.omoriFcCumle(m.h, d, m.o); ok(yok.test(c) && !/%\d/.test(c), `${d} gün: cümle ve yüzde yok`); }
  ok([7, 30].every(d => al(m.h, d, 4).uzak) && !al(m.h, 1, 4).uzak, 'T = 3,58 g: 7 ve 30 gün uzak, 24 saat değil');
  const e = kos(A, 0.9, 1.8), c = X.omoriFcCumle(e.h, 1, e.o); ok(e.h.satir.length && al(e.h, 1, 4).uzak && yok.test(c) && /dışdeğerleme/.test(c) && !/%\d/.test(c), `T = 0,9 g (N = ${e.r.N}): 24 saat de uzak → cümle yok`);
  ok(!/<select/.test(H) && !/omoriFcSec/.test(H), 'panelde 7/30 gün cümle seçeneği yok'); }

ok(X.omoriFcYuzde(0.04, 0.3, 5) === '%5 altı – %30' && X.omoriFcYuzde(0.995, 1) === '%99 üzeri' && X.omoriFcYuzde(0.001, 0.004) === '%1 altı', 'yüzde metni: %0 / %100 yazılmaz');

console.log('\n3c. KS ondalığı, kapsama özeti, kontrast');
{ const src = fs.readFileSync(process.argv[2] || path.join(__dirname, '../index.html'), 'utf8'), K = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/omori_fc_kapsama.json')));
  ok(X.omoriKsP(m.r.ks.pvalue) === '= 0.046' && X.omoriKsP(1e-5) === '< 0.001' && (src.match(/omoriKsP\(r\.ks\.pvalue\)/g) || []).length === 2 && !/f\(r\.ks\.pvalue/.test(src), 'KS p: tablo ve uyarı aynı işlev, 3 ondalık');
  const G = JSON.parse(fs.readFileSync(path.join(__dirname, '../analysis/2026-12-23_omori_fc/geriye_donuk.json')));
  ok(JSON.stringify(require('../analysis/2026-12-23_omori_fc/kapsama.js')(G)) === JSON.stringify(K), 'data/omori_fc_kapsama.json sınama çıktısından yeniden üretiliyor');
  const M = X.omoriFcKapsamaMetni(K); console.log('      ' + M);
  ok(K.surum === X.OMORI_FC.surum && Math.min(...K.esikler) === X.OMORI_FC.sinananM, 'özet, hesap sürümü ve sınanan en düşük eşikle uyumlu');
  ok([K.dizi.degerlendirilen + ' dizi', `${K.dizi.uyum} diziden ${K.dizi.engellenen} dizi`, `%${Math.round(100 * K.hepsi.serbest.oran)} [${Math.round(100 * K.hepsi.serbest.ga[0])}–`].every(x => M.includes(x)) && !/NaN|undefined/.test(M), 'metin: dizi sayısı, engellenen dizi, güven aralığı');
  ok(X.omoriFcKapsamaMetni({ ...K, dizi: { ...K.dizi, degerlendirilen: 99 } }).includes('99 dizi'), 'metin JSON ile değişir');
  ok([null, { ...K, surum: 'eski' }].every(k => !/%\d/.test(X.omoriFcKapsamaMetni(k))), 'dosya yoksa ya da sürüm farklıysa oran yazılmaz');
  const fc = src.slice(src.indexOf('/* OMORI-FC-BASLA */'), src.indexOf('/* OMORI-FC-BITIR */')); ok(!/%(80|87|89|91)\b/.test(fc) && !/37 dizi/.test(fc), 'kodda elle yazılı kapsama oranı yok');
  // WCAG 2.x göreli parlaklık; zemin rgba(10,14,21,.97), haritanın en kötü durumu beyaz
  const par = c => c.map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const renk = ['Yukarıdaki uyum tablosu', 'Yöntem: n(t) = K/(t+c)^p, Ogata'].map(a => (src.slice(0, src.indexOf('">' + a)).match(/color:#([0-9a-f]{6})[^<]*$/) || [])[1]);
  const kon = renk.map(h => { const y = par([0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16))); return Math.min(...[0, 255].map(u => (y + 0.05) / (par([10, 14, 21].map(z => 0.97 * z + 0.03 * u)) + 0.05))); });
  ok(kon.every(k => k >= 4.5), `açıklama metinleri kontrastı ≥ 4,5:1 (${kon.map(k => k.toFixed(2)).join(', ')})`); }

console.log('\n4. p ≈ 0,52 ve p = 1,0');
{ const o = [1, 7, 30].map(d => { const s = al(m.h, d, 3); return s.lamMLE / s.p1.lam; });
  ok(o[0] < o[1] && o[1] < o[2], `Λ(p=0,517)/Λ(p=1) pencereyle büyür: ${o.map(x => v(x)).join(' → ')}`); }

console.log('\n5. b duyarlılığı (M≥4 ve M≥3, 7 gün)');
{ const R = [0.8, 0.9, 1.0, 1.1, 1.2].map(b => { const h = kos(A, T, 1.8, { tNow, b }).h; return { b, l4: al(h, 7, 4).lamMLE, P4: al(h, 7, 4).P, l3: al(h, 7, 3).lamMLE, P3: al(h, 7, 3).P }; });
  R.forEach(r => console.log(`      b = ${v(r.b, 1)}: Λ(M≥4) ${v(r.l4)}, P ${v(r.P4)} | Λ(M≥3) ${v(r.l3)}, P ${v(r.P3)}`));
  ok(near(R[0].l4 / R[4].l4, Math.pow(10, 0.4 * 2.2), 1e-6), 'Λ(M≥4) oranı = 10^(Δb·(4 − Mc))'); ok(R.every((r, i) => !i || r.P4 < R[i - 1].P4), 'P(M≥4) b ile azalır');
  ok(/elle girildi/.test(X.omoriFcHtml(...(z => [z.h, z.o])(kos(A, T, 1.8, { b: 1 })))), 'elle b etiketli'); }

console.log('\n6. Kalite kapısı');
{ const z = kos(A.slice(0, 40), 0.5, 1.8); ok(z.h.kapi.duzey === 'blok' && !z.h.satir.length && /^Yayın cümlesi verilmiyor: bu dizi için olasılık hesaplanmadı/.test(X.omoriFcCumle(z.h, 1, z.o)), `N = ${z.r.N} < 30 → sayı yok`);
  const y = kos(A.concat({ t: 2, m: 5.9 }), T, 1.8); ok(y.h.kapi.duzey === 'blok' && /ana şoktan büyük/.test(y.h.kapi.blok[0]), 'ana şoktan büyük olay → blok');
  const g = kos(A, T, 1.8, { tNow: T + 1 }); ok(g.h.kapi.dusuk.some(x => /gün geride/.test(x)), 'eski katalog → düşük güven');
  const k = kos(A, T, 2.4); ok(k.r.N < 50 && k.o.b.kaynak === 'varsayım' && /1,00 varsayıldı — belirsiz/.test(X.omoriFcHtml(k.h, k.o)), `N = ${k.r.N}: b = 1,00 varsayıldı etiketi`);
  const u = kos(A.map(e => ({ t: e.t, m: e.m + 1.5 })), T, 3.3, { Mana: 7.5 }); ok(al(u.h, 1, 3).yok && !al(u.h, 1, 4).yok, 'Mc = 3,3: M≥3 satırı boş, M≥4 var'); }

console.log('\n7. Sentetik kapsama (gerçek model Omori–Utsu + G–R: K = 60, c = 0,05, p = 1,1, b = 1, Mc = 2, T = 5 g)');
{ X.OMORI_FC.B = 800; const rnd = X.mulberry32(42), n = 100, I = (a, b) => X.omoriIntegral(0.05, 1.1, a, b), son = {}; let kos0 = 0;
  const uret = (a, b) => { const k = X.poissonSample(60 * I(a, b), rnd), c = 0.05, q = -0.1; return Array.from({ length: k }, () => { const u = rnd() * I(a, b); return { t: Math.pow(Math.pow(a + c, q) + u * q, 1 / q) - c, m: 2 + Math.floor((-Math.log10(1 - rnd())) / 0.1) * 0.1 }; }); };
  for (let i = 0; i < n; i++) { const G = uret(1e-6, 5), D = uret(5, 35), z = kos(G, 5, 2, { Mana: 7 }); if (z.h.kapi.duzey === 'kosullu') kos0++;
    for (const s of z.h.satir) { const g = D.filter(e => e.t <= 5 + s.dt && e.m >= s.M - 1e-9).length, k = `${s.dt}/${s.M}`; (son[k] = son[k] || [0, 0])[1]++; if (g >= s.nLo && g <= s.nHi) son[k][0]++; } }
  const c = Object.entries(son).map(([k, [a, b]]) => [k, a / b]); console.log('      kapsama: ' + c.map(([k, x]) => `${k} %${v(100 * x, 1)}`).join(', ') + ` | kapı 'kosullu': ${kos0}/${n}`);
  ok(c.every(([, x]) => x >= 0.90), 'model doğruyken nominal %95 sayı aralığı ≥ %90 kapsar (kesikli sayım: hafif tutucu)'); }

console.log(`\n${pass} geçti, ${fail} kaldı`); process.exit(fail ? 1 : 0);
