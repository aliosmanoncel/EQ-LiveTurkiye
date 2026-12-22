// EMSC canlı akışı (ana site, 2026-12-22): gerçek mesaj biçimi, create/update ayrımı, silme, çift sayım. Ağ gerekmez.
// Kullanım (depo kökünde): node scripts/test_canli_akis.js [index.html]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const s = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0; const ok = (c, m, a) => { if (c) { pass++; console.log('ok  ', m); } else { fail++; console.log('FAIL', m, a !== undefined ? JSON.stringify(a) : ''); } };
const islev = ad => { const i = s.indexOf('function ' + ad + '('); let d = 0, j = s.indexOf('{', i); for (; ; j++) { if (s[j] === '{') d++; if (s[j] === '}' && --d === 0) break; } return s.slice(i, j + 1); };
const blok = s.slice(s.indexOf('/* CANLI-AKIS-BASLA'), s.indexOf('/* CANLI-AKIS-BITIR */'));
function ortam(o = {}) {
  const el = { textContent: '0' }, isaret = new Set(), cizim = [], uyari = [];
  const c = { Date, Math, console: { warn: (...a) => uyari.push(a) }, setBadge() {}, setTimeout() {}, EMSC_WS: '', document: { getElementById: () => el }, el, isaret, cizim, uyari,
    WebSocket: function () { c.sok = this; }, renderHeat: l => cizim.push(l.length), updateStats() {}, renderTimeMag() {},
    L: { circleMarker: (ll, op) => { const m = { ll, op, bindPopup(h) { m.html = h; return m; }, addTo() { isaret.add(m); return m; }, openPopup() { m.acildi = true; return m; } }; return m; } } };
  c.window = c; vm.createContext(c);
  vm.runInContext(`var ws=null, events=[], liveEvents=[], liveCount=0, liveMarkers={removeLayer:m=>isaret.delete(m)}, hours=2160, minMag=3, src='emsc', historicalMode=false;
    var TURKEY={minLat:10,maxLat:75,minLon:-45,maxLon:120};` + ['inTurkey', 'depNum', 'depTxt', 'haversineKm', 'liveEv'].map(islev).join('\n') + blok + islev('connectWS') + '\nconnectWS();', c);
  Object.assign(c, o); c.gonder = m => c.sok.onmessage({ data: typeof m === 'string' ? m : JSON.stringify(m) }); return c;
}
const t = dk => new Date(Date.now() - dk * 60e3).toISOString();
const M = (action, unid, mag, ek = {}) => { const p = { source_catalog: 'EMSC-RTS', lastupdate: t(5), time: t(10), flynn_region: 'EASTERN TURKEY', lat: 39, lon: 43.7, depth: 7, evtype: 'ke', auth: 'AFAD', mag, magtype: 'ml', unid, ...ek };
  return { action, data: { type: 'Feature', geometry: { type: 'Point', coordinates: [p.lon, p.lat, -p.depth] }, id: unid, properties: p } }; };
const A = '20261222_0000901', B = '20261222_0000902';

let c = ortam();
c.gonder(M('create', A, 3.4));
ok(c.liveEvents.length === 1 && c.el.textContent === 1 && c.liveEvents[0].lat === 39 && c.liveEvents[0].mag === 3.4, 'gerçek biçim (data.properties) okunur, sayaç +1');
ok(c.isaret.size === 1 && /YENİ/.test([...c.isaret][0].html) && [...c.isaret][0].acildi, 'create: YENİ işareti');
c.gonder(M('create', A, 3.4, { lastupdate: t(4) }));
ok(c.el.textContent === 1 && c.isaret.size === 1, 'aynı unid ile ikinci create sayacı artırmaz');
c.gonder(M('update', A, 4.2, { lastupdate: t(3), lat: 39.1 }));
ok(c.liveEvents.length === 1 && c.el.textContent === 1 && c.liveEvents[0].mag === 4.2 && c.liveEvents[0].lat === 39.1, 'update: yerinde güncellenir, sayaç artmaz');
ok(c.isaret.size === 1 && !/YENİ/.test([...c.isaret][0].html) && !/new-eq/.test([...c.isaret][0].op.className) && !([...c.isaret][0].acildi), 'update: YENİ yazılmaz, pencere açılmaz');
c.gonder(M('update', A, 3.0, { lastupdate: t(9) }));
ok(c.liveEvents[0].mag === 4.2, 'sırası karışmış eski revizyon yok sayılır');
c.gonder(M('update', A, 2.4, { lastupdate: t(2) }));
ok(c.liveEvents.length === 0 && c.el.textContent === 0 && c.isaret.size === 0, 'eşiğin (M 3,0) altına düşen olay, işareti ve sayaçtaki payı silinir');
c.gonder(M('create', B, 3.5)); c.gonder(M('update', B, 3.5, { lastupdate: t(2), lat: 5 }));
ok(c.liveEvents.length === 0 && c.isaret.size === 0, 'kapsam dışına taşınan olay silinir');

c = ortam();
c.gonder(M('update', '20261206_0000305', 3.9, { time: t(16 * 1440) }));
ok(c.liveEvents.length === 0 && c.el.textContent === '0' && c.isaret.size === 0 && c.cizim.length === 0, 'yüklü olmayan unid için update yok sayılır');
for (let k = 0; k < 500; k++) c.gonder(M('update', '20261222_' + String(k).padStart(7, '0'), 3.5, { lat: -20 }));
ok(vm.runInContext('canliRev.has("20261222_0000001") || canliRev.size > 1', c) === false, 'kapsam dışı ve bilinmeyen 500 güncelleme canliRev\'de birikmez');
c.gonder(M('create', A, 2.0)); c.gonder(M('create', B, 4, { lat: -20 }));
ok(c.liveEvents.length === 0, 'eşik altı ve kapsam dışı create alınmaz');
c.hours = 1; c.gonder(M('create', A, 4, { time: t(130), lastupdate: t(1) })); ok(c.liveEvents.length === 0, 'pencereden eski olayın geç create mesajı alınmaz');

c = ortam(); c.gonder(M('create', A, 3.4)); c.gonder(M('update', A, 2.0, { lastupdate: undefined })); c.gonder(M('update', A, 3.4, { lastupdate: t(6) }));
ok(c.liveEvents.length === 0 && vm.runInContext(`canliRev.get('${A}').lu`, c) > Date.now() - 6 * 60e3, 'lastupdate\'siz revizyon işlenir; sıra korumasını sıfırlamaz');

c = ortam(); const dizi = c.events; const yuk = (unid, mag) => ({ unid, lat: 39, lon: 43.7, mag, mw: mag, dep: 7, province: 'Van', time: new Date(Date.now() - 600e3) });
c.events.push(yuk(A, 3.6), yuk(B, 3.2));
c.gonder(M('update', A, 3.8)); ok(c.events[0].mag === 3.8 && c.events[0].mw === 3.8 && c.events[0].province === 'Van' && c.el.textContent === 0 && c.isaret.size === 0, 'yüklü listedeki olay yerinde güncellenir (sayaç ve işaret yok)');
c.gonder(M('update', B, 2.1)); ok(c.events.length === 1 && c.events === dizi, 'yüklü listedeki olay eşik altına düşünce silinir; dizi kimliği korunur');
let yeni = [yuk(A, 3.6), yuk(B, 3.2)]; c.canliRevizyonUygula(yeni, Date.now() - 3600e3);
ok(yeni.length === 1 && yeni[0].mag === 3.8, 'eski depo dosyası yeniden yüklenince eski değer geri gelmez');
yeni = [yuk(B, 3.3)]; c.canliRevizyonUygula(yeni, Date.now()); ok(yeni.length === 1 && yeni[0].mag === 3.3, 'revizyondan yeni depo dosyası esas alınır');

c = ortam(); c.gonder(M('create', A, 3.4)); ok(c.liveEv().length === 1, 'canlı olay listelere girer');
c.events = [yuk(A, 3.4)]; ok(c.liveEv().length === 0, 'yeniden yüklemede gelen aynı unid iki kez sayılmaz');
c.events = [{ eid: 'us7000abcd', lat: 39.2, lon: 43.6, mag: 3.5, time: new Date(+c.liveEvents[0].time + 3000) }]; ok(c.liveEv().length === 0, 'USGS karşılığı (≤ 16 s, ≤ 100 km) iki kez sayılmaz');
c.events = []; c.minMag = 4.5; ok(c.liveEv().length === 0, 'eşik yükselince canlı olay listelere girmez'); c.minMag = 0; c.historicalMode = true; ok(c.liveEv().length === 0, 'tarihsel kataloğa canlı olay karışmaz');
c.historicalMode = false; c.minMag = 3; c.src = 'afad'; ok(c.liveEv().length === 0, 'AFAD görünümüne EMSC canlı olayı karışmaz (F0)');
ok((() => { try { JSON.stringify(c.liveEvents); return true; } catch (e) { return false; } })(), 'canlı olaylar JSON\'a aktarılabilir');

c = ortam(); c.gonder({ action: 'create', data: M('create', A, 3.4).data.properties }); ok(c.liveEvents.length === 1, 'düz biçim de okunur');
c.gonder('bozuk{'); c.gonder({ action: 'create' }); c.gonder(M('create', B, null)); ok(c.liveEvents.length === 1 && c.uyari.length === 1, 'bozuk ya da eksik mesaj listeyi etkilemez; hata konsola yazılır');
const lu = s.slice(s.indexOf('async function loadData('), s.indexOf('events = all;'));
ok(/unid\s*: e\.id \|\| null/.test(lu) && /canliRevizyonUygula\(all, Date\.parse\(json\.generated\)\)/.test(lu), 'loadData unid\'i korur ve revizyonları uygular');
ok(!/localStorage|sessionStorage/.test(blok), 'tarayıcı deposu kullanılmaz');
console.log(`\n${pass} geçti, ${fail} başarısız`); process.exit(fail ? 1 : 0);
