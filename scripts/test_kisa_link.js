// Birim testleri: kısa bağlantı sadeleştirmesi, preset çözümleme/birleştirme ve QR (2026-12-22). Kod index.html'den okunur.
// Kullanım (depo kökünde): node scripts/test_kisa_link.js [index.html]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const ara = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('bulunamadı: ' + a); return src.slice(i, j); };
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('ok  ', m); } else { fail++; console.log('FAIL', m); } };
const pencere = {}, loc = new URL('https://aliosmanoncel.github.io/EQ-LiveTurkiye/index.html');
const ctx = { window: pencere, location: loc, URL, URLSearchParams, history: { replaceState() {} }, sessionStorage: {}, document: {}, console }; vm.createContext(ctx);
const on = ara('<!-- PRESET-BASLA', '<!-- PRESET-BITIR'); vm.runInContext(on.slice(on.indexOf('<script>') + 8, on.lastIndexOf('</script>')), ctx);
vm.runInContext(ara('/* KISA-LINK-BASLA', '/* KISA-LINK-BITIR') + '\nglobalThis.K = { klSadelestir, klSigdir, klMetin, klUrl, klUzaklikKm, KL_HEDEF, klKesisir, klAlan };', ctx);
const K = ctx.K, E = pencere.eqPreset, atar = f => { try { f(); return false; } catch (e) { return true; } };

// SENTETİK Kuril poligonu: kullanıcının kesik bağlantısındaki ilk kenar (44.103,141.978 → 40.596,145.740; 0,007° adım) ve sınırlar korunarak kapatıldı
const kose = [[44.103, 141.978], [40.596, 145.740], [52.9, 165.350], [56.445, 161.2]], kuril = [];
kose.forEach((a, k) => { const b = kose[(k + 1) % 4], n = Math.round(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / 0.0075);
  for (let i = 0; i < n; i++) kuril.push([+(a[0] + (b[0] - a[0]) * i / n).toFixed(3), +(a[1] + (b[1] - a[1]) * i / n).toFixed(3)]); });
const taban = 'lat=48&lng=153&zoom=5&btn=100&rminlat=40.596&rmaxlat=56.445&rminlon=141.978&rmaxlon=165.350&rlimit=20000&rorder=time&rsource=usgs&rchunk=1&rto=2026-12-01';
const uz = m => K.klUrl(taban, m).length, sinir = P => { const t = P.flat(); return [0, 1].flatMap(i => [Math.min(...t.map(p => p[i])), Math.max(...t.map(p => p[i]))]).join(); };
const tamN = uz(K.klMetin([kuril])), r = K.klSigdir([kuril], uz, K.KL_HEDEF);
console.log(`     Kuril: ${kuril.length} → ${r.n} nokta, ${tamN} → ${uz(K.klMetin(r.polys))} karakter, tolerans ${r.tolKm.toFixed(3)} km, sapma ${r.sapmaKm.toFixed(3)} km`);
ok(tamN > 20000 && uz(K.klMetin(r.polys)) <= 1500, 'uzun düz kenarlı poligon ≤ 1500 karaktere iner');
ok(sinir(r.polys) === sinir([kuril]), 'min/maks enlem ve boylam aynen korunur');
ok(kose.every(p => r.polys[0].some(q => q[0] === p[0] && q[1] === p[1])), 'gerçek köşelerin dördü de korunur');

// Eğri kıyı benzeri poligon: sapma bağımsız kaba kuvvetle (her özgün köşe → tüm yeni kenarlar) bildirilen değeri aşmaz
const egri = Array.from({ length: 900 }, (_, i) => { const t = i / 900 * 2 * Math.PI, R = 4 + 0.6 * Math.sin(5 * t) + 0.15 * Math.sin(23 * t); return [39 + R * Math.sin(t) * 0.8, 35 + R * Math.cos(t) * 1.3]; });
const e = K.klSigdir([egri], uz, K.KL_HEDEF), Y = e.polys[0], kaba = Math.max(...egri.map(p => Math.min(...Y.map((a, i) => K.klUzaklikKm(p, a, Y[(i + 1) % Y.length])))));
console.log(`     Eğri: 900 → ${e.n} nokta, tolerans ${e.tolKm.toFixed(2)} km, sapma ${e.sapmaKm.toFixed(2)} km (kaba kuvvet ${kaba.toFixed(2)})`);
ok(uz(K.klMetin(e.polys)) <= 1500 && !K.klKesisir(Y), 'eğri poligon bütçeye sığar, kendini kesmez');
ok(kaba <= e.sapmaKm + 1e-9 && e.sapmaKm <= e.tolKm + 0.12, 'bildirilen sapma kaba kuvvet üst sınırı; tolerans + yuvarlamayı aşmaz');
ok(sinir([Y]) === sinir([egri.map(p => p.map(x => +x.toFixed(3)))]), 'eğri poligonda sınırlar korunur');
// 0–30°K, 0–90°D dikdörtgeni: sin(30°)·π/2 = π/4 sr; kenar bölünmesi alanı değiştirmez
ok(Math.abs(Math.abs(K.klAlan([[0, 0], [30, 0], [30, 90], [0, 90]])) - Math.PI / 4) < 1e-12, 'alan: bilinen küresel dikdörtgen');
ok(Math.abs(K.klAlan(r.polys[0]) / K.klAlan(kuril) - 1) < 5e-4, 'alan: düz kenarlı poligonda sadeleştirme alanı değiştirmez');
const iki = K.klSadelestir([kuril, egri], 1); ok(iki && iki.polys.length === 2, 'çok parçalı poligonda parça sayısı korunur');
ok(K.klSigdir([egri], uz, 260) === null, 'bütçe karşılanamıyorsa biçim bozulmaz, sonuç üretilmez');
// 60°K'de 1° boylam ≈ 55,6 km
ok(Math.abs(K.klUzaklikKm([60, 11], [59, 10], [61, 10]) - 55.6) < 0.1, 'cos(enlem) düzeltmesi');

const P = E.coz({ _not: 'x', rminlat: 38.95, rmaxlat: 39.3, rminlon: 43.58, rmaxlon: 44.21, rpoly: '38.950,43.580;39.300,43.580;39.300,44.210', rsource: 'emsc', zoom: 9 });
ok(!('_not' in P) && P.zoom === '9', 'JSON: açıklama alanı atlanır, sayı metne çevrilir');
ok(E.coz({ rpoly: '1,2;3,4;5,1' }).rmaxlat === '5', 'JSON: sınır yoksa poligondan türetilir');
ok(atar(() => E.coz([])) && atar(() => E.coz({ rminlat: 1 })) && atar(() => E.coz({ rpoly: '1,2;3' })) && atar(() => E.coz({ zoom: {} })), 'JSON: bozuk içerik reddedilir');
const M = E.birlestir(P, new URLSearchParams('preset=x&zoom=7&rpoly=1%2C2%3B3%2C4%3B5%2C1'));
ok(M.zoom === '7' && M.rpoly === '1,2;3,4;5,1' && !('preset' in M), 'URL parametresi preset üzerine yazar; rpoly bir kez çözülür');
ok(!('rcirc' in E.birlestir({ rcirc: '1,2,3' }, new URLSearchParams('rpoly=1,2;3,4;5,1'))), 'URL rpoly, preset dairesinin yerini alır');
ok(!('rpoly' in E.birlestir(P, new URLSearchParams('rcirc=39,43,50'))), 'URL rcirc, preset poligonunun yerini alır');
// Vaka kütüphanesi verisi: listelenen her preset okunur, başlığı ve geçerli işaretleri vardır
const PD = path.join(__dirname, '..', 'presets'), IX = JSON.parse(fs.readFileSync(path.join(PD, 'index.json'), 'utf8')).vakalar;
ok(IX.length > 0 && new Set(IX).size === IX.length, 'index.json: vaka listesi dolu, yinelenen ad yok');
IX.forEach(ad => { const j = JSON.parse(fs.readFileSync(path.join(PD, ad + '.json'), 'utf8')), Q = E.coz(j), v = j._vaka || {};
  // İki tür: deprem vakası (varsayılan) yıl ve işaret ister; "tur": "izleme" tek bir depreme bağlı olmayan izleme bölgesidir, bunun yerine fay ve olay sayısı ister
  const izleme = v.tur === 'izleme', H = v.isaretler || [];
  ok(v.tur === undefined || izleme, `vaka ${ad}: tür tanımlı (yok ya da "izleme")`);
  ok(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(ad) && ['lat', 'lng', 'zoom'].every(k => isFinite(Q[k])) && v.baslik && v.bilgi && (izleme || v.yil), `vaka ${ad}: ad, görünüm, başlık, bilgi${izleme ? '' : ', yıl'}`);
  ok((izleme || H.length > 0) && H.every(s => s.metin && s.kaynak && s.lat >= +Q.rminlat && s.lat <= +Q.rmaxlat && s.lon >= +Q.rminlon && s.lon <= +Q.rmaxlon), `vaka ${ad}: işaretler bölge içinde, kaynaklı${izleme ? ' (zorunlu değil)' : ''}`);
  if (izleme) ok(!v.yil && v.kaynak && ((j._koridor || {}).fay_adlari || []).length > 0 && Number.isInteger(j._olay_sayisi) && Q.rfrom && Q.rto, `izleme bölgesi ${ad}: yıl yok; kaynak, fay adları, sabit tarih aralığı ve beklenen olay sayısı var`); });
console.log(`\n${pass} geçti, ${fail} kaldı`); process.exit(fail ? 1 : 0);
