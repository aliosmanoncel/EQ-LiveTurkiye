// Artçı dizisi dosyasının panelde kullanımı (2026-12-23). Panel kodu index.html'den okunur, sahte öğelerle çalıştırılır; ağ gerekmez.
// Kullanım (depo kökünde): node scripts/test_omori_dizi.js [index.html]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), X = require('./omori_fc_yukle.js')(process.argv[2]);
const src = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n'), kok = path.join(__dirname, '..', 'data', 'diziler');
let pass = 0, fail = 0; const ok = (c, m, e) => { c ? pass++ : fail++; console.log((c ? 'ok   ' : 'FAIL ') + m + (c || e === undefined ? '' : '  ' + JSON.stringify(e))); };
const fn = ad => { const m = new RegExp('^(?:async )?function ' + ad + '\\(', 'm').exec(src); if (!m) return ''; const j = src.slice(m.index + 1).search(/\n(?=[^\s}])/); return src.slice(m.index, m.index + 1 + j) + '\n'; };
const L = JSON.parse(fs.readFileSync(path.join(kok, 'index.json'), 'utf8')).diziler, D = JSON.parse(fs.readFileSync(path.join(kok, 'emsc-20261219_0000266.json'), 'utf8'));
const el = {}, al = id => el[id] || (el[id] = { value: '', innerHTML: '' });
Object.assign(X, { console, document: { getElementById: al }, window: {}, src: 'emsc', events: [], utcZaman: t => new Date(t), wc94Note: () => '' });
vm.runInContext(['haversineKm', 'omoriDiziBul', 'omoriDiziSec', 'omoriCollect', 'runOmoriPanel'].map(fn).join('\n'), X);
if (!X.omoriDiziSec) { ok(false, 'omoriDiziSec index.html içinde'); process.exit(1); }
const ms = { lat: 38.924, lon: 43.7274, time: new Date(D.ana_sok.time), mag: 5.7 }, ol = e => ({ lat: e.lat, lon: e.lon, mag: e.mag, time: new Date(e.time) });
const hepsi = D.olaylar.concat(D.ana_sok).map(ol), kayma = { lat: 0, lon: 0, mag: 4.5, time: new Date(ms.time.getTime() - 5 * 864e5) };
const hafta = hepsi.concat(kayma), ay = hafta.filter(e => e.mag >= 2.5), gec = hepsi.filter(e => e.time - ms.time > 864e5);

ok(X.omoriDiziBul(L, ms).id === D.ana_sok.id && !X.omoriDiziBul(L, { ...ms, time: new Date(+ms.time + 120e3) }) && !X.omoriDiziBul(L, { ...ms, lat: 40 }), 'ana şok eşleşmesi: ±1 dk ve ≤ 30 km');
ok(X.omoriDiziSec(D, hafta, ms, 48.8, 'emsc') === null, 'haftalık liste diziyi kapsıyor: dosya kullanılmaz (davranış değişmez)');
ok(X.omoriDiziSec(D, ay, ms, 48.8, 'emsc') === D && X.omoriDiziSec(D, gec, ms, 48.8, 'emsc') === D && X.omoriDiziSec(D, [], ms, 48.8, 'emsc') === D, 'M 2,5 kesikli ay, ana şoku içermeyen hafta ve boş liste: dosya kullanılır');
ok(['afad', 'usgs'].every(k => X.omoriDiziSec(D, ay, ms, 48.8, k) === null) && X.omoriDiziSec(D, ay, ms, 101, 'emsc') === null, 'başka kaynakta ya da R > 100 km iken kullanılmaz');
ok(X.omoriDiziSec({ ...D, olay_sayisi: 1 }, ay, ms, 48.8, 'emsc') === null && X.omoriDiziSec({ ...D, surum: 2 }, ay, ms, 48.8, 'emsc') === null && X.omoriDiziSec(null, ay, ms, 48.8, 'emsc') === null, 'bozuk, eksik ya da yok: yüklü liste');

const panel = (events, dizi) => { Object.keys(el).forEach(k => delete el[k]); el.omoriPanel = { _ms: ms, _dizi: dizi }; el.omR = { value: '48.8' }; el.omS = { value: '0.05' }; X.events = events; X.window.__eqGeneratedFor = events; X.window.__eqGenerated = new Date(D.uretim); X.runOmoriPanel(); return el.omOut.innerHTML; };
const oz = h => ({ Mc: (/Mc = ([\d.]+)/.exec(h) || [])[1], N: +(/ N = (\d+)/.exec(h) || [])[1], p: (/<td>p<\/td><td><b>([\d.]+)/.exec(h) || [])[1], T: (/T = ([\d.]+)/.exec(h) || [])[1] });
const a = panel(hafta, D), b = panel(ay, D), c = panel(gec, D), y = panel(ay, null);
ok(oz(a).N >= 100 && !/omDizi/.test(a), 'haftalık liste: panel eskisi gibi', oz(a)); console.log('      ', JSON.stringify({ haftalik: oz(a), ay_ve_dosya: oz(b), ay_dosyasiz: y.replace(/<[^>]+>/g, ' ').slice(0, 130) }));
ok(JSON.stringify(oz(a)) === JSON.stringify(oz(b)) && JSON.stringify(oz(b)) === JSON.stringify(oz(c)), 'dosyayla: Mc, N, p ve T haftalık listeyle aynı', [oz(a), oz(b), oz(c)]);
ok(/id="omDizi"/.test(b) && /artçı dizisi dosyası \(EMSC, M ≥ 1,5/.test(b) && /Hesap artçı dizisi dosyasıyla yapılır/.test(b), 'panel hangi kataloğu kullandığını yazar');
ok(!(oz(y).N >= 30), 'dosya olmasa ay listesiyle N < 30: sonuç engelliydi', oz(y));
ok(/kapsam boşluğu var/.test(panel(ay, { ...D, bosluk: [['2026-12-22T00:00:00Z', '2026-12-22T06:00:00Z']] })), 'kapsam boşluğu uyarısı');
{ const T = oz(panel(ay, { ...D, uretim: '2027-03-01T00:00:00Z' })).T; ok(+T === 40, 'donmuş dosyada gözlem süresi 40 günde kalır', T); }
console.log(`\n${pass} geçti, ${fail} başarısız`); process.exit(fail ? 1 : 0);
