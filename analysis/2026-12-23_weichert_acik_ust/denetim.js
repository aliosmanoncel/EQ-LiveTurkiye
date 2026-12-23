// #253 uygulama denetimi: sitenin kendi fonksiyonları (index.html'den okunur). Gerçek b = 1.
//   dönüşümsüz: grAcikUst sınıflarıyla fit, GR_UYUM_UST'a uzatılmış sınıflarla uyum testi · MD → ML: csDonemSinif().classes(null, null[, GR_UYUM_UST])
// Kullanım (depo kökünde): node analysis/2026-12-23_weichert_acik_ust/denetim.js [katalog=2000] [uyum kataloğu=1000]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), src = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const fn = n => { const i = src.indexOf('\nfunction ' + n + '('); if (i < 0) throw new Error(n); const j = src.slice(i + 1).search(/\n(?=[^\s}])/); return src.slice(i + 1, i + 2 + j); }, cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const c = {}; vm.createContext(c); vm.runInContext('const MC_DM=0.1, CS_YEAR_MS=365.25*864e5;' + fn('csDonemSinif') + fn('csObsYears') + cut('// Genişlikli sınıfın (c.w)', '// ── Fit aralığı [M_min, M_max)') + src.match(/^const GR_QC = [^\n]*$/m)[0] + '\n' + cut('// PRNG: mulberry32', '// p_boot gösterimi') + fn('grGofPoisson') + ';globalThis.X={sinif:csDonemSinif,yil:csObsYears,acik:grAcikUst,fit:weichertFit,gof:grGofPoisson,ps:poissonSample,Y:CS_YEAR_MS,ust:GR_UYUM_UST};', c); const X = c.X;
let u = 25310; const R = () => { u = (u + 0x6D2B79F5) | 0; let t = Math.imul(u ^ u >>> 15, 1 | u); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const TEK = +process.argv[2] || 2000, UY = +process.argv[3] || 1000, T = [], ort = a => a.reduce((x, y) => x + y, 0) / a.length, r4 = x => +x.toFixed(4);
const topla = (ad, N, yap) => { const Y = []; for (let i = 0; i < TEK; i++) { const { C, U, l } = yap(), f = X.fit(C); Y.push({ b: f.b, s: f.sigma, l: f.rate0 / l(C), p: i < UY ? X.gof(U, f, { B: 199, seed: 100 + i, fit: C }).pBoot : null }); }
  const B = Y.map(q => q.b), m = ort(B), sd = Math.sqrt(B.reduce((a, q) => a + (q - m) ** 2, 0) / (TEK - 1)), P = Y.filter(q => q.p !== null).map(q => q.p < 0.05 ? 1 : 0), o = ort(P);
  T.push({ senaryo: ad, N, b: r4(m), se: r4(sd / Math.sqrt(TEK)), N_duzeltmeli: r4(m * (N - 1) / N), sigma_orani: r4(ort(Y.map(q => q.s)) / sd), kapsama_95: r4(ort(Y.map(q => Math.abs(q.b - 1) <= 1.96 * q.s ? 1 : 0))), lambda_orani: r4(ort(Y.map(q => q.l))), uyum_ret: r4(o), ret_se: r4(Math.sqrt(o * (1 - o) / P.length)) }); };
const kur = P => { let t = 0; return P.map(p => ({ t0: t, t1: (t += p.T * X.Y), mc: p.mc, dm: p.dm })); };
for (const [ad, P] of [['dönüşümsüz, tek basamak', [{ T: 15, mc: 2.4 }]], ['dönüşümsüz, iki basamak', [{ T: 7, mc: 2.9 }, { T: 8, mc: 2.2 }]]]) for (const N of [50, 100, 300, 3000]) {
  const per = kur(P), g = m => Math.pow(10, -(m - 0.05)), A = N / P.reduce((a, p) => a + p.T * g(p.mc), 0), yil = m => X.yil(m, per);
  topla(ad, N, () => { const n = {}; for (const p of P) { const q = X.ps(A * g(p.mc) * p.T, R); for (let j = 0; j < q; j++) { const k = Math.round(p.mc * 10) + Math.floor(-Math.log10(1 - R()) / 0.1); n[k] = (n[k] || 0) + 1; } }
    const K = Object.keys(n).map(Number), C = []; for (let k = Math.min(...K); k <= Math.max(...K); k++) { const m = +(k * 0.1).toFixed(2), t = yil(m); if (t > 0) C.push({ m: m + 0.05, lo: m, n: n[k] || 0, T: t }); }
    return { C: X.acik(C, 0.1, yil), U: X.acik(C, 0.1, yil, X.ust), l: L => A * g(Math.min(...L.map(q => q.lo))) }; }); }
const ML = { f: m => 0.93 * m + 0.29, g: w => (w - 0.29) / 0.93, dm: 0.093 }, MD = { f: m => ML.f(1.0313 * m - 0.7677), g: w => (ML.g(w) + 0.7677) / 1.0313, dm: 0.0959109 };
for (const gecis of [true, false]) for (const N of [300, 3000]) { const r = [MD, ML], per = kur([{ T: 7, mc: MD.f(2.9), dm: MD.dm }, { T: 8, mc: ML.f(2.2), dm: ML.dm }]), A = N / per.reduce((a, p) => a + (p.t1 - p.t0) / X.Y * Math.pow(10, -(p.mc - p.dm / 2)), 0);
  topla(`MD → ML${gecis ? '' : ', Md 3,95 geçişi yok'}`, N, () => { const I = []; per.forEach((q, i) => { const a0 = q.mc - q.dm / 2 - (i ? 0 : 0.3), n = X.ps(A * Math.pow(10, -a0) * (q.t1 - q.t0) / X.Y, R);
      for (let j = 0; j < n; j++) { const w = a0 - Math.log10(1 - R()), o = gecis && r[i].g(w) >= 3.95 ? ML : r[i], m = q.mc + q.dm * Math.round((o.f(Math.round(o.g(w) * 10) / 10) - q.mc) / q.dm); if (m >= q.mc - 1e-6) I.push({ m, mc: q.mc, dm: q.dm, t: q.t0 + (j + 0.5) / n * (q.t1 - q.t0) }); } });
    const d = X.sinif({ kept: I, periods: per }, 0.1); return { C: d.classes(null, null), U: d.classes(null, null, X.ust), l: () => A * Math.pow(10, -(per[1].mc - per[1].dm / 2)) }; }); }
console.table(T); fs.writeFileSync(path.join(__dirname, 'denetim.json'), JSON.stringify({ katalog: TEK, uyum_katalog: UY, B: 199, ust: X.ust, tablo: T }, null, 1));
