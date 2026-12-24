// Geriye dönük (sözde ileriye dönük) sınama: data/eq_historical.json, EMSC 1998–2026, M ≥ 3 alt sınırı.
// Her ana şok (M ≥ 5) ve T ∈ {1, 3, 7} gün için yalnız t ≤ T verisiyle öngörü; sonra [T, T + Δt] sayımıyla karşılaştırma.
// Katalog alt sınırı 3,0 olduğundan otomatik Mc ≥ 3,2; M ≥ 3 SINANAMAZ, yerine M ≥ 3,5 kullanılır.
// Kullanım: node analysis/2026-12-23_omori_fc/geriye_donuk.js > analysis/2026-12-23_omori_fc/geriye_donuk.json
'use strict';
const fs = require('fs'), path = require('path'), X = require('../../scripts/omori_fc_yukle.js')();
X.OMORI_FC.M = [3.5, 4]; X.OMORI_FC.B = 2000;
const hav = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
const G = 86400000, E = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/eq_historical.json'))).events.filter(e => e.src === 'EMSC')
  .map(e => ({ ...e, ms: Date.parse(/Z$/.test(e.time) ? e.time : e.time + 'Z') })).sort((a, b) => a.ms - b.ms), son = E[E.length - 1].ms;
const out = [], kesit = [];   // kesit: uyum yapılan her (dizi, T); engellenenler de sayılsın diye
for (const m of E.filter(e => e.mag >= 5)) {
  if (E.some(e => e.mag >= m.mag && e !== m && e.ms <= m.ms && e.ms > m.ms - 100 * G && hav(e.lat, e.lon, m.lat, m.lon) <= X.omoriDefaults(e.mag).R)) continue;
  const R = X.omoriDefaults(m.mag).R, A = E.filter(e => e.ms > m.ms + 60000 && e.ms <= m.ms + 40 * G && hav(e.lat, e.lon, m.lat, m.lon) <= R).map(e => ({ t: (e.ms - m.ms) / G, m: e.mag }));
  for (const T of [1, 3, 7]) {
    const g = A.filter(e => e.t <= T); if (g.length < 30) continue;
    const bins = {}; g.forEach(e => { const k = e.m.toFixed(1); bins[k] = (bins[k] || 0) + 1; });
    const Mc = +(+Object.entries(bins).sort((a, b) => b[1] - a[1])[0][0] + 0.2).toFixed(1), kul = g.filter(e => e.m >= Mc - 1e-9 && e.t > 0.05);
    const r = X.omoriUtsuFit(kul.map(e => e.t), 0.05, T); if (r.status === 'yetersiz') continue;
    const o = { tNow: T, Mc, Mana: m.mag, olaylar: g, b: X.omoriFcB(kul.map(e => e.m), Mc, null) }, h = X.omoriFcHesap(kul.map(e => e.t), r, o);
    kesit.push({ ana: m.time.slice(0, 10), Mana: m.mag, T, duzey: h.kapi.duzey });
    for (const s of h.satir) { if (s.yok || m.ms + (T + s.dt) * G > son) continue;
      out.push({ ana: m.time.slice(0, 10), Mana: m.mag, yer: m.place, T, Mc, N: r.N, p: +r.p.toFixed(3), b: +o.b.b.toFixed(2), duzey: h.kapi.duzey, dt: s.dt, M: s.M,
        goz: A.filter(e => e.t > T && e.t <= T + s.dt && e.m >= s.M - 1e-9).length, lam: +s.lam.toFixed(2), n: [s.nLo, s.nHi], P: +s.P.toFixed(3), lam1: +s.p1.lam.toFixed(2), n1: [s.p1.nLo, s.p1.nHi], P1: +s.p1.P.toFixed(3), z: [s.zarf.nLo, s.zarf.nHi] }); }
  }
}
const oz = (F, ad) => { if (!F.length) return; const n = F.length, k = f => F.filter(f).length, S = f => F.reduce((s, q) => s + f(q), 0);
  return { ad, n, dizi: new Set(F.map(q => q.ana + q.Mana)).size, kapsama_serbest: k(q => q.goz >= q.n[0] && q.goz <= q.n[1]) / n, ustte_kalan: k(q => q.goz > q.n[1]) / n, altta_kalan: k(q => q.goz < q.n[0]) / n,
    kapsama_p1: k(q => q.goz >= q.n1[0] && q.goz <= q.n1[1]) / n, kapsama_zarf: k(q => q.goz >= q.z[0] && q.goz <= q.z[1]) / n,
    goz_top: S(q => q.goz), beklenen_serbest: +S(q => q.lam).toFixed(0), beklenen_p1: +S(q => q.lam1).toFixed(0),
    brier_serbest: +(S(q => (q.P - (q.goz > 0)) ** 2) / n).toFixed(3), brier_p1: +(S(q => (q.P1 - (q.goz > 0)) ** 2) / n).toFixed(3) }; };
const ozet = [oz(out, 'hepsi'), ...[1, 7, 30].map(d => oz(out.filter(q => q.dt === d), `Δt=${d} g`)), ...['dusuk', 'kosullu'].map(d => oz(out.filter(q => q.duzey === d), d)), ...[3.5, 4].map(M => oz(out.filter(q => q.M === M), `M≥${M}`))].filter(Boolean);
console.log(JSON.stringify({ katalog: 'eq_historical.json / EMSC 1998–2026', surum: X.OMORI_FC.surum, B: X.OMORI_FC.B, ozet, kesit, satir: out }, null, 1));
