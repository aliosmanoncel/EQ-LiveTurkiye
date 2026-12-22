// Birim testi: maksimum eğrilik Mc'sinde eşitlik kuralı (2026-12-22). En dolu 0,1'lik kutu birden fazlaysa en düşük büyüklüklü
// kutu seçilir; sonuç olay sırasına bağlı değildir. Fonksiyonlar index.html ve lab/reasenberg-pyodide/gates.mjs'den okunur.
// Denetlenen iddialar:
//   1. Çaldıran koridorunun 16 olayı (USGS) yeniden eskiye, eskiden yeniye ve karışık sırada: Mc 4,5, N(M ≥ Mc) = 10.
//   2. Geniş bölgenin 27 olayı (eşitlik yok): her sırada Mc 4,5, N = 12.
//   3. Üçlü eşitlik ve tam sayı büyüklükler: her sırada en düşük kutu + 0,2.
//   4. Gerçek katalog (data/eq_historical.json, 0,25°/0,5°/1° hücreler, N ≥ 10): eşitlik yoksa sonuç eski kuralla birebir aynı;
//      eşitlik varsa en düşük kutu; ters sıra aynı sonucu verir.
// Kullanım (depo kökünde): node scripts/test_mc_esitlik.js [index.html] [gates.mjs]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const kok = path.join(__dirname, '..');
const yukle = dosya => {
  const src = fs.readFileSync(dosya, 'utf8').replace(/\r\n/g, '\n');
  const fn = ad => { const i = src.indexOf('\nfunction ' + ad + '('); if (i < 0) throw new Error('bulunamadı: ' + ad);
    const j = src.slice(i + 1).search(/\n(?=[^\s}])/); return src.slice(i + 1, i + 2 + j); };
  const c = {}; vm.createContext(c); vm.runInContext(fn('mcSrcMag') + '\n' + fn('computeMcSrc'), c); return c.computeMcSrc; };
const HEDEF = [['index.html', yukle(process.argv[2] || path.join(kok, 'index.html'))],
  ['gates.mjs', yukle(process.argv[3] || path.join(kok, 'lab', 'reasenberg-pyodide', 'gates.mjs'))]];
let gecti = 0, kaldi = 0;
const ok = (c, m) => { if (c) gecti++; else { kaldi++; console.log('FAIL', m); } };
const L = m => m.map(v => ({ mag: v }));
const kutu = m => (Math.round(m * 10) / 10).toFixed(1);
let s = 20261222; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
const karistir = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const siralar = a => [['yeniden eskiye', a], ['eskiden yeniye', a.slice().reverse()], ['büyüklüğe göre artan', a.slice().sort((x, y) => x - y)],
  ['büyüklüğe göre azalan', a.slice().sort((x, y) => y - x)], ...Array.from({ length: 200 }, (_, i) => ['karışık ' + (i + 1), karistir(a)])];
// Eski kural (2026-12-21 sürümü, karşılaştırma için kopya): ilk karşılaşılan en dolu kutu
const eski = m => { if (m.length < 10) return null; const b = {}; m.forEach(v => { const k = kutu(v); b[k] = (b[k] || 0) + 1; });
  let mx = -1, mb = null; for (const k in b) if (b[k] > mx) { mx = b[k]; mb = parseFloat(k); } return +(mb + 0.2).toFixed(1); };
const enDolu = m => { const b = new Map(); m.forEach(v => { const k = +kutu(v); b.set(k, (b.get(k) || 0) + 1); });
  const mx = Math.max(...b.values()); return [...b].filter(q => q[1] === mx).map(q => q[0]).sort((x, y) => x - y); };

// USGS FDSN kayıtları, yeniden eskiye (1976-01-01 – 2026-12-01)
const KORIDOR = [4.3, 4.2, 4.1, 4.3, 4.7, 4.3, 5, 4.7, 4.9, 4, 4.5, 4.8, 5, 4.9, 5, 7.3];
const GENIS = [4.3, 4.2, 4.7, 4.2, 4.2, 4.2, 4.3, 4.1, 3, 4.3, 4.3, 4.7, 5.5, 4.3, 5, 4.7, 4.2, 4, 4.5, 4.3, 4.1, 4.8, 5, 4.9, 4.8, 5, 7.3];
ok(eski(KORIDOR) === 4.5 && eski(KORIDOR.slice().reverse()) === 5.2, 'eski kural koridorda sıraya bağlıydı (4,5 / 5,2)');
const UCLU = [2, 2, 2, 2.6, 2.6, 2.6, 3.1, 3.1, 3.1, 2.3, 4], TAM = [3, 3, 3, 5, 5, 5, 4.4, 4.4, 4.4, 6, 3.7];   // YAPAY VERİ
const durum = [['koridor (4,3 ve 5,0 eşit)', KORIDOR, 4.5, 10], ['geniş bölge (eşitlik yok)', GENIS, 4.5, 12], ['üçlü eşitlik', UCLU, 2.2, 8], ['üçlü eşitlik, tam sayılar', TAM, 3.2, 8]];
for (const [ad, mc] of HEDEF) {
  for (const [d, v, bMc, bN] of durum) {
    const y = siralar(v).filter(q => mc(L(q[1])) !== bMc);
    ok(!y.length, `${ad}: ${d}: Mc ${bMc} bekleniyordu; farklı çıkan sıra ${y.length}/204 (ilk: ${y[0] && y[0][0]} → ${y[0] && mc(L(y[0][1]))})`);
    ok(v.filter(m => m >= mc(L(v))).length === bN, `${ad}: ${d}: N(M ≥ Mc) = ${bN}`);
  }
  ok(mc(L(KORIDOR.slice(0, 9))) === null, `${ad}: 10'dan az olayda Mc yok`);
}
// 4. Gerçek katalog
const J = JSON.parse(fs.readFileSync(path.join(kok, 'data', 'eq_historical.json'), 'utf8'));
const EV = (Array.isArray(J) ? J : J.events).filter(e => (e.src === 'EMSC') && +e.mag > 0).sort((a, b) => (a.time < b.time ? 1 : -1));
const hucre = []; for (const h of [0.25, 0.5, 1]) { const g = new Map();
  for (const e of EV) { const k = Math.floor(e.lat / h) + '|' + Math.floor(e.lon / h); (g.get(k) || g.set(k, []).get(k)).push(+e.mag); }
  for (const m of g.values()) if (m.length >= 10) hucre.push(m); }
for (const [ad, mc] of HEDEF) {
  let tek = 0, fark = 0, esit = 0, yanlis = 0, ters = 0, degisen = 0;
  for (const m of hucre) { const t = enDolu(m), r = mc(L(m)); if (mc(L(m.slice().reverse())) !== r) ters++;
    if (t.length === 1) { tek++; if (r !== eski(m)) fark++; } else { esit++; if (r !== +(t[0] + 0.2).toFixed(1)) yanlis++; if (r !== eski(m)) degisen++; } }
  ok(tek > 1000 && fark === 0, `${ad}: eşitliksiz hücrelerde eski sonuçtan farklı: ${fark}/${tek}`);
  ok(esit > 100 && yanlis === 0, `${ad}: eşitlikte en düşük kutu seçilmedi: ${yanlis}/${esit}`);
  ok(ters === 0, `${ad}: ters sırada farklı Mc: ${ters}/${hucre.length}`);
  console.log(`  ${ad}: ${hucre.length} hücre · eşitliksiz ${tek}, eskisinden farklı ${fark} · eşitlikli ${esit}, Mc'si değişen ${degisen} · ters sırada farklı ${ters}`);
}
console.log(`${kaldi ? '!! FAIL' : 'PASS'}: ${gecti} geçti, ${kaldi} kaldı`);
process.exit(kaldi ? 1 : 0);
