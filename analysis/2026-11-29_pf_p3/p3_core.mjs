// p3_core.mjs — P3: gerçek kataloglarda kayan pencere (EQ-Live yöntemi) ↔ parçacık süzgeci karşılaştırması.
// Saf modül; Node'da (p3_calistir.mjs) ve tarayıcıda (canlı EMSC) AYNI kod çalışır. runPF dışarıdan verilir (lab/pf-b/pf_core.mjs).
// SİTEYE BAĞLI DEĞİL. Mevcut b(t) hesabı değişmez; burada yalnız karşılaştırma ölçütleri üretilir.
//
// Girdi: events = [{ t: ms, m: büyüklük }] (zaman sırasıyla, tek kaynak). Büyüklükler 0,1 sınıfına yuvarlanır.
// Mc: maks. eğrilik + 0,2 (EQ-Live computeMcSrc ile aynı kural). Analiz: M ≥ Mc.
// Kestiriciler:
//   pencere N=100, adım 1, Aki–Utsu (ΔM/2), %95 ±1,96·b/√N
//     · "nedensel": pencere son olayının zamanına atanır (EQ-Live "Son")
//     · "ortalama": pencere olaylarının ortalama zamanına atanır (EQ-Live varsayılanı; geleceği içerebilir)
//   PF Model 1, σ ∈ sigmas, N = nPart; ana σ için birden çok tohum (Monte Carlo yayılımı)
const LOG10E = Math.LOG10E, DAY = 86400e3;
const r1 = x => Math.round(x * 10) / 10;
const med = a => { const s = [...a].filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;

export function mcMaxc(mags) {
  const c = new Map(); mags.forEach(m => { const k = r1(m); c.set(k, (c.get(k) || 0) + 1); });
  let best = null, bn = -1; for (const [k, n] of c) if (n > bn || (n === bn && k < best)) { bn = n; best = k; }
  return best === null ? null : r1(best + 0.2);
}

export function windowSeries(t, m, Mc, N = 100) {
  const out = []; let s = 0, st = 0;
  for (let j = 0; j < m.length; j++) {
    s += m[j]; st += t[j];
    if (j >= N) { s -= m[j - N]; st -= t[j - N]; }
    if (j >= N - 1) { const b = LOG10E / (s / N - (Mc - 0.05)); out.push({ j, tEnd: t[j], tMean: st / N, t0: t[j - N + 1], b, err: 1.96 * b / Math.sqrt(N) }); }
  }
  return out;
}

export function analyze(events, { runPF, sigmas = [0.002, 0.005, 0.01], mainSigma = 0.005, nPart = 2000, seeds = [1, 2, 3], mainshockT = null, every = 10 } = {}) {
  const evAll = events.map(e => ({ t: e.t, m: r1(e.m) })).sort((a, b) => a.t - b.t);
  const Mc = mcMaxc(evAll.map(e => e.m));
  const ev = evAll.filter(e => e.m >= Mc - 1e-9), t = ev.map(e => e.t), m = ev.map(e => e.m), n = ev.length;
  const W = windowSeries(t, m, Mc);
  const pf = {}; const tt0 = Date.now();
  for (const sg of sigmas) for (const sd of (sg === mainSigma ? seeds : [seeds[0]])) pf[`${sg}|${sd}`] = runPF(m, { Mc, dM: 0.1, sigma: sg, nPart, seed: sd });
  const pfMs = Date.now() - tt0;
  const P = sg => pf[`${sg}|${seeds[0]}`];
  // 1) Uyum: nedensel pencere (olay j) ↔ PF ortancası (olay j)
  const uyum = {};
  for (const sg of sigmas) { const o = P(sg), d = W.map(w => o.med[w.j] - w.b), x = W.map(w => w.b), y = W.map(w => o.med[w.j]);
    const mx = mean(x), my = mean(y), cov = mean(x.map((v, i) => (v - mx) * (y[i] - my))), sx = Math.sqrt(mean(x.map(v => (v - mx) ** 2))), sy = Math.sqrt(mean(y.map(v => (v - my) ** 2)));
    uyum[sg] = { ortFark: mean(d), rmsFark: Math.sqrt(mean(d.map(v => v * v))), r: cov / (sx * sy) }; }
  // 2) Kararlılık: ardışık olaylar arası |Δb| ortancası ve 100 olay ölçeğinde std(b_j − b_{j−100})
  const kar = (arr) => ({ adimMedAbs: med(arr.slice(1).map((v, i) => Math.abs(v - arr[i]))), sd100: Math.sqrt(mean(arr.slice(100).map((v, i) => (v - arr[i]) ** 2))) });
  const kararlilik = { pencere: kar(W.map(w => w.b)) }; for (const sg of sigmas) kararlilik[`pf${sg}`] = kar(Array.from(P(sg).med).slice(99));
  // 3) Belirsizlik genişlikleri (ortanca)
  const bel = { pencere95: med(W.map(w => 2 * w.err)) };
  for (const sg of sigmas) { const o = P(sg); bel[`pf${sg}_50`] = med(Array.from(o.q75).map((v, i) => v - o.q25[i]).slice(99)); bel[`pf${sg}_95`] = med(Array.from(o.q975).map((v, i) => v - o.q025[i]).slice(99)); }
  // 4) Monte Carlo yayılımı (ana σ, tohumlar arası olay başına sd'nin ortancası)
  const runs = seeds.map(sd => pf[`${mainSigma}|${sd}`].med);
  const mc = med(Array.from({ length: n - 99 }, (_, k) => { const v = runs.map(r => r[k + 99]), mu = mean(v); return Math.sqrt(v.reduce((a, b) => a + (b - mu) ** 2, 0) / (v.length - 1)); }));
  // 5) Ana şok çevresi: geleceğe taşma ve değişim zamanı
  let ana = null;
  const iMs = mainshockT != null ? t.findIndex(x => x >= mainshockT) : m.indexOf(Math.max(...m));
  if (iMs > 150) {
    const T = t[iMs];
    // Ortalama zaman damgalı pencerelerden zamanı T'den ÖNCE olup T ve sonrasındaki olayları İÇERENLER
    const sizan = W.filter(w => w.tMean < T && t[w.j] >= T);
    const enErken = sizan.length ? Math.min(...sizan.map(w => w.tMean)) : null;
    // Taban: ana şoktan önceki olaylar [iMs−1000, iMs−200) — nedensel pencere ve PF
    const lo = Math.max(99, iMs - 1000), hi = iMs - 200;
    const tabanW = W.filter(w => w.j >= lo && w.j < hi).map(w => w.b);
    const q10 = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length * 0.1)] : null; };
    const esik = q10(tabanW);   // taban dağılımının %10'u: "belirgin düşüş" eşiği (ortak, nedensel pencereden)
    // Değişim zamanı: ana şokun ±1 yıl çevresinde, eğrinin eşiğin altına İLK indiği an (zaman damgasına göre), T'ye göre gün
    // Kalıcı düşüş: ±1 yıl içinde, zaman damgasına göre sıralı seride art arda K = 50 noktanın HEPSİ eşiğin altında kaldığı ilk an.
    // (Tek nokta ölçütü, eşik taban dağılımının %10'u olduğundan gürültüyle kolayca tetiklenir; bu yüzden kullanılmadı.)
    const ilk = (pts, K = 50) => { const c = pts.filter(p => p.tt >= T - 365 * DAY && p.tt <= T + 365 * DAY).sort((a, b) => a.tt - b.tt);
      let run = 0; for (let i = 0; i < c.length; i++) { run = c[i].b < esik ? run + 1 : 0; if (run >= K) return (c[i - K + 1].tt - T) / DAY; } return null; };
    const once = (pts, k = 50) => { const c = pts.filter(p => p.tt < T).sort((a, b) => a.tt - b.tt).slice(-k).map(p => p.b); return c.length ? mean(c) : null; };
    const seriler = { 'pencere_nedensel': W.map(w => ({ tt: w.tEnd, b: w.b })), 'pencere_ortalama': W.map(w => ({ tt: w.tMean, b: w.b })) };
    for (const sg of sigmas) seriler[`pf${sg}`] = Array.from(P(sg).med).map((b, k) => ({ tt: t[k], b })).slice(99);
    ana = { T, M: m[iMs], indeks: iMs, tabanMed: med(tabanW), esik,
      sizanPencere: sizan.length, sizanEnErkenGun: enErken != null ? (enErken - T) / DAY : null,
      kaliciDususGun: Object.fromEntries(Object.entries(seriler).map(([k, v]) => [k, ilk(v)])),
      onceki50ort: Object.fromEntries(Object.entries(seriler).map(([k, v]) => [k, once(v)])) };
  }
  // Seyreltilmiş seri (şekil için)
  const seri = [];
  for (let k = 99; k < n; k += every) { const w = W[k - 99], row = { k, t: t[k], m: m[k], wB: w.b, wErr: w.err, wTm: w.tMean };
    for (const sg of sigmas) { const o = P(sg); row[`pf${sg}`] = [o.med[k], o.q25[k], o.q75[k], o.q025[k], o.q975[k]]; } seri.push(row); }
  return { nTum: evAll.length, Mc, n, tIlk: t[0], tSon: t[n - 1], pfMs, nPart, sigmas, seeds, uyum, kararlilik, belirsizlik: bel, mcYayilim: mc, ana, seri };
}
