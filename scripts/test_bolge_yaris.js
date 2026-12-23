// Bölge Analizi: geç gelen eski yanıt hiçbir kaynakta yeni sonucu ezmez; vakanın tarihleri yeni bölgeye geçmez (2026-12-23). Ağ gerekmez.
// Sorgu işlevleri index.html'den okunur ve sahte, elle çözülen yanıtlarla çalıştırılır. Kullanım: node scripts/test_bolge_yaris.js [index.html]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0; const ok = (c, m, e) => { c ? pass++ : fail++; console.log(c ? 'ok  ' : 'FAIL', m, c || e === undefined ? '' : JSON.stringify(e)); };
const fn = ad => { const m = new RegExp('^(?:async )?function ' + ad + '\\(', 'm').exec(src); return m ? src.slice(m.index, src.indexOf('\n}\n', m.index) + 3) : ''; };
const satir = bas => { const i = src.indexOf('\n' + bas); return i < 0 ? '' : src.slice(i + 1, src.indexOf('\n', i + 1)); };
const KOD = [satir('let regionSorguNo'), satir('const regionSorguEski'), satir('const vakaTarihTemizle'), ...['fetchRegionEvents', 'fetchRegionEventsFromAfad', 'fetchRegionEventsFromHKLocal', 'fetchRegionEventsFromHKHistorical',
  'fetchRegionEventsFromScedc', 'fetchRegionEventsLive', 'regionStatikHata', 'regionSorguBasarisiz', 'regionDeselect'].map(fn)].join('\n');
const bekle = () => new Promise(r => setTimeout(r, 5));

function ortam(P) {
  const el = {}, bekleyen = [], hic = () => {}, katman = () => ({ addTo() { return this; }, bindPopup() { return this; } });
  const oge = id => el[id] || (el[id] = { value: '', innerHTML: '', style: {}, classList: { add: hic, remove: hic, toggle: hic }, checked: false });
  const c = { console, Date, Math, Map, Set, Object, Array, Promise, Number, String, JSON, Error, isFinite, Response, setTimeout, el, bekleyen, durum: [], window: { eqPreset: { P: P || null, tarih: P ? { rfrom: P.rfrom || '', rto: P.rto || '' } : null } },
    document: { getElementById: oge }, L: { layerGroup: katman, circleMarker: katman }, map: { removeLayer: hic, off: hic, dragging: { enable: hic }, getContainer: () => ({ style: {} }) },
    scedcLoadYear: async () => ({ rows: olay(7).map(e => ({ ...e, t: Date.UTC(2026, 11, 20), et: 'eq', mt: 'l' })) }), SCEDC_MT: { l: 'ML' }, fetchTimeout: url => new Promise((coz, red) => bekleyen.push({ url, coz: j => coz({ ok: true, status: 200, json: async () => j, text: async () => j }), red })),
    parseEMSCText: t => t.split('\n').filter(x => x.includes('|')).map(x => ({ lat: 39, lon: 43, mag: 2, dep: 5, time: new Date(), place: x })), parseGeoJSON: j => j.features,
    historicalMode: false, regionSource: 'emsc', hours: 2160, regionEvents: [], regionRect: { getBounds: () => B }, regionLayer: null, regionLoading: false, regionIsPolygon: false, regionIsCircle: false, regionCircleCenter: null, regionCircleRadiusKm: null,
    regionChunkInfo: null, regionChunkInfoOnceki: null, regionSonucEski: null, regionVeriDurumu: null, regionPolyCounts: null, regionCapped: false, regionOrderUsed: '', regionWindowStart: null, regionWindowEnd: null, regionPencereSecili: false, regionPencereTarih: null, regionSonCanli: null,
    regionReferans: null, regionActive: false, regionDeclusterOn: false, gk74Cache: null, regionCtx: null, polygonActive: false, polygonPreview: null, polygonMarkers: [], polygonPoints: [], vakaSon: null, events: [],
    hkLocalCache: null, hkHistoricalCache: null, scedcManifest: null, scedcLastMeta: null, VISUAL_SAMPLE_CAP: 1e9, GORSEL_KORU_M: 4, HOURS_LABEL: {},
    regionPolys: () => null, regionReferansAday: () => false, regionURL: () => new URL('https://x/'), depSuzgec: () => () => true, depNum: x => x, depTxt: x => x, depNotu: () => '', dkSatir: () => '', dfmt: String, utcZaman: t => new Date(t), getEqUrl: () => 'afad',
    gorselOrneklem: x => x, pmsrLinkHtml: () => '', htmlKacis: x => x, regionOncekiSonuc: () => null, tmAnyOpen: () => false, liveEv: () => [], regionMouseMove: hic, polygonMapClick: hic };
  c.setStatus = t => c.durum.push(t);
  ['renderChunkLog', 'vakaOlay', 'syncDeclusterBtn', 'renderRegionInfo', 'renderTimeMag', 'syncRegionURL', 'syncRegionCtxRow', 'clearRegionURL', 'vakaKaldir', 'bolgeTarihNotu'].forEach(k => { c[k] = hic; });
  vm.createContext(c); vm.runInContext(KOD, c); return c;
}
const B = { getSouth: () => 30, getNorth: () => 45, getWest: () => 20, getEast: () => 120 };
const olay = n => Array.from({ length: n }, (_, i) => ({ lat: 39, lon: 43, dep: 5, depth_km: 5, mag: 2, ml: 2, mw: 5, year: 2000, time: '2026-12-20T00:00:00' }));
const emsc = n => Array.from({ length: n }, (_, i) => 'a|b' + i).join('\n');

let bitti = false; process.on('exit', k => { if (!bitti && !k) { console.log('FAIL test yarıda kaldı (askıda kalan sorgu)'); process.exitCode = 1; } });
(async () => {
  // 1. Her kaynakta: yavaş eski sorgu (7 olay), ardından EMSC (3 olay). Önce EMSC yanıtı, sonra eski yanıt gelir.
  const ESKI = { emsc: emsc(7), usgs: { features: olay(7).map(e => ({ ...e, time: new Date(e.time) })) }, afad: { generated: '2026-12-23T00:00:00Z', events: olay(7) }, hk_local: { events: olay(7), meta: { year_range: [1970, 2011] } }, hk_historical: { events: olay(7), meta: { year_range: [1067, 2005] } },
    scedc: { source: { area: { lat_min: 32, lat_max: 37, lon_min: 20, lon_max: 120 } }, current: { 2026: 's' }, snapshots: [{ id: 's', files: [{ year: 2026, first_event: '2026-01-01T00:00:00', last_event: '2026-12-22T00:00:00', processed: { path: 'x', sha256_gz: 'x' }, status: 'final' }] }] } };
  for (const k of Object.keys(ESKI)) {
    const c = ortam(); c.regionSource = k; const a = c.fetchRegionEvents(B); await bekle(); c.regionSource = 'emsc'; const b = c.fetchRegionEvents(B); await bekle();
    c.bekleyen[1].coz(emsc(3)); await b; const ara = c.regionEvents.length, v = JSON.stringify(c.regionVeriDurumu);
    c.bekleyen[0].coz(ESKI[k]); await a;
    ok(ara === 3 && c.regionEvents.length === 3 && JSON.stringify(c.regionVeriDurumu) === v && c.regionSonucEski === null, `${k}: geç gelen eski yanıt yeni sonucu ezmez`, [ara, c.regionEvents.length, c.regionVeriDurumu, c.regionSonucEski]);
  }
  // 2. Eski sorgunun hatası da yeni sonucu değiştirmez (SCEDC hatada listeyi boşaltır)
  for (const k of Object.keys(ESKI)) {
    const c = ortam(); c.regionSource = k; const a = c.fetchRegionEvents(B); await bekle(); c.regionSource = 'emsc'; const b = c.fetchRegionEvents(B); await bekle();
    c.bekleyen[1].coz(emsc(3)); await b; c.bekleyen[0].red(new Error('ağ')); await a;
    ok(c.regionEvents.length === 3 && c.regionSonucEski === null && c.regionVeriDurumu.saglayici === 'emsc', `${k}: eski sorgunun hatası yeni sonucu değiştirmez`, [c.regionEvents.length, c.regionSonucEski]);
  }
  // 3. Eski sorgu bitince yükleme durumu, süren yeni sorgu için korunur
  { const c = ortam(), a = c.fetchRegionEvents(B); await bekle(); const b = c.fetchRegionEvents(B); await bekle(); c.bekleyen[0].coz(emsc(7)); await a; const s = c.regionLoading; c.bekleyen[1].coz(emsc(3)); await b;
    ok(s === true && c.regionLoading === false, 'yükleme durumu yalnız son sorguyla kapanır', [s, c.regionLoading]); }
  // 4. Bölge sorgu sürerken kaldırılırsa: yükleme durumu hemen kapanır, yanıt ve hata yazılmaz
  for (const tur of ['coz', 'red']) { const c = ortam(), a = c.fetchRegionEvents(B); await bekle(); c.regionDeselect(); const s = c.regionLoading; c.bekleyen[0][tur](tur === 'coz' ? emsc(7) : new Error('ağ')); await a;
    ok(s === false && !c.regionLoading && c.regionEvents.length === 0 && !c.regionWindowStart && !c.regionSonucEski, `bölge kaldırıldı, sonra ${tur === 'coz' ? 'yanıt' : 'hata'} geldi: hiçbir şey yazılmaz`, [s, c.regionEvents.length, c.regionSonucEski]); }
  // 5. Parça günlüğü: eski tek sorgunun yanıtı, yeni parçalı sorgunun günlüğünü silmez
  { const c = ortam(), a = c.fetchRegionEvents(B); await bekle(); c.el.regionChunked = { checked: true }; c.fetchEmscChunked = async () => ({ events: [], info: { provider: 'emsc', nUnique: 0, complete: true, total: 0, plan: [] } });
    await c.fetchRegionEvents(B); const g = c.regionChunkInfo; c.bekleyen[0].coz(emsc(7)); await a; ok(g && c.regionChunkInfo === g, 'parça günlüğü eski yanıtla silinmez'); }
  // 5b. Parçalı sorgu uçtan uca: gerçek fetchEmscChunked + lab/emsc-parcali/emsc_chunk.js; yalnız ağ sahte. Son sayım isteği (/count, indirme bittikten sonra) elde tutulur.
  { const KAYIT = [1, 2, 3, 4, 5, 6, 7].map(i => `2026-12-2${i <= 4 ? 0 : 1}_${i}|2026-12-${i <= 4 ? 20 : 21}T0${i}:00:00.0Z|39|43`);
    const parcali = () => { const c = ortam(); c.window.EmscChunk = require('../lab/emsc-parcali/emsc_chunk.js'); c.confirm = () => true; c.tut = false; c.elde = []; c.gunluk = [];
      vm.runInContext('const emscChunkCache = new Map();\n' + fn('fetchEmscChunked'), c);
      c.setTimeout = f => setTimeout(f, 0); c.renderChunkLog = () => c.gunluk.push(c.regionChunkInfo && c.regionChunkInfo.nUnique);
      c.fetchTimeout = url => { const q = new URL(url).searchParams, z = k => Date.parse(q.get(k).replace(/Z?$/, 'Z')), L = KAYIT.filter(l => { const t = Date.parse(l.split('|')[1]); return t >= z('starttime') && t < z('endtime'); });
        const say = /\/count\?/.test(url), y = { ok: true, status: 200, text: async () => say ? `<Counts><Events>${L.length}</Events></Counts>` : L.join('\n') };
        return say && c.tut && ++c.sayim === 2 ? new Promise(r => c.elde.push(() => r(y))) : Promise.resolve(y); };
      return c; };
    const ayar = (c, bas, parca) => { c.document.getElementById('regionDateFrom').value = bas; c.document.getElementById('regionDateTo').value = '2026-12-22'; c.document.getElementById('regionChunked').checked = parca; };
    const eskiBaslat = async c => { ayar(c, '2026-12-19', true); c.tut = true; c.sayim = 0; const a = c.fetchRegionEvents(B); for (let i = 0; i < 100 && !c.elde.length; i++) await bekle(); if (!c.elde.length) throw new Error('eski parçalı sorgu elde tutulamadı'); c.tut = false; return [a]; };   // dizi: async işlev promise'i beklemesin
    const g = c => [c.regionEvents.length, c.regionChunkInfo && c.regionChunkInfo.nUnique, c.regionLoading, c.regionSonucEski];
    { const c = parcali(); ayar(c, '2026-12-19', true); await c.fetchRegionEvents(B); ok(c.regionEvents.length === 7 && c.regionChunkInfo.nUnique === 7 && c.regionChunkInfo.complete, 'parçalı sorgu (denetim): 7 olay, günlük 7', g(c)); }
    { const c = parcali(), [a] = await eskiBaslat(c); ayar(c, '2026-12-21', true); await c.fetchRegionEvents(B); const once = g(c), I = c.regionChunkInfo, n = c.gunluk.length; c.elde[0](); await a;
      ok(once[0] === 3 && once[1] === 3 && c.regionChunkInfo === I && c.gunluk.length === n && JSON.stringify(g(c)) === JSON.stringify(once), 'parçalı → parçalı: eski yanıt olayları ve parça günlüğünü değiştirmez', [once, g(c)]); }
    { const c = parcali(), [a] = await eskiBaslat(c); ayar(c, '2026-12-21', false); await c.fetchRegionEvents(B); const once = g(c), n = c.gunluk.length; c.elde[0](); await a;
      ok(once[0] === 3 && once[1] === null && c.gunluk.length === n && JSON.stringify(g(c)) === JSON.stringify(once), 'parçalı → tek sorgu: eski parça günlüğü geri gelmez', [once, g(c)]); }
    { const c = parcali(), [a] = await eskiBaslat(c); c.regionDeselect(); const n = c.gunluk.length; c.elde[0](); await a;
      ok(c.gunluk.length === n && JSON.stringify(g(c)) === '[0,null,false,null]' && !c.regionWindowStart, 'parçalı sorgu sürerken bölge kaldırıldı: olay, günlük ve pencere yazılmaz', g(c)); } }
  // 6. Tarihler: iki alan ayrı değerlendirilir
  const P = { rfrom: '2025-12-22', rto: '2026-12-22' }, tarih = (vaka, a, b) => { const c = ortam(vaka); c.document.getElementById('regionDateFrom').value = a; c.document.getElementById('regionDateTo').value = b; c.regionDeselect(); return [c.el.regionDateFrom.value, c.el.regionDateTo.value].join('/'); };
  ok(tarih(P, P.rfrom, P.rto) === '/', 'dokunulmamış vaka tarihleri silinir', tarih(P, P.rfrom, P.rto));
  ok(tarih(P, '2026-12-19', P.rto) === '2026-12-19/', 'yalnız başlangıç değişti: vakanın bitişi silinir, kullanıcının başlangıcı kalır', tarih(P, '2026-12-19', P.rto));
  ok(tarih(P, P.rfrom, '2026-06-30') === '/2026-06-30', 'yalnız bitiş değişti: vakanın başlangıcı silinir', tarih(P, P.rfrom, '2026-06-30'));
  ok(tarih(P, '2026-01-01', '2026-02-01') === '2026-01-01/2026-02-01', 'iki tarih de kullanıcının: ikisi de kalır');
  ok(tarih(null, P.rfrom, P.rto) === P.rfrom + '/' + P.rto, 'vaka yok: kullanıcının tarihlerine dokunulmaz');
  console.log(`\n${pass} geçti, ${fail} başarısız`); bitti = true; process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
