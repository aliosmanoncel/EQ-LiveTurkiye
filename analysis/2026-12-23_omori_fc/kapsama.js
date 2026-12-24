// geriye_donuk.json → data/omori_fc_kapsama.json: panelde gösterilen kapsama oranları. Panele sayı ELLE yazılmaz.
// Güven aralığı: dizi bazlı yeniden örnekleme (aynı dizinin kesitleri bağımsız değildir), yüzdelik %95, tohumlu.
// Kullanım: node analysis/2026-12-23_omori_fc/kapsama.js   (geriye_donuk.js yeniden çalıştırıldıktan sonra)
'use strict';
const fs = require('fs'), path = require('path');
const B = 10000, TOHUM = 20261224, kim = q => q.ana + '|' + q.Mana, y3 = x => +x.toFixed(3);
module.exports = function (G) {
  const X = require('../../scripts/omori_fc_yukle.js')(), rnd = X.mulberry32(TOHUM);
  const oran = (F, alan) => { const g = {}; for (const q of F) { const a = g[kim(q)] = g[kim(q)] || [0, 0]; a[1]++; if (q.goz >= q[alan][0] && q.goz <= q[alan][1]) a[0]++; }
    const D = Object.values(g), or = L => L.reduce((s, a) => s + a[0], 0) / L.reduce((s, a) => s + a[1], 0);
    const o = Array.from({ length: B }, () => or(D.map(() => D[Math.floor(rnd() * D.length)]))).sort((a, b) => a - b);
    return { oran: y3(or(D)), ga: [y3(X.grPctl(o, 0.025)), y3(X.grPctl(o, 0.975))] }; };
  const iki = F => ({ ongoru: F.length, serbest: oran(F, 'n'), zarf: oran(F, 'z') });
  const uyum = new Set(G.kesit.map(kim)), acik = new Set(G.kesit.filter(k => k.duzey !== 'blok').map(kim)), deg = new Set(G.satir.map(kim));
  return { surum: G.surum, katalog: G.katalog.split(' / ')[1], kaynak: 'analysis/2026-12-23_omori_fc/geriye_donuk.json', esikler: [...new Set(G.satir.map(q => q.M))].sort((a, b) => a - b),
    nominal: 0.95, ga_yontem: `dizi bazlı yeniden örnekleme, B = ${B}, tohum ${TOHUM}`,
    dizi: { uyum: uyum.size, engellenen: [...uyum].filter(k => !acik.has(k)).length, degerlendirilen: deg.size,
      // değerlendirilemeyen: engellenmedi ama sınanabilir satırı yok (Mc eşiklerin üstünde ya da pencere katalog sonunu aşıyor)
      degerlendirilemeyen: [...acik].filter(k => !deg.has(k)).length },
    hepsi: iki(G.satir), gun30: iki(G.satir.filter(q => q.dt === 30)) };
};
if (require.main === module) {
  const G = JSON.parse(fs.readFileSync(path.join(__dirname, 'geriye_donuk.json'), 'utf8'));
  fs.writeFileSync(path.join(__dirname, '../../data/omori_fc_kapsama.json'), JSON.stringify(module.exports(G), null, 1) + '\n');
}
