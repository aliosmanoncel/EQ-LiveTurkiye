// olcum_pf.mjs — PLAN ÖLÇÜMÜ (ürün kodu değil): Iwata & Nanjo (2024) Model 1 tipi parçacık süzgecinin
// tarayıcı/Node V8 maliyeti ve sentetik doğruluğu. Durum: log10 b_t = log10 b_{t-1} + N(0, σ);
// gözlem: p(M) = β exp(−β (M − M0)), β = b ln10. Olay başına: ilerlet → ağırlıkla → normalize → sistematik yeniden örnekle.
// Kullanım: node olcum_pf.mjs
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// Sürekli büyüklük M0 − ΔM/2'den başlar, 0,1 sınıf merkezlerine yuvarlanır (Aki–Utsu ΔM/2 düzeltmesiyle tutarlı; en alt sınıf tam genişlikte)
function synth(n, bFn, M0, r) { const m = new Float64Array(n); for (let i = 0; i < n; i++) { const b = bFn(i / n); m[i] = Math.round((M0 - 0.05 - Math.log(1 - r()) / (b * Math.LN10)) * 10) / 10; } return m; }
function pf(mags, { N, sigma, M0, dm = 0.1, seed = 1 }) {
  const r = rng(seed), lb = new Float64Array(N), w = new Float64Array(N), tmp = new Float64Array(N), out = new Float64Array(mags.length * 3);
  for (let i = 0; i < N; i++) lb[i] = 0 + 0.1 * Math.sqrt(-2 * Math.log(r() + 1e-300)) * Math.cos(2 * Math.PI * r());
  const M0e = M0 - dm / 2;
  for (let k = 0; k < mags.length; k++) {
    const x = mags[k] - M0e; let sw = 0;
    for (let i = 0; i < N; i++) {
      lb[i] += sigma * Math.sqrt(-2 * Math.log(r() + 1e-300)) * Math.cos(2 * Math.PI * r());
      const beta = Math.pow(10, lb[i]) * Math.LN10; const wi = beta * Math.exp(-beta * x); w[i] = wi; sw += wi;
    }
    // sistematik yeniden örnekleme + sonsal özet (ortanca ve %25–%75 yaklaşık: ağırlıklı değil, yeniden örneklenmiş küme üzerinden)
    const step = sw / N; let u = r() * step, c = w[0], j = 0;
    for (let i = 0; i < N; i++) { while (u > c && j < N - 1) { j++; c += w[j]; } tmp[i] = lb[j]; u += step; }
    lb.set(tmp);
    if (k % 1 === 0) { let s = 0; for (let i = 0; i < N; i++) s += lb[i]; out[3 * k] = Math.pow(10, s / N); }
  }
  return out;
}
const M0 = 2.0, r = rng(7);
console.log('# Maliyet (V8, tek iş parçacığı): olay başına süre');
for (const N of [1e3, 1e4, 1e5]) {
  const n = N >= 1e5 ? 2000 : 10000, m = synth(n, () => 1.0, M0, r);
  const t0 = performance.now(); pf(m, { N, sigma: 0.01, M0 }); const ms = performance.now() - t0;
  const perEv = ms / n;
  console.log(`N=${N.toExponential(0)}: ${perEv.toFixed(3)} ms/olay → 5.000 olay ${(perEv * 5e3 / 1000).toFixed(1)} s · 41.000 olay ${(perEv * 41e3 / 1000).toFixed(0)} s · 94.645 olay ${(perEv * 94645 / 1000).toFixed(0)} s`);
}
console.log('# Doğruluk (sentetik): b = 1,0 → 0,7 basamağı (olay 3000), N=1e4, σ = 0,01 / 0,005');
const n = 6000, m = synth(n, f => (f < 0.5 ? 1.0 : 0.7), M0, rng(3));
for (const sigma of [0.01, 0.005]) {
  const o = pf(m, { N: 1e4, sigma, M0 }), at = k => o[3 * k].toFixed(3);
  const lag = (() => { for (let k = 3000; k < n; k++) if (o[3 * k] < 0.85) return k - 3000; return null; })();
  const aki = (a, z) => { let t = 0; for (let k = a; k < z; k++) t += m[k]; return Math.LOG10E / (t / (z - a) - (M0 - 0.05)); };
  if (sigma === 0.01) console.log(`  denetim — Aki–Utsu (sabit pencere): olay 0–3000 b=${aki(0, 3000).toFixed(3)}, 3000–6000 b=${aki(3000, 6000).toFixed(3)}`);
  console.log(`σ=${sigma}: b(2900)=${at(2900)} b(3100)=${at(3100)} b(3500)=${at(3500)} b(5900)=${at(5900)} · basamaktan sonra b<0,85 gecikmesi ${lag} olay`);
}
