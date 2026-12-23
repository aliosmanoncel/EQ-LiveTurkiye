// §11'in yeniden hesabı (2026-12-23): Mc sınıfını düşüren yuvarlama hatası (#243) MD dönemi b değerlerini etkiledi mi?
// Kullanım (depo kökünde): node analysis/tur_gecisi/md_donemi_b.js [index.html]   — önceki sürümle karşılaştırma için o sürümün index.html'i verilir.
'use strict';
const fs = require('fs'), path = require('path'), kok = path.join(__dirname, '..', '..'), arg = process.argv[2] ? path.resolve(process.argv[2]) : undefined;
const t = fs.readFileSync(path.join(kok, 'scripts', 'test_donem_karisim.js'), 'utf8').replace(/__dirname/g, JSON.stringify(path.join(kok, 'scripts'))).replace('process.argv[2]', JSON.stringify(arg || ''));
const X = new Function('require', 'process', 'console', t.slice(t.indexOf('const fs ='), t.indexOf('let u = 1713')) + '; return X;')(require, process, console);
const D = fs.readFileSync(path.join(kok, 'data', 'eq_marmara_emsc_ml20.txt'), 'utf8').split('\n').map(l => l.split('|')).filter(q => q.length > 10 && +q[10] > 0 && +q[2] >= 40 && +q[2] <= 41.5 && +q[3] >= 26 && +q[3] <= 31)
  .map(q => ({ mtype: q[9], mag: Math.round(+q[10] * 10) / 10, lat: +q[2], lon: +q[3], dep: +q[4], time: new Date(q[1]) }));
const sec = (a, z) => D.filter(e => e.time.getUTCFullYear() >= a && e.time.getUTCFullYear() <= z), f = (b, n) => b === null ? `— (N ${n})` : `${b.toFixed(2)} ± ${(1.96 * b / Math.sqrt(n)).toFixed(2)} (N ${n})`;
const hesap = (L, mc, dm) => { const g = X.grid(L, [{ t: 0, mc, dm }]).list.map(e => ({ m: e.mw ?? e.mag, mc, dm })).filter(e => e.m >= mc - 1e-9); return f(X.aki(g), g.length); };
for (const mod of ['none', 'combined_dispatch_md']) { X.mod(mod); console.log(mod);
  for (const [a, z] of [[2005, 2011], ...[...Array(7)].map((_, i) => [2005 + i, 2005 + i]), [2012, 2019]]) { const L = X.app(sec(a, z), mod).list;
    if (mod === 'none') { console.log(`  ${a}–${z}: ` + [2.9, 3.2, 3.5].map(m => `Mc ${m} → ${hesap(L, m)}`).join(' · ')); continue; }
    const s = X.sc(L); console.log(`  ${a}–${z}: Mc_Mw ${s.mc.toFixed(2)} → ${hesap(L, s.mc, s.dm)}`); } }
