// Birim testleri: "Kendi vakalarım" (2026-12-23): kayıt, denetim, çakışma, bozuk kayıt, paylaşım adresi. Kod index.html'den okunur.
// Kullanım (depo kökünde): node scripts/test_kendi_vakam.js [index.html]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const ara = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('bulunamadı: ' + a); return src.slice(i, j); };
let pass = 0, fail = 0; const ok = (c, m, e) => { if (c) { pass++; console.log('ok  ', m); } else { fail++; console.log('FAIL', m, e === undefined ? '' : JSON.stringify(e)); } };
const PRESET = (() => { const t = ara('<!-- PRESET-BASLA', '<!-- PRESET-BITIR'); return t.slice(t.indexOf('<script>') + 8, t.lastIndexOf('</script>')); })();
const LIB = ara('const klKisaAd =', '\nfunction klAd()') + '\n' + ara('const KL_ACIKLAMA =', '\n') + '\n' + ara('const VAKA_KATMAN =', '\n') + '\n' + ara('const vakaDil =', '\n') + '\n' + ara('/* KENDI-VAKAM-BASLA', 'function vakaBildir(');
const depo = (ilk = {}) => { const m = new Map(Object.entries(ilk)); return { m, getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => m.delete(k) }; };
function ac(sorgu = '', ls = depo(), dil = 'tr') {
  const loc = new URL('https://aliosmanoncel.github.io/EQ-LiveTurkiye/' + sorgu), dinle = {}, istek = [], uyari = [];
  const el = () => ({ style: {}, setAttribute() {}, appendChild() {}, remove() {}, set textContent(v) { uyari.push(v); } });
  const document = { readyState: 'complete', documentElement: el(), body: el(), createElement: el, addEventListener: (t, f) => { (dinle[t] = dinle[t] || []).push(f); } };
  const history = { replaceState(s, t, u) { if (u) loc.href = new URL(u, loc.href).href; } };
  const window = { dispatchEvent() {}, stop() { istek.push('stop'); }, addEventListener() {}, eqDil: { d: dil } };
  const c = { window, location: loc, URL, URLSearchParams, history, document, localStorage: ls, sessionStorage: depo(), console, Event: class {}, AbortController, setTimeout: () => 0, clearTimeout() {}, fetch: u => { istek.push(u); return new Promise(() => {}); } };
  vm.createContext(c); vm.runInContext(PRESET, c); const K = vm.runInContext(LIB + ';({ vakaDenetle, vakaKendiEkle, vakaKendi })', c);
  return { E: window.eqPreset, K, loc, istek, uyari, ls, hazir: () => (dinle.DOMContentLoaded || []).forEach(f => f()) };
}
const hata = f => { try { f(); return null; } catch (e) { return e.message; } }, kopya = o => JSON.parse(JSON.stringify(o));
const B = { lat: 39.12, lng: 43.9, zoom: 9, rminlat: 38.95, rmaxlat: 39.3, rminlon: 43.58, rmaxlon: 44.21, rsource: 'usgs', rfrom: '1976-01-01', rto: '2026-12-01', rpoly: '38.9512345,43.58;39.3,43.58;39.3,44.21;38.95,44.21', _olay_sayisi: 27, _vaka: { baslik: 'Van Gölü çevresi', bilgi: 'USGS' } };

// 1) Denetim
let o = ac(), t = o.K.vakaDenetle(B);
ok(t._vaka.baslik === 'Van Gölü çevresi' && t._olay_sayisi === 27 && t.rpoly === B.rpoly, 'geçerli vaka: başlık, olay sayısı ve poligon (tam duyarlık) korunur');
ok(JSON.stringify(o.K.vakaDenetle(kopya(t))) === JSON.stringify(t), 'denetim yinelenince sonuç değişmez (indir → yükle aynı kaydı verir)');
const kotu = { 'bölge yok': { lat: 39, lng: 43, zoom: 8 }, 'ters sınır': { ...B, rminlat: 40 }, 'enlem > 90': { ...B, rpoly: undefined, rmaxlat: 95 }, 'görünüm yok': { ...B, zoom: undefined }, 'boş zoom': { ...B, zoom: ' ' }, 'dizi': [1], 'null': null, 'metin': 'x', 'iç içe nesne': { ...B, rsource: {} }, 'tanınmayan ad': { ...B, 'a b<': 1 }, 'aşırı uzun değer': { ...B, rsource: 'x'.repeat(201) }, 'bozuk poligon': { ...B, rpoly: '1,2;3' } };
Object.entries(kotu).forEach(([ad, j]) => { const j2 = j && !Array.isArray(j) && typeof j === 'object' ? Object.fromEntries(Object.entries(j).filter(x => x[1] !== undefined)) : j; ok(hata(() => o.K.vakaDenetle(j2)), 'reddedilir: ' + ad); });
t = o.K.vakaDenetle({ ...B, lang: 'en', izle: 1, vs30: '39,43', preset: 'x', _gizli: 'y' });
ok(!['lang', 'izle', 'vs30', 'preset', '_gizli'].some(k => k in t), 'dil, izleme, VS30 ve bilinmeyen "_" alanları kaydedilmez');
t = o.K.vakaDenetle({ ...B, _vaka: { baslik: 'x'.repeat(500), aciklama: { a: 1 }, katmanlar: ['labels', 'vs30', 'constructor', 5], isaretler: [{ lat: 39, lon: 43, metin: 'A', html: '<b>' }, { lat: 'x', lon: 1, metin: 'B' }, null], kod: 'z' } });
ok(t._vaka.baslik.length === 80 && !('aciklama' in t._vaka) && !('kod' in t._vaka) && t._vaka.katmanlar.join() === 'labels', 'vaka metinleri kısaltılır; tanınmayan alan ve katman atılır');
ok(t._vaka.isaretler.length === 1 && !('html' in t._vaka.isaretler[0]), 'yalnız geçerli işaretler alınır');
ok(o.K.vakaDenetle({ ...B, _vaka: undefined }, 'dosyam')._vaka.baslik === 'dosyam', 'başlık yoksa dosya adı kullanılır');
const en = ac('', depo(), 'en'); ok(!/[çğıöşüÇĞİÖŞÜ]/.test(Object.entries(kotu).map(([, j]) => hata(() => en.K.vakaDenetle(j && !Array.isArray(j) && typeof j === 'object' ? kopya(j) : j))).join()), 'İngilizce kipte denetim iletileri İngilizce');
fs.readdirSync(path.join(__dirname, '..', 'presets')).filter(f => f.startsWith('caldiran') && f.endsWith('.json')).forEach(f => { const j = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'presets', f), 'utf8')), y = o.K.vakaDenetle(j);
  ok(JSON.stringify(o.E.coz(y)) === JSON.stringify(o.E.coz(j)) && y._vaka.isaretler.length === j._vaka.isaretler.length, `yayımlanmış ${f} kendi vaka olarak kayıpsız yüklenebilir`); });

// 2) Kayıt
o = ac(); t = o.K.vakaDenetle(B); let s = o.K.vakaKendiEkle([t]);
ok(s.eklenen[0] === '_benim-van-golu-cevresi' && o.K.vakaKendi().length === 1, 'kayıt adı başlıktan üretilir', s);
ok(o.K.vakaKendiEkle([kopya(t)]).ayni === 1 && o.K.vakaKendi().length === 1, 'birebir aynı kayıt ikinci kez eklenmez');
const once = JSON.stringify(o.K.vakaKendi()[0].j); s = o.K.vakaKendiEkle([o.K.vakaDenetle({ ...B, zoom: 7 }), o.K.vakaDenetle({ ...B, zoom: 6 })]);
ok(s.eklenen.join() === '_benim-van-golu-cevresi-2,_benim-van-golu-cevresi-3' && JSON.stringify(o.K.vakaKendi()[0].j) === once, 'aynı başlık: yeni ad verilir, mevcut kayıt değişmez', s);
ok(o.K.vakaKendiEkle([o.K.vakaDenetle({ ...B, _vaka: { baslik: '震源' } })]).eklenen[0] === '_benim-vaka', 'Latin harfi olmayan başlık da kaydedilir');
let b = ac('', depo({ eqliveVakalar: '{bozuk' })); ok(b.K.vakaKendi().length === 0, 'bozuk kayıt uygulamayı durdurmaz');
b.K.vakaKendiEkle([t]); ok(b.ls.getItem('eqliveVakalar.bozuk') === '{bozuk' && b.K.vakaKendi().length === 1, 'bozuk kaydın ham metni silinmez, yedeklenir');
const dolu = depo(); dolu.setItem = () => { throw new Error('kota'); }; ok(hata(() => ac('', dolu).K.vakaKendiEkle([t])) === 'kota', 'depolama doluysa hata çağırana iletilir');

// 3) Açılış ve paylaşım
const ls = depo(); ac('', ls).K.vakaKendiEkle([t]); o = ac('?preset=_benim-van-golu-cevresi&izle=1', ls);
ok(!o.istek.length && o.E.ad === '_benim-van-golu-cevresi' && o.E.olay === 27 && o.loc.searchParams.get('rpoly') === B.rpoly, 'kendi vaka ağ isteği ve yeniden yükleme olmadan, poligon tam duyarlıkla açılır');
o.hazir(); ok(!o.loc.searchParams.has('rpoly') && o.loc.searchParams.get('preset') === '_benim-van-golu-cevresi', 'yükleme bitince adres kısa kalır');
const u = new URL(o.E.acik()).searchParams; ok(o.E.adres() === null && !u.has('preset') && u.get('rpoly') === '38.951,43.580;39.300,43.580;39.300,44.210;38.950,44.210' && u.get('rfrom') === '1976-01-01' && u.get('rminlat') === '38.950', 'paylaşım adresi kendi vaka adını içermez, bütün ayarları taşır', o.E.acik());
ok(/\?preset=_benim-van-golu-cevresi/.test(o.E.kisaAdres()), 'kısa adres yalnız iç karşılaştırmada');
o = ac('?preset=_benim-yok', depo()); ok(o.E.P === null && !o.loc.searchParams.has('preset') && !o.istek.length && o.uyari.some(x => /yalnız kaydedildikleri tarayıcıda/.test(x)), 'başka tarayıcıda: uygulama normal açılır, neden yazılır', o.uyari);
o = ac('?preset=caldiran-1976', depo()); ok(o.istek.some(x => /presets\/caldiran-1976\.json/.test(x)), 'yayımlanmış preset eskisi gibi dosyadan okunur');
ok((src.match(/eqPreset\.adres\(\) \|\| window\.eqPreset\.acik\(\)/g) || []).length === 2, 'poster QR ve adresi: kendi vakada tam adres');
console.log(`\n${pass} geçti, ${fail} başarısız`); process.exit(fail ? 1 : 0);
