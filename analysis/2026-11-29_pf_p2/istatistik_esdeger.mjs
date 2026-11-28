// istatistik_esdeger.mjs — P2: ortak üreteçli JS süzgeci, P1 (numpy üreteçli Python) ile İSTATİSTİKSEL olarak eşdeğer mi?
// Aynı 10 sentetik katalog (P1 tohumları 1000…1009; büyüklükler P1 üreticisiyle /tmp/p1_kataloglar.json'a yazılır),
// σ = 0,005, N = 2.000. Ölçütler P1 ile aynı (ilk 200 olay dışı): yanlılık, RMSE, orta %50/%95 kapsama, basamak gecikmesi.
// Ayrıca aynı katalogda 20 farklı süzgeç tohumuyla Monte Carlo yayılımı (olay başına std'nin ortalaması).
import { readFileSync, writeFileSync } from 'node:fs';
import { runPF } from '../../lab/pf-b/pf_core.mjs';
const C = JSON.parse(readFileSync(process.argv[2] || '/tmp/p1_kataloglar.json'));
const P1 = JSON.parse(readFileSync(new URL('../2026-11-29_parcacik_suzgeci_b/p1_sonuc.json', import.meta.url)));
const BURN = 200, opt = { Mc: 2.0, dM: 0.1, sigma: 0.005, nPart: 2000 };
const res = {};
for (const [s, { truth, cats }] of Object.entries(C)) {
  const acc = { bias: [], rmse: [], kap50: [], kap95: [], gecikme: [] };
  cats.forEach((m, r) => {
    const o = runPF(m, { ...opt, seed: 100 + r });
    let sb = 0, s2 = 0, k50 = 0, k95 = 0, n = 0;
    for (let k = BURN; k < m.length; k++) { const e = o.med[k] - truth[k]; sb += e; s2 += e * e; n++;
      if (truth[k] >= o.q25[k] && truth[k] <= o.q75[k]) k50++; if (truth[k] >= o.q025[k] && truth[k] <= o.q975[k]) k95++; }
    acc.bias.push(sb / n); acc.rmse.push(Math.sqrt(s2 / n)); acc.kap50.push(k50 / n); acc.kap95.push(k95 / n);
    if (s === 'basamak') { let g = null; for (let k = 2500; k < m.length; k++) if (o.med[k] < 0.85) { g = k - 2500; break; } acc.gecikme.push(g); }
  });
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const p1 = P1.sonuc[s]['pf_s0.005_N2000'];
  res[s] = { JS: Object.fromEntries(Object.entries(acc).map(([k, v]) => [k, mean(v.filter(x => x !== null))])), P1: { bias: p1.bias, rmse: p1.rmse, kap50: p1.kap50, kap95: p1.kap95, gecikme: p1.gecikme ?? null },
             rmse_katalog_sd: Math.sqrt(mean(acc.rmse.map(x => (x - mean(acc.rmse)) ** 2))) };
  // Monte Carlo yayılımı: ilk katalog, 20 tohum
  const runs = Array.from({ length: 20 }, (_, t) => runPF(cats[0], { ...opt, seed: 500 + t }).med);
  let sd = 0; for (let k = BURN; k < cats[0].length; k++) { const v = runs.map(r => r[k]), mu = v.reduce((a, b) => a + b) / v.length; sd += Math.sqrt(v.reduce((a, b) => a + (b - mu) ** 2, 0) / (v.length - 1)); }
  res[s].mc_yayilim_20tohum = sd / (cats[0].length - BURN);
  console.log(s.padEnd(8), JSON.stringify(res[s]));
}
writeFileSync(new URL('./istatistik_esdeger.json', import.meta.url), JSON.stringify(res, null, 1));
