// Mc sınıfının yuvarlamayla düşmesi: depodaki Marmara EMSC dosyasında (data/eq_marmara_emsc_ml20.txt) etkisi.
// "önce": eşik Mc − 1e-9 ve 6 haneli yuvarlama (hatalı); "sonra": Mc − 1e-6 (düzeltmeyle aynı küme).
// Fark yalnız düzeltmeden önceki index.html ile görülür. Kullanım (depo kökünde): node analysis/2026-12-23_mc_kurali/gercek_etki.js [index.html]
'use strict';
const fs = require('fs'), path = require('path'), kok = path.join(__dirname, '..', '..');
let t = fs.readFileSync(path.join(kok, 'scripts', 'test_donem_karisim.js'), 'utf8').replace(/__dirname/g, JSON.stringify(path.join(kok, 'scripts')));
const X = new Function('require', 'process', 'console', t.slice(t.indexOf('const fs ='), t.indexOf('let u = 1713')) + '; return X;')(require, process, console);
const M = 'combined_dispatch_md'; X.mod(M);
const D = fs.readFileSync(path.join(kok, 'data', 'eq_marmara_emsc_ml20.txt'), 'utf8').split('\n').map(l => l.split('|')).filter(q => q.length > 10 && +q[10] > 0)
  .map(q => ({ mtype: q[9], mag: Math.round(+q[10] * 10) / 10, lat: +q[2], lon: +q[3], dep: +q[4], time: new Date(q[1]) }));
for (const [a, z] of [...Array(8)].map((_, i) => [2005 + i, 2005 + i]).concat([[2005, 2012], [2005, 2025], [2018, 2025]])) {
  const L = X.app(D.filter(e => e.time.getUTCFullYear() >= a && e.time.getUTCFullYear() <= z), M).list, v = X.sc(L);
  const g = X.grid(L, [{ t: 0, mc: v.mc, dm: v.dm }]).list.map(e => ({ m: e.mw ?? e.mag, mc: v.mc, dm: v.dm })), r = tol => { const q = g.filter(e => e.m >= v.mc - tol); return `b ${X.aki(q).toFixed(2)} (N ${q.length})`; };
  console.log(`${a}–${z}  olay ${L.length}  Mc_kaynak ${v.mcSrc}  Mc_Mw ${v.mc.toFixed(2)}  önce ${r(1e-9)}  sonra ${r(1e-6)}`);
}
