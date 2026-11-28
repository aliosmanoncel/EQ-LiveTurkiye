// pf_core.mjs — Parçacık süzgeciyle b(t), Model 1 (Iwata & Nanjo 2024) — P2 JS çekirdeği. DENEYSEL.
// SİTEYE BAĞLI DEĞİL: P2 doğrulaması (Python ↔ JS olay sırası paritesi) tamamlanmadan arayüze girmez ve
// mevcut b(t) hesabının yerine geçmez (analysis/2026-11-29_parcacik_suzgeci_b/TASARIM.md §10).
//
// Ortak sözleşme — analysis/2026-11-29_pf_p2/pf_ortak.py ile BİREBİR:
//   U(k): mulberry32 sayaç biçimi, s_k = (seed + (k+1)·0x6D2B79F5) mod 2³²
//   Z(c): Box–Muller, z = sqrt(−2 ln(1 − U(c))) · cos(2π U(c+1))
//   önsel: Z(2i), i = 0…N−1 · olay k: taban B_k = 2N + k(2N+1), parçacık i gürültüsü Z(B_k + 2i), yeniden örnekleme U(B_k + 2N)
//   ağırlık w = β exp(−β (M − (Mc − ΔM/2))), β = exp(lb ln10) ln10 · sıralı birikimli toplam · sistematik yeniden örnekleme
//   çeyrekler: sıralı lb'de doğrusal ara değer, h = (N−1)q

const INC = 0x6D2B79F5, LN10 = Math.LN10;

export function U(seed, k) {
  let t = ((seed >>> 0) + Math.imul(k + 1, INC)) >>> 0;   // s_k (mod 2³²)
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function Z(seed, c) { return Math.sqrt(-2 * Math.log(1 - U(seed, c))) * Math.cos(2 * Math.PI * U(seed, c + 1)); }

function quantSorted(a, q) { const h = (a.length - 1) * q, lo = Math.floor(h), hi = Math.min(lo + 1, a.length - 1); return a[lo] + (h - lo) * (a[hi] - a[lo]); }

// mags: büyüklükler (zaman sırasıyla, M ≥ Mc). Dönüş: { med, q25, q75, q025, q975: Float64Array, loglik }.
// onProgress(k, n) ve shouldStop() isteğe bağlı (Worker için); shouldStop true dönerse { cancelled: true, k } döner.
export function* pfSteps(mags, { Mc = 2.0, dM = 0.1, sigma = 0.005, nPart = 2000, b0 = 1.0, priorSd = 0.1, seed = 1, batch = 250 } = {}) {
  const N = nPart, n = mags.length, m0 = Mc - dM / 2;
  let lb = new Float64Array(N), nxt = new Float64Array(N);
  const w = new Float64Array(N), c = new Float64Array(N), srt = new Float64Array(N);
  const out = { med: new Float64Array(n), q25: new Float64Array(n), q75: new Float64Array(n), q025: new Float64Array(n), q975: new Float64Array(n), loglik: 0 };
  for (let i = 0; i < N; i++) lb[i] = Math.log10(b0) + priorSd * Z(seed, 2 * i);
  for (let k = 0; k < n; k++) {
    const B = 2 * N + k * (2 * N + 1), M = mags[k] - m0;
    let acc = 0;
    for (let i = 0; i < N; i++) {
      const v = lb[i] + sigma * Z(seed, B + 2 * i); lb[i] = v;
      const beta = Math.exp(v * LN10) * LN10, wi = beta * Math.exp(-beta * M);
      w[i] = wi; acc += wi; c[i] = acc;
    }
    const sw = c[N - 1]; out.loglik += Math.log(sw / N);
    const u = U(seed, B + 2 * N), step = sw / N;
    let j = 0;
    for (let i = 0; i < N; i++) {
      const pos = (u + i) * step;
      while (j < N - 1 && c[j] < pos) j++;   // searchsorted 'left': c[j] ≥ konum olan ilk j
      nxt[i] = lb[j];
    }
    const tmp = lb; lb = nxt; nxt = tmp;
    srt.set(lb); srt.sort();
    out.q025[k] = Math.exp(quantSorted(srt, 0.025) * LN10); out.q25[k] = Math.exp(quantSorted(srt, 0.25) * LN10);
    out.med[k] = Math.exp(quantSorted(srt, 0.5) * LN10); out.q75[k] = Math.exp(quantSorted(srt, 0.75) * LN10);
    out.q975[k] = Math.exp(quantSorted(srt, 0.975) * LN10);
    if ((k + 1) % batch === 0 && k + 1 < n) yield { k: k + 1, n };
  }
  return out;
}
export function runPF(mags, opts = {}) { const it = pfSteps(mags, opts); let r; do { r = it.next(); } while (!r.done); return r.value; }
