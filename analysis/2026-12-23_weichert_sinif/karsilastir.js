// #241: dönüştürülmüş büyüklüklerde Weichert (1980) sınıf genişliği. Gerçek b = 1 (Mw). Karşılaştırılan sınıflar:
//   bugun  : 0,1'lik Mw sınıfları (sitenin #241 öncesi yolu; csSinifItems'ın o günkü kopyası + index.html'deki weichertFit)
//   hizali : bütün dönemler tek ΔM'ye (son dönemin ΔM'si) hizalı; dönemlerin ΔM'si aynıysa tamdır
//   donem  : her dönem kendi (Mc, ΔM) sınıflarıyla. p_ij ∝ T_i·[e^{-β·lo} − e^{-β(lo+ΔM_i)}]; ortak β, ortak hız. ΔM'ler eşitse Weichert'e özdeştir.
// Kullanım (depo kökünde): node analysis/2026-12-23_weichert_sinif/karsilastir.js [tekrar=400]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), src = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
const fn = n => { const i = src.indexOf('\nfunction ' + n + '('), j = src.slice(i + 1).search(/\n(?=[^\s}])/); return src.slice(i + 1, i + 2 + j); };
const c = {}; vm.createContext(c); vm.runInContext(fn('weichertFit') + `function csSinifItems(items, DM) { return items.some(it => it.dm) ? items.filter(it => !it.dm || it.m >= Math.ceil(it.mc / DM - 1e-6) * DM - 1e-9) : items; }\n` + 'globalThis.X={wf:weichertFit,sn:csSinifItems};', c); const X = c.X;
let u = 241; const R = () => { u = (u + 0x6D2B79F5) | 0; let t = Math.imul(u ^ u >>> 15, 1 | u); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ML = { f: m => 0.93 * m + 0.29, g: w => (w - 0.29) / 0.93, dm: 0.093 }, HAM = { f: m => m, g: w => w, dm: 0.1 }, MD = { f: m => ML.f(1.0313 * m - 0.7677), g: w => (ML.g(w) + 0.7677) / 1.0313, dm: 0.0959109 };
const S = {
  'Dönüşümsüz, 2 basamak (denetim)': [{ T: 7, r: HAM, mc: 2.9 }, { T: 8, r: HAM, mc: 2.2 }],
  'ML, tek basamak': [{ T: 10, r: ML, mc: 2.4 }],
  'ML, 2 basamak (Mc 2,9 → 2,2)': [{ T: 7, r: ML, mc: 2.9 }, { T: 8, r: ML, mc: 2.2 }],
  'MD (2,9) → ML (2,2)': [{ T: 7, r: MD, mc: 2.9 }, { T: 8, r: ML, mc: 2.2 }],
  'MD (2,8, %15 ML) → ML (2,2)': [{ T: 7, r: MD, mc: 2.8, q: 0.15 }, { T: 8, r: ML, mc: 2.2 }] };
const yap = (P, N) => { const Tt = P.reduce((a, p) => a + p.T, 0), M0 = Math.min(...P.map(p => p.r.f(p.mc))) - 0.35, o = []; let k = 0;
  while (o.length < N && k++ < 1e7) { let t = R() * Tt, i = 0; while (t > P[i].T) t -= P[i++].T; const p = P[i], w = M0 - Math.log10(1 - R()); let r = p.r;
    if (r === MD && (r.g(w) >= 3.95 || (p.q && R() < p.q))) r = ML; let m = r.f(Math.round(r.g(w) * 10) / 10); const mc = p.r.f(p.mc), dm = p.r.dm; m = mc + dm * Math.round((m - mc) / dm); if (m >= mc - 1e-6) o.push({ m, mc, dm, i }); } return o; };
const coz = C => { const N = C.reduce((a, z) => a + z.n, 0), L = C.reduce((a, z) => a + z.n * z.lo, 0); const D = b => { let s0 = 0, s1 = 0, x = 0; for (const z of C) { const e = Math.exp(-b * z.w), q = z.T * Math.exp(-b * z.lo), p = q * (1 - e); s0 += p; s1 += -z.lo * p + q * z.w * e; x += z.n * z.w * e / (1 - e); } return x - L - N * s1 / s0; };
  let lo = 0.05, hi = 12; for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2; if (D(m) > 0) lo = m; else hi = m; } return (lo + hi) / 2 / Math.LN10; };
const yol = {
  bugun: (I, P) => { const DM = 0.1, A = X.sn(I.map(e => e.dm === 0.1 ? { m: e.m, mc: e.mc } : e), DM), n = {}; for (const e of A) { const k = Math.floor((e.m + 1e-9) / DM + 1e-7); n[k] = (n[k] || 0) + 1; } const K = Object.keys(n).map(Number), C = [];
    for (let k = Math.min(...K); k <= Math.max(...K); k++) { const m = +(k * DM).toFixed(2), T = P.reduce((a, p) => a + (p.r.f(p.mc) <= m + 1e-9 ? p.T : 0), 0); if (T > 0) C.push({ m: m + DM / 2, n: n[k] || 0, T }); } const w = X.wf(C); return w && w.b; },
  hizali: (I, P) => { const p0 = P[P.length - 1], a = p0.r.f(p0.mc), dm = p0.r.dm, n = {}; let kMax = 0; const es = P.map(p => Math.ceil((p.r.f(p.mc) - a) / dm - 1e-6)); for (const e of I) { const k = Math.round((e.m - a) / dm); if (k < es[e.i]) continue; n[k] = (n[k] || 0) + 1; kMax = Math.max(kMax, k); }
    const C = []; for (let k = 0; k <= kMax; k++) { const T = P.reduce((s, p, i) => s + (k >= es[i] ? p.T : 0), 0); if (T) C.push({ m: a + k * dm, n: n[k] || 0, T }); } const w = X.wf(C); return w && w.b; },
  donem: (I, P) => { const C = []; P.forEach((p, i) => { const mc = p.r.f(p.mc), dm = p.r.dm, n = []; for (const e of I) if (e.i === i) { const k = Math.round((e.m - mc) / dm); n[k] = (n[k] || 0) + 1; } P[i]._k = n.length; for (let k = 0; k < 80; k++) C.push({ lo: mc + (k - 0.5) * dm, w: dm, T: p.T, n: n[k] || 0 }); }); return coz(C); } };
const TEK = +process.argv[2] || 400, T = []; for (const s in S) for (const N of [300, 3000]) { const o = { bugun: [], hizali: [], donem: [] }; for (let i = 0; i < TEK; i++) { const I = yap(S[s], N); for (const y in o) o[y].push(yol[y](I, S[s])); }
  const st = { senaryo: s, N }; for (const y in o) { const a = o[y], m = a.reduce((x, z) => x + z, 0) / TEK, sd = Math.sqrt(a.reduce((x, z) => x + (z - m) ** 2, 0) / (TEK - 1)); st[y] = +m.toFixed(4); st[y + '_sh'] = +(sd / Math.sqrt(TEK)).toFixed(4); st[y + '_rmse'] = +Math.sqrt(a.reduce((x, z) => x + (z - 1) ** 2, 0) / TEK).toFixed(4); } T.push(st); }
console.table(T); fs.writeFileSync(path.join(__dirname, 'sonuc.json'), JSON.stringify({ tekrar: TEK, gercek_b: 1, tablo: T }, null, 1));
