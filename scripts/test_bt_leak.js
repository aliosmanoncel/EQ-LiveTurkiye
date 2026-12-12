// Birim testleri: Zamansal Pencere Uyarısı (2026-11-29; P3 raporu analysis/2026-11-29_pf_p3/RAPOR_P3.md).
// Fonksiyonlar index.html'den okunur (computeBvalue, aralık bloğu, bWinStart, bWinTime, computeBvalueTimeSeries, btLeakInfo, btLeakHtml).
// Denetlenen iddialar:
//   1. Ortalama ve ortanca damgada taşan pencere kümesi kaba kuvvet tanımıyla birebir: zaman damgası < ana şok ≤ son olay.
//      En erken tarih ve gün farkı bu kümenin en küçük damgasından gelir.
//   2. Nedensel damgada ('end') taşan pencere yoktur (tanım gereği t = son olay).
//   3. Damga seçimi b değerlerini değiştirmez (aynı pencereler, aynı b; yalnız t farklı).
//   4. Uyarı metni: ortalama damgada sayı, gün ve "öncül … yorumlanmamalı" ifadesi; nedensel damgada ✓ notu; ana şok yoksa boş.
//   5. Gerçek katalog (Adıyaman fikstürü, yalnız EMSC, Mc 3,2, N = 100, adım 1, ortalama damga): P3'teki 98 pencere / 466,6 gün
//      sitenin kendi fonksiyonlarıyla yeniden üretilir.
// Kullanım (depo kökünde): node scripts/test_bt_leak.js [index.html]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const src = fs.readFileSync(process.argv[2] || path.join(ROOT, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const fn = name => { const i = src.indexOf('\nfunction ' + name + '('); if (i < 0) throw new Error('bulunamadı: ' + name);
  const j = src.slice(i + 1).search(/\n(?=[^\s}])/); return src.slice(i + 1, i + 2 + j); };
const block = () => { const i = src.indexOf('\nfunction bConfidence95('), j = src.indexOf('// Kayan pencere b-değeri', i); return src.slice(i + 1, j); };
const opts = src.match(/^const BT_WIN_OPTS = [^\n]*$/m)[0], winN = src.slice(src.indexOf('let BT_WIN_N = '), src.indexOf('\nfunction btDefaultStep('));
const ctx = { URLSearchParams, location: { search: '' }, localStorage: { getItem: () => null } }; vm.createContext(ctx);
vm.runInContext(['var bTimeAnchor = "mean";', opts.replace('const ', 'var '), winN.replace('let ', 'var '),
  ...['btDefaultStep', 'computeBvalue', 'bWinStart', 'bWinTime', 'computeBvalueTimeSeries', 'btLeakInfo', 'btNoun', 'btLeakHtml'].map(fn), block(),
  'globalThis.__x = { computeBvalueTimeSeries, btLeakInfo, btLeakHtml, set A(v) { bTimeAnchor = v; } };'].join('\n'), ctx);
const X = ctx.__x;
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) { pass++; console.log('ok  ', msg); } else { fail++; console.log('FAIL', msg); } };
const DAY = 86400000;

// YAPAY katalog: 2010–2020 arka plan (600 olay, b = 1), 2018-06-01'de M6,5 ana şok, ardından 30 günde 400 artçı (Omori benzeri)
let s = 777; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
const gr = () => +(2.0 + Math.floor(-Math.log(1 - rnd()) / Math.LN10 / 0.1) * 0.1).toFixed(1);
const T0 = Date.parse('2010-01-01'), T1 = Date.parse('2020-01-01'), TMS = Date.parse('2018-06-01T03:00:00Z');
const ev = Array.from({ length: 600 }, () => ({ time: new Date(T0 + rnd() * (T1 - T0)), mag: gr() }));
ev.push({ time: new Date(TMS), mag: 6.5 });
for (let k = 0; k < 400; k++) ev.push({ time: new Date(TMS + 60000 + 30 * DAY * Math.pow(rnd(), 3)), mag: gr() });
const brute = ser => ser.filter(q => q.t1 >= TMS - 1000 && q.t < TMS - 1000);
const run = (a, step = 10) => { X.A = a; return X.computeBvalueTimeSeries(ev, 2.0, step, 0.1, 100).series; };

const Sm = run('mean'), Sd = run('mid'), Se = run('end');
for (const [nm, S] of [['ortalama', Sm], ['ortanca', Sd]]) {
  const L = X.btLeakInfo(S, TMS), B = brute(S), e = B.reduce((a, q) => q.t < a.t ? q : a, B[0]);
  ok(L.n > 0 && L.n === B.length && L.tEarly === e.t && Math.abs(L.days - (TMS - e.t) / DAY) < 1e-9,
    `${nm} damga: ${L.n} taşan pencere (kaba kuvvet ${B.length}); en erken ${new Date(L.tEarly).toISOString().slice(0, 10)}, ${L.days.toFixed(1)} gün önce`);
}
{ const L = X.btLeakInfo(Se, TMS); ok(L.n === 0 && brute(Se).length === 0, `nedensel damga: taşan pencere ${L.n}`); }
{ X.A = 'mean'; const a = X.computeBvalueTimeSeries(ev, 2.0, 10, 0.1, 100).series; X.A = 'mid'; const b = X.computeBvalueTimeSeries(ev, 2.0, 10, 0.1, 100).series;
  ok(a.length === b.length && a.every((q, k) => q.b === b[k].b && q.t0 === b[k].t0 && q.t1 === b[k].t1), `ortalama ↔ ortanca damga: aynı ${a.length} pencere, aynı b (yalnız t farklı)`); }
{ const mw = { m: 6.5, tMS: TMS, leak: X.btLeakInfo(Sm, TMS) }, h = X.btLeakHtml(mw, 'mean');
  ok(/Zamansal Pencere Uyarısı/.test(h) && h.includes(`${mw.leak.n} pencere`) && h.includes(Math.round(mw.leak.days).toLocaleString('tr-TR') + ' gün önceye') && /öncül\) b değişimi olarak yorumlanmamalıdır/.test(h) && /varsayılan damga değiştirilmedi/.test(h),
    'uyarı metni (ortalama): sayı, gün, öncül uyarısı, varsayılanın değişmediği notu');
  const he = X.btLeakHtml({ m: 6.5, tMS: TMS, leak: X.btLeakInfo(Se, TMS) }, 'end');
  ok(/✓ Nedensel/.test(he) && !/Zamansal Pencere Uyarısı/.test(he), 'uyarı metni (nedensel): yalnız ✓ notu');
  ok(X.btLeakHtml(null, 'mean') === '' && X.btLeakHtml({ m: 6, tMS: Date.parse('2005-01-01'), leak: X.btLeakInfo(Sm, Date.parse('2005-01-01')) }, 'mean') === '', 'ana şok yok ya da taşma yok → metin boş'); }

// Gerçek katalog: Adıyaman fikstürü (P3 ile aynı seçim)
{ const cat = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/fixtures/gk74_ctx_adiyaman_catalog.json'), 'utf8')).events.filter(e => e.src === 'EMSC');
  const E2 = cat.map(e => ({ time: new Date(e.time.endsWith('Z') ? e.time : e.time + 'Z'), mag: +e.mag })).filter(e => Number.isFinite(+e.time) && Number.isFinite(e.mag) && e.mag >= 3.2 - 1e-9);
  const ms = E2.reduce((a, e) => e.mag > a.mag ? e : a, E2[0]), tms = +ms.time;
  X.A = 'mean'; const S = X.computeBvalueTimeSeries(E2, 3.2, 1, 0.1, 100).series, L = X.btLeakInfo(S, tms);
  ok(L.n === 98 && Math.abs(L.days - 466.6) < 0.1, `Adıyaman (EMSC, Mc 3,2, N = 100, adım 1, ortalama): ${L.n} taşan pencere, en erkeni ${L.days.toFixed(1)} gün önce (P3: 98 / 466,6)`);
  X.A = 'end'; const Le = X.btLeakInfo(X.computeBvalueTimeSeries(E2, 3.2, 1, 0.1, 100).series, tms);
  ok(Le.n === 0, `Adıyaman nedensel: ${Le.n} taşan pencere`); }

console.log(`\n${fail ? 'FAIL' : 'OK'}: ${pass} geçti, ${fail} kaldı`);
process.exit(fail ? 1 : 0);
