// Bölge Analizi kutusu: UTC saatler, "seçilen tarihler" etiketi, AFAD zamanlarının UTC okunması (2026-12-23). Ağ gerekmez.
// Kullanım (depo kökünde): node scripts/test_bolge_saat.js [index.html]
'use strict';
process.env.TZ = 'Europe/Istanbul';   // hata yalnız UTC dışı saat diliminde görünür
const fs = require('fs'), path = require('path'), vm = require('vm');
const s = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0; const ok = (c, m, a) => { if (c) { pass++; console.log('ok  ', m); } else { fail++; console.log('FAIL', m, a !== undefined ? JSON.stringify(a) : ''); } };
const al = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error(a); return s.slice(i, j); };
ok(new Date('2023-02-06T01:17:34').toISOString() === '2023-02-05T22:17:34.000Z', 'sınama ortamı İstanbul saatinde');

function kutu(o) {   // renderRegionInfo'yu gerçek kodla, sahte çevreyle çalıştırır
  const el = {}, c = { Date, Math, Object, document: { getElementById: k => el[k] || (el[k] = { value: '', innerHTML: '' }) }, el, window: {}, historicalMode: false, hours: 2160, regionSource: 'usgs', regionRect: {}, regionEvents: [],
    regionPencereSecili: false, scedcLastMeta: null, regionDeclusterOn: false, regionSonucEski: null, regionOrderUsed: 'time', regionCapped: false,
    regionSourceLabel: () => 'X', regionVeriKaynagi: () => 'usgs', regionBoundsLine: () => 'B', syncRegionCtxRow() {}, applyGk74Filter: e => e, regionAreaKm2: () => null, regionCatalog: () => ({ method: 'none', note: null }), catLabel: () => 'Ham',
    dkOzetSatiri: () => '', usgsKaynakQcSatiri: () => '', computeRegionStatsLine: () => 'S', syncDeclusterBtn() {}, syncCatRow() {}, htmlKacis: x => x, ...o };
  vm.createContext(c); vm.runInContext(al('const HOURS_LABEL =', '\n\n') + '\n' + al("let sonKutu = ''", '\nfunction regionSelectStart()') + '\nrenderRegionInfo();', c); return el.regionInfo.innerHTML;
}
const G = t => new Date(t), cal = { regionWindowStart: G('1976-01-01T00:00:00Z'), regionWindowEnd: G('2026-12-01T23:59:59Z'), regionEvents: [{ time: G('1976-11-24T12:22:18Z') }, { time: G('2018-07-21T06:15:00Z') }] };
let h = kutu({ ...cal, regionPencereSecili: true });
ok(h.includes('Pencere: seçilen tarihler (01 Oca 1976 00:00 – 01 Ara 2026 23:59 UTC)'), 'elle seçilen tarih: "seçilen tarihler" ve seçilen UTC günleri', h);
ok(h.includes('Gösterilen: 24 Kas 1976 12:22 – 21 Tem 2018 06:15 UTC (2 deprem)'), 'Çaldıran 1976 kutuda 12:22 UTC (vaka kutusuyla aynı)', h);
const p = { regionWindowStart: G('2026-09-23T21:00:00Z'), regionWindowEnd: G('2026-12-22T21:00:00Z') };
ok(kutu(p).includes('Pencere: 90 gün (23 Eyl 2026 21:00 – 22 Ara 2026 21:00 UTC)'), 'tarih seçilmemişse üst düğmenin penceresi (90 gün)', kutu(p));
ok(kutu({ ...p, hours: 24 }).includes('Pencere: 24 saat ('), '24 saat düğmesi');
ok(kutu({ ...p, regionSource: 'afad', regionPencereSecili: true, hours: 720 }).includes('Pencere: 1 ay ('), 'AFAD tarih kutusunu kullanmaz: etiket düğmeden');
ok(kutu({ regionSource: 'hk_local', regionWindowStart: G('1970-01-01T00:00:00Z'), regionWindowEnd: G('2011-12-31T23:00:00Z') }).includes('HK Yerel Katalog (1970–2011)'), 'katalog yılları UTC');

const c2 = { Date }; vm.createContext(c2); const Z = vm.runInContext(al('const HOURS_LABEL =', '\n\n') + '\nutcZaman', c2);
ok(Z('2026-12-22T16:45:45').toISOString() === '2026-12-22T16:45:45.000Z', 'AFAD eksiz zaman UTC okunur');
ok(Z('2026-12-22T16:45:45Z').getTime() === Z('2026-12-22T19:45:45+03:00').getTime() && Z(0).getTime() === 0, 'ekli zaman ve sayı değişmez');
ok(/time: utcZaman\(e\.time\)/.test(al('async function fetchRegionEventsFromAfad(', '\n}\n')), 'AFAD bölge sorgusu utcZaman kullanır');
ok(!/\$\{dfmt\(e\.time\)\}(?! UTC)/.test(s) && (s.match(/\$\{dfmt\(e\.time\)\} UTC/g) || []).length === 9, 'bölge olaylarının açılır pencereleri UTC yazar');
ok(/regionPencereSecili = !!\(dateFromVal \|\| dateToVal\)/.test(al('async function fetchRegionEventsLive(', '\n}\n')), 'etiket son başarılı canlı sorgudan alınır');
{ // Tarihsel katalog: gerçek dosyayla; ISC kayıtları UTC okunur, pencere sayıları değişmez
  const ev = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'eq_historical.json'), 'utf8')).events, c3 = { Date, depNum: x => x };
  vm.createContext(c3); const F = vm.runInContext(al('const HOURS_LABEL =', '\n\n') + '\n' + al('function filterHistoricalWindow(', '\n}\n') + '\n}\nfilterHistoricalWindow', c3);
  const say = (a, b) => { const o = F({ events: ev }, null, a, b); return Array.isArray(o) ? o : o.events || o.winEvents; };
  const isc = ev.find(e => e.src === 'ISC'), y = say(1900, 1997), bul = y.find(e => e.id === isc.id);
  ok(!/Z$/.test(isc.time) && bul && bul.time.toISOString().slice(0, 19) === isc.time.slice(0, 19), 'ISC olayının saati UTC (İstanbul tarayıcısında kaymaz)', [isc.time, bul && bul.time]);
  const eski = ev.filter(e => e.src === 'ISC' && e.mag > 0).length; ok(y.length === eski, `1900–1997 penceresinde ISC olay sayısı aynı (${eski})`, y.length);
}
console.log(`\n${pass} geçti, ${fail} başarısız`); process.exit(fail ? 1 : 0);
