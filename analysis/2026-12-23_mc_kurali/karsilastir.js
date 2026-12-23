// #242: karışık MD + ML döneminde Mc_Mw kuralı karşılaştırması. BÜTÜN KATALOGLAR YAPAY; gerçek b (Mw ölçeğinde) = 1.
// Hesap fonksiyonları index.html'den okunur (scripts/test_donem_karisim.js kurulumu); dönüşüm: combined_dispatch_md (KOERI Md zinciri + ML bağıntısı).
// Üretim: Mw ~ üstel (b = 1, Mw ≥ 1); olay türü senaryoya göre MD ya da ML; kaynak büyüklüğü = ters bağıntı + N(0, sg), 0,1'e yuvarlanır;
//   algılama kaynak ölçeğinde lojistik (mu, sd = 0,2). Sonra sitedeki gibi: Mc kaynak ölçeğinde (maks. eğrilik + 0,2) → Mw'ye taşıma → b (Aki, ΔM düzeltmeli).
//   Md ≥ 4,0 dönüştürülmediği için (#199) bu olaylara ML verilir: gerçek katalogda da büyük olaylar çoğunlukla ML/mb'dir. Etkisi F senaryosunda ayrıca ölçülür.
// Kurallar: cogunluk (bugünkü varsayılan) · enyuksek (K3) · endusuk · turbasi (her olay kendi türünün taşınmış Mc'siyle; csAkiB ile aynı kestirici).
//   Son üçü yalnız ikinci bağıntının payı ≥ %10 iken çoğunluktan ayrılır; karşılaştırma YALNIZ kuralların devreye girdiği kataloglarda yapılır.
// Kullanım: node analysis/2026-12-23_mc_kurali/karsilastir.js [tekrar=400]
'use strict';
const fs = require('fs'), path = require('path'), kok = path.join(__dirname, '..', '..');
let t = fs.readFileSync(path.join(kok, 'scripts', 'test_donem_karisim.js'), 'utf8').replace(/__dirname/g, JSON.stringify(path.join(kok, 'scripts'))).replace("process.argv[2] ||", '');
const X = new Function('require', 'process', 'console', t.slice(t.indexOf("const fs ="), t.indexOf('let u = 1713')) + '; return X;')(require, process, console);
const TEKRAR = +process.argv[2] || 400, MOD = 'combined_dispatch_md'; X.mod(MOD);
let u = 242; const R = () => { u = (u + 0x6D2B79F5) | 0; let t = Math.imul(u ^ u >>> 15, 1 | u); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const G = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
const mlTers = w => (w - 0.29) / 0.93, mdTers = w => (mlTers(w) + 0.7677) / 1.0313;
let MU = 3.0;   // algılama ortası (kaynak ölçeği). 3,0: Mc_Mw bütün ham kalan olayların üstünde. 2,6: Md < 2,39 olayları (bağıntı aralığı dışı, ham kalır) Mc_Mw'yi aşabilir
const S = {   // q: ML'nin toplumdaki payı; mu: algılama ortası (kaynak ölçeği)
  A_dogru: { ad: 'Bağıntılar doğru, tür büyüklükten bağımsız', ml: q => () => q, md: mdTers },
  B_tur: { ad: 'Bağıntılar doğru, ML payı büyüklükle artar', ml: q => w => q + (1 - q) / (1 + Math.exp(-(w - (MU + 0.7)) / 0.15)), md: mdTers },
  C_gurultu: { ad: 'A + büyüklük hatası (σ = 0,2)', ml: q => () => q, md: mdTers, sg: 0.2 },
  D_kaymis: { ad: 'MD aslında ML ile aynı ölçek (zincir MD\'yi 0,6 düşük taşır)', ml: q => () => q, md: mlTers },
  F_md4: { ad: 'A + Md ≥ 4,0 olayları MD kalır (site bunları ham bırakır, #199)', ml: q => () => q, md: mdTers, mdBuyuk: true },
  E_sikisik: { ad: 'MD ölçeği sıkışık (kaynak MD b\'si 2,5), ML payı büyüklükle artar', ml: q => w => q + (1 - q) / (1 + Math.exp(-(w - (MU + 0.7)) / 0.15)), md: w => { const p = MU - 0.4; return mdTers(p) + 0.4 * (w - p); } } };
const katalog = (s, q, N) => { const f = S[s], pml = f.ml(q), o = []; const muD = MU, muL = MU;
  while (o.length < N) { const w = 1 - Math.log10(1 - R()), ml = R() < pml(w) || (!f.mdBuyuk && f.md(w) >= 3.95), m = (ml ? mlTers(w) : f.md(w)) + (f.sg ? f.sg * G() : 0); if (m > 6 || R() > 1 / (1 + Math.exp(-1.7 * (m - (ml ? muL : muD)) / 0.2))) continue;
    o.push({ mtype: ml ? 'ml' : 'md', mag: Math.round(m * 10) / 10, lat: 39, lon: 30, dep: 10, time: new Date(1.3e12 + o.length * 1000) }); } return o; };
// TOL: bGridRound 6 haneye yuvarlar; MD zincirinde Mc 7 ondalıklıdır. 1e-9 ile Mc sınıfının tamamı düşebilir (site hatası); 1e-6 bunu önler.
// Hatalı davranışın çıktısı: sonuc_yuvarlama_hatali.json (TOL = 1e-9).
const TOL = 1e-6;
const b1 = (L, mc, dm) => { const g = X.grid(L, [{ t: 0, mc, dm }]).list.map(e => ({ m: e.mw ?? e.mag, mc, dm })).filter(e => e.m >= mc - TOL); return [X.aki(g), g.length]; };
const med = a => { const s = a.slice().sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const T = [], taban = {}, KAYIT = [];   // KAYIT: yalnız iki kuralın Mc'si farklı kataloglar
for (const mu of [3.0, 2.6]) { MU = mu; for (const s of Object.keys(S)) for (const N of [300, 2000]) for (const q of [0.3, 0.5, 0.7, 0.85]) {
  const o = { cogunluk: [], enyuksek: [], endusuk: [], turbasi: [], site: [] }, n = { cogunluk: [], enyuksek: [], endusuk: [], turbasi: [], site: [] }; let k = 0, pay = 0, ayri = 0;
  for (let i = 0; i < TEKRAR; i++) { const L = X.app(katalog(s, q, N), MOD).list, sc = X.sc(L), kr = X.scD(L).karisik; if (!kr) continue; const v = sc.bag.slice().sort((a, b) => b.n - a.n)[0], h = { ...kr.bag.filter(z => z.dm > 0).sort((a, b) => b.mc - a.mc || b.dm - a.dm)[0], karisik: kr };   // kurallar burada tanımlı; sitenin kuralı ayrı sütun: site
    k++; pay += h.karisik.pay2;
    const bag = h.karisik.bag, d = bag.slice().sort((a, b) => a.mc - b.mc || a.dm - b.dm)[0], tb = {}; bag.forEach(z => z.tur.split('/').forEach(y => { tb[y] = z; })); if (h.mc > v.mc + 1e-9) ayri++;
    const TB = L.map(e => { const z = tb[e.mtype.toUpperCase()]; return z ? { m: e.mw ?? e.mag, mc: z.mc, dm: z.dm } : null; }).filter(e => e && e.m >= e.mc - 1e-9);
    const r = { cogunluk: b1(L, v.mc, v.dm), enyuksek: b1(L, h.mc, h.dm), endusuk: b1(L, d.mc, d.dm), turbasi: [X.aki(TB), TB.length], site: b1(L, sc.mc, sc.dm) };
    if (Object.values(r).some(z => z[0] === null || z[1] < 50)) { k--; pay -= h.karisik.pay2; if (h.mc > v.mc + 1e-9) ayri--; continue; }
    if (h.mc > v.mc + 1e-9) KAYIT.push([mu, s, N, h.karisik.pay2, r.cogunluk[0], r.enyuksek[0], r.enyuksek[1] / r.cogunluk[1]]);
    for (const z in r) { o[z].push(r[z][0]); n[z].push(r[z][1]); } }
  const st = { senaryo: s, N, q, k, pay2: k ? pay / k : null, ayri: k ? ayri / k : null }; if (k >= 30) for (const z in o) { st[z] = { b: med(o[z]), rmse: Math.sqrt(o[z].reduce((a, x) => a + (x - 1) ** 2, 0) / k), n: med(n[z]) }; } T.push({ mu, ...st }); }
  // Tek türlü kataloglar: yöntemin kendi yanlılığı (karşılaştırma tabanı)
  S.T = { ad: 'taban', ml: q => () => q, md: mdTers }; for (const N of [300, 2000]) for (const q of [0, 1]) { const a = []; for (let i = 0; i < TEKRAR; i++) { const L = X.app(katalog('T', q, N), MOD).list, v = X.sc(L); a.push(b1(L, v.mc, v.dm)[0]); } taban[`${q ? 'ML' : 'MD'} mu=${mu} N=${N}`] = med(a); } delete S.T; }
const f = (x, d = 2) => x === undefined || x === null ? '—' : x.toFixed(d);
console.log('taban (tek tür) b:', JSON.stringify(taban));
for (const mu of [3.0, 2.6]) for (const s in S) { console.log('\nmu ' + mu + ' ' + s + ': ' + S[s].ad); console.table(T.filter(r => r.senaryo === s && r.mu === mu).map(r => ({ N: r.N, q: r.q, kat: r.k, ikinciPay: f(r.pay2), 'Mc farklı': f(r.ayri), ...Object.fromEntries(['cogunluk', 'enyuksek', 'endusuk', 'turbasi'].map(z => [z + ' b/rmse/n', r[z] ? `${f(r[z].b)} / ${f(r[z].rmse)} / ${r[z].n}` : '—'])) }))); }
// Eşik: ikinci bağıntının payına göre (katalog düzeyinde), senaryolar ayrı
const DIL = [[0.10, 0.15], [0.15, 0.20], [0.20, 0.30], [0.30, 0.501]], rm = a => Math.sqrt(a.reduce((x, y) => x + (y - 1) ** 2, 0) / a.length), E = [];
for (const mu of [3.0, 2.6]) for (const s in S) for (const N of [300, 2000]) for (const [a, b] of DIL) { const K = KAYIT.filter(q => q[0] === mu && q[1] === s && q[2] === N && q[3] >= a && q[3] < b); if (K.length < 30) continue;
  E.push({ mu, senaryo: s, N, pay: `${a}-${b > 0.5 ? 0.5 : b}`, kat: K.length, b_cogunluk: +med(K.map(q => q[4])).toFixed(3), b_enyuksek: +med(K.map(q => q[5])).toFixed(3), rmse_cogunluk: +rm(K.map(q => q[4])).toFixed(3), rmse_enyuksek: +rm(K.map(q => q[5])).toFixed(3), kalan_olay: +med(K.map(q => q[6])).toFixed(2) }); }
console.log('\neşik özeti'); console.table(E);
fs.writeFileSync(path.join(__dirname, 'sonuc.json'), JSON.stringify({ tekrar: TEKRAR, tohum: 242, gercek_b: 1, taban, esik: E, senaryolar: Object.fromEntries(Object.entries(S).map(([k, v]) => [k, v.ad])), tablo: T }, null, 1));
