// #253: dönüşümsüz Weichert'te az olay sapması (adım 1–3) ve MD → ML uyum testi reddi (adım 4). Site kodu yalnız okunur.
// Fonksiyonlar index.html'den alınır (weichertFit, grGofPoisson, csDonemSinif, csObsYears).
//   bugun: gözlenen en büyük olayda biten 0,1'lik sınıflar (renderGutenbergRichterCS > classesTo, Mx ve fit aralığı boş)
//   acik : aynı sınıflar + gözlenen en büyük sınıfın üstünde n = 0 olan açık sınıf (w = ∞; #257'deki yöntem)
// Kullanım (depo kökünde):
//   node olc.js sapma <N> <tekrar> <uyum tekrarı> <çıktı.json>      adım 1–3, tek N, b = 0,8/1,0/1,2 × tek/iki basamak
//   node olc.js ust <N> <tekrar> <çıktı.json>                     ek: b = 1, uyum testi reddi; bugun / acik / sabit (açık sınıf veriden bağımsız M ≥ 7'de başlar)
//   node olc.js gecis <kol> <tekrar> <çıktı.json>                   adım 4, MD → ML, N = 3000
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const fn = n => { const i = src.indexOf('\nfunction ' + n + '('); if (i < 0) throw new Error(n); const j = src.slice(i + 1).search(/\n(?=[^\s}])/); return src.slice(i + 1, i + 2 + j); };
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const c = {}; vm.createContext(c);
vm.runInContext('const MC_DM=0.1, CS_YEAR_MS=365.25*864e5;' + fn('csDonemSinif') + fn('csObsYears') + cut('// Genişlikli sınıfın (c.w)', '// ── Fit aralığı [M_min, M_max)')
  + src.match(/^const GR_QC = [^\n]*$/m)[0] + '\n' + cut('// PRNG: mulberry32', '// p_boot gösterimi') + fn('grGofPoisson')
  + ';globalThis.X={sinif:csDonemSinif,yil:csObsYears,fit:weichertFit,gof:grGofPoisson,ps:poissonSample,Y:CS_YEAR_MS};', c);
const X = c.X, DM = 0.1, B_UYUM = 199;
const rng = s => { let u = s | 0; return () => { u = (u + 0x6D2B79F5) | 0; let t = Math.imul(u ^ u >>> 15, 1 | u); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const ort = a => a.reduce((x, y) => x + y, 0) / a.length, sd = a => { const m = ort(a); return Math.sqrt(a.reduce((x, z) => x + (z - m) ** 2, 0) / (a.length - 1)); }, r4 = x => +x.toFixed(4);
const [, , is, ...arg] = process.argv;

if (is === 'sapma' || is === 'ust') {
  const UST = is === 'ust', N = +arg[0], TEK = +arg[1], UY = UST ? TEK : +arg[2], S = { 'tek basamak (Mc 2,4)': [{ T: 15, k: 24 }], 'iki basamak (Mc 2,9 → 2,2)': [{ T: 7, k: 29 }, { T: 8, k: 22 }] }, tablo = [];
  Object.keys(S).forEach((s, is) => [0.8, 1, 1.2].forEach((b, ib) => { if (UST && b !== 1) return;
    const P = S[s], R = rng(253000 + N * 10 + is * 3 + ib); let t = 0;
    const per = P.map(p => ({ t0: t, t1: (t += p.T * X.Y), mc: p.k / 10 }));
    // Katalog büyüklüğü 0,1'e yuvarlanmış gerçek büyüklüktür: M_kat ≥ Mc ⇔ M ≥ Mc − 0,05
    const oran = m => Math.pow(10, -b * (m - DM / 2)), A = N / P.reduce((a, p) => a + p.T * oran(p.k / 10), 0), k0 = Math.min(...P.map(p => p.k));
    const Y = { bugun: [], acik: [], ...(UST ? { sabit: [] } : {}) };
    let bos = 0;
    for (let i = 0; i < TEK; i++) {
      const n = {};
      for (const p of P) { const q = X.ps(A * oran(p.k / 10) * p.T, R); for (let j = 0; j < q; j++) { const k = p.k + Math.floor(-Math.log10(1 - R()) / (b * DM)); n[k] = (n[k] || 0) + 1; } }
      const K = Object.keys(n).map(Number), a = Math.min(...K), z = Math.max(...K), C = []; if (a > k0) bos++;
      for (let k = a; k <= z; k++) { const m = +(k * DM).toFixed(2), T = X.yil(m, per); if (T > 0) C.push({ m: m + DM / 2, lo: m, n: n[k] || 0, T }); }
      const u = +((z + 1) * DM).toFixed(2), D = C.map(q => ({ ...q, w: DM })).concat([{ lo: u, w: Infinity, m: u + DM / 2, n: 0, T: X.yil(u, per) }]);
      const E = []; if (UST) { for (let k = a; k < Math.max(70, z + 1); k++) { const m = +(k * DM).toFixed(2); E.push({ lo: m, w: DM, m: m + DM / 2, n: n[k] || 0, T: X.yil(m, per) }); } const v = +(Math.max(70, z + 1) * DM).toFixed(2); E.push({ lo: v, w: Infinity, m: v, n: 0, T: X.yil(v, per) }); }
      for (const [ad, L] of [['bugun', C], ['acik', D], ...(UST ? [['sabit', E]] : [])]) { const f = X.fit(L); if (!f) { Y[ad].push(null); continue; }
        Y[ad].push({ b: f.b, s: f.sigma, l: f.rate0 / (A * oran(a / 10)), p: i < UY ? X.gof(L, f, { B: B_UYUM, seed: 9000 + i }).pBoot : null }); }
    }
    for (const ad in Y) { const G = Y[ad].filter(Boolean), Bb = G.map(q => q.b), pp = G.filter(q => q.p !== null).map(q => q.p);
      tablo.push({ basamak: s, N, b, yol: ad, katalog: G.length, kurulamayan: TEK - G.length, alt_sinif_bos: bos, b_ort: r4(ort(Bb)), b_oran: r4(ort(Bb) / b), b_oran_se: r4(sd(Bb) / b / Math.sqrt(G.length)), oran_N_duzeltmeli: r4(ort(Bb) / b * (N - 1) / N), rmse: r4(Math.sqrt(ort(Bb.map(q => (q - b) ** 2)))),
        sigma_orani: r4(ort(G.map(q => q.s)) / sd(Bb)), kapsama_95: r4(ort(G.map(q => Math.abs(q.b - b) <= 1.96 * q.s ? 1 : 0))), lambda_orani: r4(ort(G.map(q => q.l))), lambda_se: r4(sd(G.map(q => q.l)) / Math.sqrt(G.length)), uyum_katalog: pp.length, uyum_ret: pp.length ? r4(ort(pp.map(q => q < 0.05 ? 1 : 0))) : null }); }
  }));
  fs.writeFileSync(UST ? arg[2] : arg[3], JSON.stringify(tablo, null, 1));
} else if (is === 'gecis') {
  // MD dönemi (7 yıl, Mc Md 2,9) → ML dönemi (8 yıl, Mc ML 2,2); analysis/2026-12-23_weichert_sinif/denetim.js düzeneği.
  //   bugun     : Md ≥ 3,95 karşılığı ML olur ve MD ızgarasına yuvarlanır (raporda %17)
  //   gecissiz  : bütün MD dönemi Md
  //   ml_izgara : geçişin üstündeki ML olayları kendi ML sınıflarında (MD sınıfları geçişte biter)
  //   sabit_ust : bugun + sınıf üst sınırı veriden bağımsız (M ≈ 7'ye dek, üstü açık)
  //   gecissiz_sabit: ikisi birlikte
  const kol = arg[0], TEK = +arg[1], N = 3000;
  const ML = { f: m => 0.93 * m + 0.29, g: w => (w - 0.29) / 0.93, dm: 0.093 }, MD = { f: m => ML.f(1.0313 * m - 0.7677), g: w => (ML.g(w) + 0.7677) / 1.0313, dm: 0.0959109 };
  const gecis = !kol.startsWith('gecissiz'), sabit = kol.endsWith('sabit') || kol === 'sabit_ust';
  const P = [{ T: 7, r: MD, mc: 2.9 }, { T: 8, r: ML, mc: 2.2 }]; let t = 0;
  const per = P.map(p => ({ t0: t, t1: (t += p.T * X.Y), mc: p.r.f(p.mc), dm: p.r.dm })), A = N / P.reduce((a, p, i) => a + p.T * Math.pow(10, -(per[i].mc - per[i].dm / 2)), 0);
  const R = rng(2412), wG = MD.f(3.95), h = MD.dm / 2, Y = [], top = {}, bek = {};
  for (let i = 0; i < TEK; i++) {
    const I = [], mlE = [];
    P.forEach((p, ip) => { const q = per[ip], a0 = q.mc - q.dm / 2 - (ip ? 0 : 0.3), n = X.ps(A * Math.pow(10, -a0) * p.T, R);
      for (let j = 0; j < n; j++) { const w = a0 - Math.log10(1 - R()), T = q.t0 + (j + 0.5) / n * (q.t1 - q.t0), ml = p.r === ML || (gecis && w >= wG); let m = ml ? ML.f(Math.round(ML.g(w) * 10) / 10) : MD.f(Math.round(MD.g(w) * 10) / 10);
        if (kol === 'ml_izgara' && ml && p.r === MD) { mlE.push(Math.round(ML.g(w) * 10)); continue; }
        m = q.mc + q.dm * Math.round((m - q.mc) / q.dm); if (m >= q.mc - 1e-6) I.push({ m, mc: q.mc, dm: q.dm, t: T }); } });
    let C = X.sinif({ kept: I, periods: per }, 0.1).classes(null, null);
    if (kol === 'ml_izgara') {   // MD dönemi: [Mc, geçiş) MD sınıfları; sonra [geçiş, ML 3,35), [ML 3,35, 3,45), …, açık. lo'lar MD döneminin ΔM/2 kaymasıyla
      const T0 = P[0].T, md = [], k1 = Math.round((MD.g(wG) - 2.9 - 0.05) * 10); const say = {}; I.filter(e => e.t < per[0].t1).forEach(e => { const k = Math.round((e.m - per[0].mc) / MD.dm); say[k] = (say[k] || 0) + 1; });
      for (let k = 0; k <= k1; k++) md.push({ lo: per[0].mc + k * MD.dm, w: MD.dm, n: say[k] || 0, T: T0 });
      const nE = {}; mlE.forEach(k => { nE[k] = (nE[k] || 0) + 1; }); const kA = Math.round(ML.g(wG) * 10), kZ = mlE.length ? Math.max(...mlE) : kA; let lo = wG + h;
      for (let k = kA; k <= kZ; k++) { const ust = ML.f((k + 0.5) / 10) + h; md.push({ lo, w: ust - lo, n: nE[k] || 0, T: T0 }); lo = ust; } md.push({ lo, w: Infinity, n: 0, T: T0 });
      const ml = C.filter(q => Math.abs(q.T - P[1].T) < 1e-6); C = md.map(q => ({ ...q, m: q.lo + (q.w === Infinity ? 0.05 : q.w / 2) })).concat(ml);
    }
    if (sabit) { const Z = []; per.forEach((p, ip) => { const L = C.filter(q => Math.abs(q.T - P[ip].T) < 1e-6 && q.w !== Infinity); for (let k = 0; k < Math.round((7 - p.mc) / p.dm); k++) Z.push({ lo: p.mc + k * p.dm, w: p.dm, m: p.mc + (k + 0.5) * p.dm, n: L[k] ? L[k].n : 0, T: P[ip].T }); const u = p.mc + Math.round((7 - p.mc) / p.dm) * p.dm; Z.push({ lo: u, w: Infinity, m: u, n: L.slice(Math.round((7 - p.mc) / p.dm)).reduce((a, q) => a + q.n, 0), T: P[ip].T }); }); C = Z; }
    const f = X.fit(C); Y.push({ b: f.b, s: f.sigma, p: X.gof(C, f, { B: B_UYUM, seed: 5000 + i }).pBoot });
    if (kol !== 'ml_izgara') C.filter(q => Math.abs(q.T - 7) < 1e-6 && q.w !== Infinity).slice(0, 25).forEach((q, k) => { top[k] = (top[k] || 0) + q.n / TEK; bek[k] = A * 7 * (Math.pow(10, -(q.lo - h)) - Math.pow(10, -(q.lo + q.w - h))); });
  }
  const p = Y.map(q => q.p < 0.05 ? 1 : 0), o = ort(p), e = Math.sqrt(o * (1 - o) / TEK);
  fs.writeFileSync(arg[2], JSON.stringify({ kol, N, katalog: TEK, uyum_ret: r4(o), ret_se: r4(e), b: r4(ort(Y.map(q => q.b))), kapsama_95: r4(ort(Y.map(q => Math.abs(q.b - 1) <= 1.96 * q.s ? 1 : 0))),
    md_siniflari: Object.keys(top).map(k => ({ Md: r4(2.9 + k / 10), Mw: r4(per[0].mc + k * MD.dm), ortalama_n: r4(top[k]), gercek_beklenen: r4(bek[k]), oran: r4(top[k] / bek[k]) })) }, null, 1));
} else throw new Error('kullanım: sapma | gecis');
