// Takip bölgesi canlı izleme katmanı (Aşama 1, 2026-12-22): IZLEME bloğunun saf işlevleri, sorgu/süzme/tekilleştirme akışı ve
// mevcut yollara dokunmadığı. Ağ gerekmez (fetch sahte). Kullanım (depo kökünde): node scripts/test_izleme.js [index.html]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0; const ok = (c, m, a) => { if (c) { pass++; console.log('ok  ', m); } else { fail++; console.log('FAIL', m, a !== undefined ? JSON.stringify(a) : ''); } };
const a = src.indexOf('/* IZLEME-BASLA'), b = src.indexOf('/* IZLEME-BITIR */');
ok(a > 0 && b > a, 'IZLEME bloğu var');
const blok = src.slice(a, b);

// Sahte ortam: bölge değişkenleri, nokta-içinde işlevleri (sitedekilerle aynı tanım), fetch, zamanlayıcılar
function ortam(arama, bolge) {
  const zaman = [], ag = [];
  const ctx = { console, URLSearchParams, Date, Math, Number, String, JSON, Map, Set, Object, Array, Promise, setTimeout: (f, ms) => { const id = ++ctx.zsayac; ctx.bekleyen.push([f, ms, id]); return id; }, clearTimeout: id => { ctx.bekleyen = ctx.bekleyen.filter(x => x[2] !== id); }, bekleyen: [], zsayac: 0,
    setInterval: (f, ms) => { zaman.push(ms); return zaman.length; }, location: { search: arama },
    hours: 168, regionRect: null, regionIsCircle: false, regionIsPolygon: false, regionCircleCenter: null, regionCircleRadiusKm: null,
    regionPolys: () => bolge && bolge.polys, cevaplar: [], ag, zaman };
  ctx.window = ctx;
  ctx.document = { readyState: 'complete', querySelectorAll: () => [], head: null, createElement: null };
  ctx.fetchTimeout = (u) => { ag.push(u); const c = ctx.cevaplar.shift(); if (c instanceof Error) return Promise.reject(c); return Promise.resolve(c); };
  vm.createContext(ctx);
  vm.runInContext(`
    function haversineKm(a1,o1,a2,o2){const R=6371.0088,r=x=>x*Math.PI/180;const d=Math.sin(r(a2-a1)/2)**2+Math.cos(r(a1))*Math.cos(r(a2))*Math.sin(r(o2-o1)/2)**2;return 2*R*Math.asin(Math.sqrt(d));}
    function pointInCircle(lat,lon,cl,co,km){return haversineKm(cl,co,lat,lon)<=km;}
    function pointInPolygon(lat,lon,ring){let i=false;for(let j=0,k=ring.length-1;j<ring.length;k=j++){const yi=ring[j].lat,xi=ring[j].lng,yj=ring[k].lat,xj=ring[k].lng;if(((yi>lat)!==(yj>lat))&&(lon<(xj-xi)*(lat-yi)/(yj-yi)+xi))i=!i;}return i;}
    function pointInPolys(lat,lon,polys){for(const rings of polys){if(!rings[0]||!pointInPolygon(lat,lon,rings[0]))continue;let h=false;for(let q=1;q<rings.length;q++)if(pointInPolygon(lat,lon,rings[q])){h=true;break;}if(!h)return true;}return false;}
  ` + blok + '\nthis.IZLE = IZLE;', ctx);
  return ctx;
}
const kutuYap = (s, n, w, e) => ({ getBounds: () => ({ getSouth: () => s, getNorth: () => n, getWest: () => w, getEast: () => e }) });
const F = (id, lat, lon, mag, iso, ek = {}) => ({ type: 'Feature', id, geometry: { type: 'Point', coordinates: [lon, lat, -7] },
  properties: Object.assign({ unid: id, lat, lon, mag, time: iso, magtype: 'ml', flynn_region: 'EASTERN TURKEY', auth: 'AFAD', depth: 7 }, ek) });
const cevap = feats => ({ ok: true, status: 200, json: async () => ({ type: 'FeatureCollection', features: feats }) });

(async () => {
  // 1) ?izle=1 yoksa hiçbir şey yapmaz
  let c = ortam('?preset=caldiran-1976-koridor');
  ok(c.IZLE.aktif === false && c.IZLE.basla() === false && c.zaman.length === 0, 'izle=1 yoksa etkin değil, zamanlayıcı kurulmaz');
  ok(c.IZLE.canli({ data: F('x', 39, 43.7, 3, new Date().toISOString()) }) === false, 'izle=1 yoksa canlı akış olayı alınmaz');
  c = ortam('?preset=x&izle=1');
  ok(c.IZLE.aktif === true && c.IZLE.basla() === true && c.zaman.includes(2000) && c.zaman.includes(300000), 'izle=1: 2 sn bölge denetimi ve 300 sn yenileme kurulur');

  // 2) Sorgu adresi
  const u = c.IZLE.sorguUrl({ s: 38.5, n: 39.5, w: 43.2, e: 44.3 }, Date.parse('2026-12-15T10:00:00Z'), Date.parse('2026-12-22T10:00:00Z'));
  ok(/^https:\/\/www\.seismicportal\.eu\/fdsnws\/event\/1\/query\?format=json/.test(u) && /starttime=2026-12-15T10:00:00&endtime=2026-12-22T10:00:00/.test(u)
    && /minlat=38\.500&maxlat=39\.500&minlon=43\.200&maxlon=44\.300/.test(u) && /minmag=1&/.test(u) && /limit=10000/.test(u), 'EMSC FDSN adresi: kutu, pencere, M ≥ 1,0, limit', u);

  // 3) Olay ayrıştırma: FDSN Feature ve canlı akış biçimleri; eksik alanlar reddedilir
  const t = '2026-12-21T12:40:36.5Z';
  const o1 = c.IZLE.olay(F('20261221_0000223', 38.9708, 43.7077, 5.3, t, { magtype: 'mb' }));
  ok(o1 && o1.id === '20261221_0000223' && o1.mag === 5.3 && o1.mt === 'MB' && o1.t === Date.parse(t) && o1.dep === 7, 'FDSN Feature ayrıştırılır', o1);
  const o2 = c.IZLE.olay({ unid: 'w1', lat: 39, lon: 43.7, mag: 2.1, time: t, flynn_region: 'EASTERN TURKEY' });
  ok(o2 && o2.id === 'w1' && o2.lat === 39, 'canlı akışın düz verisi ayrıştırılır');
  ok(c.IZLE.olay({ lat: 39, lon: 43, mag: 2, time: t }) === null && c.IZLE.olay(F('k', 39, 43, NaN, t)) === null && c.IZLE.olay(F('k', 39, 43, 2, 'tarih yok')) === null,
    'kimliksiz, büyüklüksüz ya da zamansız olay reddedilir');

  // 4) İçerde: daire, çokgen, kutu
  const daire = { tur: 'daire', lat: 39.045, lon: 43.737, km: 50 };
  ok(c.IZLE.icerde({ lat: 38.97, lon: 43.71 }, daire) && !c.IZLE.icerde({ lat: 39.6, lon: 43.74 }, daire), 'daire içi / dışı (50 km)');
  const poly = { tur: 'cokgen', polys: [[[{ lat: 39, lng: 43.5 }, { lat: 39.3, lng: 43.5 }, { lat: 39.3, lng: 44 }, { lat: 39, lng: 44 }]]] };
  ok(c.IZLE.icerde({ lat: 39.1, lon: 43.8 }, poly) && !c.IZLE.icerde({ lat: 39.1, lon: 44.1 }, poly), 'çokgen içi / dışı');

  // 5) Mc ve özet
  ok(c.IZLE.mc(Array(49).fill(1.5)) === null, 'N < 50: Mc hesaplanmaz');
  const m = [...Array(30).fill(1.2), ...Array(40).fill(1.4), ...Array(25).fill(1.6), ...Array(5).fill(2.5)];
  ok(Math.abs(c.IZLE.mc(m) - 1.6) < 1e-9, 'Mc = MAXC + 0,2 (tepe 1,4 → 1,6)', c.IZLE.mc(m));
  ok(Math.abs(c.IZLE.mc([...Array(30).fill(1.1), ...Array(30).fill(1.3)]) - 1.3) < 1e-9, 'eşit tepede küçük kutu seçilir (1,1 → 1,3)');
  const oz = c.IZLE.ozet(m.map((x, i) => ({ id: 'e' + i, mag: x, t: i })));
  ok(oz.N === 100 && oz.Mc === 1.6 && oz.nUst === 30 && oz.nAlt === 70 && oz.enB.mag === 2.5 && oz.son.t === 99, 'özet: Mc ve üstü 30, Mc altı 70 (toplam N)', oz);
  const oz2 = c.IZLE.ozet([{ mag: 2, t: 1 }]);
  ok(oz2.N === 1 && oz2.Mc === null && oz2.nUst === null && oz2.nAlt === null, 'N < 50: Mc üstü/altı ayrımı yapılmaz');

  // 6) Yenileme akışı: süzme, alt sınır, sınırda bayrağı, hata, eski yanıt
  c = ortam('?izle=1'); const I = c.IZLE;
  c.regionRect = kutuYap(38.5, 39.5, 43.1, 44.4); c.regionIsCircle = true; c.regionCircleCenter = { lat: 39.045, lon: 43.737 }; c.regionCircleRadiusKm = 50;
  const simdi = new Date().toISOString();
  c.cevaplar.push(cevap([F('a', 38.97, 43.71, 5.3, simdi), F('b', 39.49, 44.39, 2.0, simdi), F('c', 39.0, 43.7, 0.8, simdi), F('a', 38.97, 43.71, 5.3, simdi)]));
  await I.yenile();
  ok(I.olaylar.size === 1 && I.olaylar.has('a') && I.durum.nKutu === 4 && I.durum.hata === null && I.durum.h === 168, 'daire dışı ve M < 1,0 elenir; kimlikle tekil', [...I.olaylar.keys()]);
  ok(/minlat=38\.595&maxlat=39\.495&minlon=43\.158&maxlon=44\.316/.test(c.ag[0]) && /minmag=1&/.test(c.ag[0]), 'daire sorgusu merkez + yarıçaptan hesaplanan kutu (Bölge Analizi kutusuyla aynı) ve M ≥ 1,0 ile yapılır', c.ag[0]);
  ok(I.canli({ action: 'create', data: F('w', 39.0, 43.75, 2.2, simdi) }) === true && I.olaylar.has('w') && I.olaylar.get('w').akis, 'bölge içi canlı akış olayı eklenir');
  ok(I.canli({ data: F('d', 40.5, 43.75, 3.0, simdi) }) === false && !I.olaylar.has('d'), 'bölge dışı canlı akış olayı eklenmez');
  ok(I.canli({ data: F('e', 39.0, 43.75, 3.0, '2020-01-01T00:00:00Z') }) === false, 'pencereden eski canlı akış olayı eklenmez');
  ok(I.canli({ action: 'update', data: F('w', 39.0, 43.75, 2.4, simdi) }) === true && I.olaylar.size === 2 && I.olaylar.get('w').mag === 2.4, 'aynı kimlikte güncelleme tekrar eklemez, değeri yeniler');
  c.cevaplar.push(cevap([F('a', 38.97, 43.71, 5.3, simdi)]));
  await I.yenile();
  ok(I.olaylar.size === 2 && I.olaylar.has('w'), 'sorguda henüz olmayan canlı akış olayı yenilemede korunur');
  // Yeniden deneme: ilk hata → uyarısız 4 sn hızlı deneme; ikinci → uyarı + 30 sn; üçüncü → yalnız 5 dk döngüsü
  const bekle = () => new Promise(r => setImmediate(r)), tetikle = async () => { const [f] = c.bekleyen.shift(); f(); await bekle(); await bekle(); };
  c.cevaplar.push(new Error('ağ yok'));
  await I.yenile();
  ok(I.durum.hata === null && I.durum.deneniyor === true && I.olaylar.size === 2, 'ilk hata: uyarı yok, "yeniden deneniyor" durumu, önceki olaylar korunur', I.durum);
  ok(c.bekleyen.length === 1 && c.bekleyen[0][1] === 4000, 'ilk hata: 4 sn sonra tek hızlı deneme zamanlanır', c.bekleyen.map(x => x[1]));
  c.cevaplar.push(new Error('yine yok')); await tetikle();
  ok(I.durum.hata === 'yine yok' && I.durum.deneniyor === false && I.olaylar.size === 2, 'hızlı deneme de düşerse uyarı gösterilir, olaylar korunur');
  ok(c.bekleyen.length === 1 && c.bekleyen[0][1] === 30000, 'ikinci hata: 30 sn sonra bir deneme daha (tek zamanlayıcı)', c.bekleyen.map(x => x[1]));
  c.cevaplar.push(new Error('üçüncü')); await tetikle();
  ok(c.bekleyen.length === 0 && I.durum.hata === 'üçüncü', 'üçüncü hata: ek deneme zamanlanmaz, 5 dk döngüsüne kalır (EMSC gereksiz yüklenmez)');
  c.cevaplar.push(cevap([F('a', 38.97, 43.71, 5.3, simdi)])); await I.yenile();
  ok(I.durum.hata === null && I.durum.deneniyor === false && I.olaylar.has('a') && I.olaylar.has('w'), 'başarılı sorgu: uyarı kalkar, sayaç sıfırlanır, olaylar güncellenir');
  c.cevaplar.push(new Error('geçici')); await I.yenile();
  c.cevaplar.push(cevap([F('a', 38.97, 43.71, 5.3, simdi)])); await tetikle();
  ok(I.durum.hata === null && I.durum.deneniyor === false && c.bekleyen.length === 0, 'tipik açılış: ilk istek düşer, 4 sn sonraki deneme başarılı, uyarı hiç görünmez');
  c.cevaplar.push(new Error('ağ yok')); await I.yenile();
  ok(c.bekleyen.length === 1, 'hızlı deneme bekliyor');
  c.cevaplar.push(cevap([F('a', 38.97, 43.71, 5.3, simdi)])); await I.yenile();
  ok(c.bekleyen.length === 0, 'yeni sorgu (ör. zaman düğmesi) bekleyen denemeyi iptal eder');
  c.cevaplar.push(new Error('ağ yok')); await I.yenile();
  c.cevaplar.push({ ok: false, status: 204, json: async () => { throw new Error('gövde yok'); } });
  await I.yenile();
  ok(I.durum.hata === null && I.olaylar.size === 1 && I.olaylar.has('w'), '204 (veri yok) boş sonuç sayılır; canlı akış olayı korunur');
  c.cevaplar.push(cevap(Array.from({ length: 10000 }, (_, i) => F('s' + i, 39.0, 43.7, 1.5, simdi))));
  await I.yenile();
  ok(I.durum.sinirda === true && I.olaylar.size === 10001, '10 000 sınırında "sınırda" bayrağı');
  // eski yanıt yeni sonucu ezmez
  let coz; c.fetchTimeout = () => new Promise(r => { coz = r; });
  const p1 = I.yenile();
  c.fetchTimeout = () => Promise.resolve(cevap([F('yeni', 39.0, 43.7, 2.0, simdi)]));
  await I.yenile(); coz(cevap([F('eski', 39.0, 43.7, 2.0, simdi)])); await p1;
  ok(I.olaylar.has('yeni') && !I.olaylar.has('eski'), 'geç gelen eski yanıt yeni sonucu ezmez');
  // bölge kalkınca temizlenir; bölge değişince yeniden sorgulanır
  c.fetchTimeout = () => Promise.resolve(cevap([F('p', 39.1, 43.8, 2.0, simdi)]));
  I.kontrol(); const n0 = I.olaylar.size;
  c.regionRect = kutuYap(39, 39.3, 43.5, 44); c.regionIsCircle = false; c.regionIsPolygon = true;
  c.regionPolys = () => poly.polys; I.kontrol(); await new Promise(r => setImmediate(r));
  ok(I.olaylar.has('p') && I.olaylar.size === 1, 'bölge değişince yeniden sorgulanır (çokgen)', [n0, [...I.olaylar.keys()]]);
  c.fetchTimeout = () => Promise.reject(new Error('ağ yok')); c.bekleyen.length = 0; await I.yenile();
  ok(c.bekleyen.length === 1 && I.durum.deneniyor, 'bölge açıkken hızlı deneme beklemede');
  c.regionRect = null; I.kontrol();
  ok(I.olaylar.size === 0 && I.durum.t0 === null, 'bölge kaldırılınca canlı katman temizlenir');
  ok(c.bekleyen.length === 0 && I.durum.deneniyor === false && I.durum.hata === null, 'bölge kaldırılınca bekleyen deneme iptal edilir, durum sıfırlanır');
  c.regionRect = kutuYap(39, 39.3, 43.5, 44); I.kontrol(); await new Promise(r => setImmediate(r));
  ok(c.bekleyen.length === 1 && c.bekleyen[0][1] === 4000, 'yeni bölgede sayaç sıfırdan başlar (ilk hata yine hızlı deneme)', c.bekleyen.map(x => x[1]));
  c.regionRect = kutuYap(39.5, 39.8, 43.5, 44); c.fetchTimeout = () => new Promise(() => {}); I.kontrol();
  ok(c.bekleyen.length === 0, 'bölge değişince eski bölgenin bekleyen denemesi iptal edilir');
  c.regionRect = null; I.kontrol();

  // 6a) #208: daire kutusu ve anahtarı harita/piksel durumundan bağımsız (yakınlaştırma animasyonu z4 → z9)
  c = ortam('?izle=1');
  let animasyon = false;   // L.Circle.getBounds() animasyon sırasında çok küçük, yanlış kutu döner (canlıda ölçülen: 0,073° × 0,094°)
  const daireKatman = { getBounds: () => animasyon ? kutuYap(39.06, 39.133, 44.34, 44.434).getBounds() : kutuYap(38.5, 39.5, 43.1, 44.4).getBounds() };
  c.regionRect = daireKatman; c.regionIsCircle = true; c.regionCircleCenter = { lat: 39.045, lon: 43.737 }; c.regionCircleRadiusKm = 50;
  const g0 = { tur: 'daire', lat: 39.045, lon: 43.737, km: 50 }, kb = c.IZLE.kutu(g0), dLo = 50 / (111.195 * Math.cos(39.045 * Math.PI / 180));
  ok(Math.abs(kb.s - (39.045 - 50 / 111.195)) < 1e-12 && Math.abs(kb.n - (39.045 + 50 / 111.195)) < 1e-12 && Math.abs(kb.w - (43.737 - dLo)) < 1e-12 && Math.abs(kb.e - (43.737 + dLo)) < 1e-12,
    'daire kutusu: enlem ± km/111,195, boylam ± km/(111,195·cos φ) (φ radyana çevrilir)', kb);
  ok((kb.n - kb.s).toFixed(3) === '0.899' && (kb.e - kb.w).toFixed(3) === '1.158', 'Muradiye 50 km: 0,899° × 1,158° (canlıdaki doğru sorgu kutusu)', [kb.n - kb.s, kb.e - kb.w]);
  const kAnim = (animasyon = true, c.IZLE.anahtar(g0)), kSon = (animasyon = false, c.IZLE.anahtar(g0));
  ok(kAnim === kSon && kSon === 'daire:39.0450,43.7370:50', 'daire anahtarı animasyon sırasında ve sonrasında aynı (getBounds kullanılmaz)', [kAnim, kSon]);
  const tutucu = { getBounds: () => { throw new Error('getBounds çağrıldı'); } };
  c.regionRect = tutucu; let hataYok = true; try { c.IZLE.kutu(g0); c.IZLE.anahtar(g0); } catch (e) { hataYok = false; }
  ok(hataYok, 'daire için kutu() ve anahtar() L.Circle.getBounds() çağırmaz');
  c.regionRect = daireKatman;
  for (let i = 0; i < 4; i++) c.cevaplar.push(cevap([]));
  animasyon = true; c.IZLE.kontrol(); await new Promise(r => setImmediate(r));          // ilk denetim animasyonun ortasına denk gelir
  animasyon = false; c.IZLE.kontrol(); await new Promise(r => setImmediate(r));         // 2 sn sonra animasyon bitmiş
  animasyon = true; c.IZLE.kontrol(); animasyon = false; c.IZLE.kontrol(); await new Promise(r => setImmediate(r));
  ok(c.ag.length === 1, 'z4 → z9 animasyonu: bölge kurulumunda tek sorgu (önceden 2)', c.ag.length);
  ok(/minlat=38\.595&maxlat=39\.495&minlon=43\.158&maxlon=44\.316/.test(c.ag[0]), 'animasyon sırasında giden tek sorgu doğru kutuyla gider', c.ag[0]);
  c.regionCircleRadiusKm = 75; c.IZLE.kontrol(); await new Promise(r => setImmediate(r));
  ok(c.ag.length === 2 && /minlat=38\.371&maxlat=39\.719/.test(c.ag[1]), 'yarıçap değişince yeni sorgu (75 km kutusu)', c.ag[1]);
  c.regionCircleCenter = { lat: 39.24, lon: 28.178 }; c.IZLE.kontrol(); await new Promise(r => setImmediate(r));
  ok(c.ag.length === 3 && /minlat=38\.566&maxlat=39\.914/.test(c.ag[2]), 'merkez değişince yeni sorgu (Sındırgı)', c.ag[2]);
  c.regionRect = null; c.IZLE.kontrol();

  // 6e) Aşama 2b: katman anahtarı ve katman başına aç/kapat (sahte harita; regionLayer'a yazılmaz, görünürlük oturum içi)
  c = ortam('?izle=1');
  const harita = { katmanlar: new Set(), dinle: {}, hasLayer(l) { return this.katmanlar.has(l); }, addLayer(l) { this.katmanlar.add(l); this.fire('layeradd', { layer: l }); return this; },
    removeLayer(l) { this.katmanlar.delete(l); return this; }, on(ev, f) { (this.dinle[ev] = this.dinle[ev] || []).push(f); return this; }, fire(ev, e) { (this.dinle[ev] || []).forEach(f => f(e)); },
    createPane() { return { style: {} }; }, getPane() { return { style: {} }; } };
  const grup = () => { const g = { clearLayers() {}, addTo(m) { m.addLayer(g); return g; } }; return g; };
  c.map = harita; c.L = { layerGroup: grup, circleMarker: () => ({ bindPopup() { return this; }, addTo() { return this; } }), polygon: () => grup() };
  c.document.createElement = () => ({ append() {}, style: {}, setAttribute() {} });
  c.regionLayer = grup(); harita.addLayer(c.regionLayer); c.regionEvents = new Array(216).fill({}); c.regionSource = 'afad';
  c.regionRect = kutuYap(38.5, 39.5, 43.1, 44.4); c.regionIsCircle = true; c.regionCircleCenter = { lat: 39.045, lon: 43.737 }; c.regionCircleRadiusKm = 50;
  c.cevaplar.push(cevap([F('k1', 39.0, 43.7, 2.1, new Date().toISOString()), F('k2', 39.05, 43.75, 1.4, new Date().toISOString())]));
  const K = c.IZLE; K.kontrol(); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r));
  let sat = K.anahtarSatirlari();
  ok(sat.length === 2 && sat[0].tur === 'ref' && sat[0].metin === 'Referans — Bölge Analizi · AFAD · 216 olay' && sat[1].metin === 'Canlı — EMSC · M ≥ 1,0 · 2 olay',
    'anahtar: Referans (Bölge Analizi, kendi kaynağı, regionEvents sayısı) ve Canlı (EMSC, M ≥ 1,0, olay sayısı)', sat.map(x => x.metin));
  c.eqDil = { d: 'en' }; sat = K.anahtarSatirlari(); c.eqDil = undefined;
  ok(sat[0].metin === 'Reference — Region Analysis · AFAD · 216 events' && sat[1].metin === 'Live — EMSC · M ≥ 1.0 · 2 events', 'anahtar İngilizce', sat.map(x => x.metin));
  const canliG = [...harita.katmanlar].filter(l => l !== c.regionLayer).pop();   // sıra: referans, maske, canlı
  ok(canliG && harita.hasLayer(c.regionLayer) && sat.every(x => x.gorunur), 'başlangıçta iki katman da haritada ve görünür');
  ok(K.katmanDegistir('canli') === false && !harita.hasLayer(canliG) && harita.hasLayer(c.regionLayer), 'Canlı gizlenince yalnız canlı katman haritadan çıkar');
  c.cevaplar.push(cevap([F('k3', 39.0, 43.7, 2.5, new Date().toISOString())])); await K.yenile();
  ok(!harita.hasLayer(canliG) && K.olaylar.has('k3'), 'canlı gizliyken yenileme veriyi günceller ama katmanı haritaya geri koymaz');
  ok(K.katmanDegistir('canli') === true && harita.hasLayer(canliG), 'Canlı yeniden gösterilir');
  const ref0 = c.regionLayer;
  ok(K.katmanDegistir('ref') === false && !harita.hasLayer(ref0) && harita.hasLayer(canliG) && c.regionLayer === ref0, 'Referans gizlenince regionLayer haritadan çıkar; değişken aynı nesne kalır');
  c.regionLayer = grup(); c.regionLayer.addTo(harita);   // Bölge Analizi katmanı yeniden kurar (yeni sorgu/kaynak)
  ok(!harita.hasLayer(c.regionLayer), 'Referans gizliyken Bölge Analizi katmanı yeniden kursa da (layeradd) gizli kalır');
  ok(K.anahtarSatirlari()[0].gorunur === false && K.gorunur().ref === false, 'anahtar gizli durumu gösterir');
  ok(K.katmanDegistir('ref') === true && harita.hasLayer(c.regionLayer), 'Referans yeniden gösterilince güncel regionLayer haritaya döner');
  ok(K.katmanDegistir('yok') === false, 'bilinmeyen katman adı yok sayılır');
  K.katmanDegistir('ref'); K.katmanDegistir('canli');
  c.regionRect = null; K.kontrol();
  ok(K.gorunur().ref === true && K.gorunur().canli === true && harita.hasLayer(c.regionLayer), 'izleme bölgesi kalkınca iki katman da görünür duruma döner');
  ok(!/\bregionLayer\s*=(?!=)|\bregionEvents\s*=(?!=)|\bregionSource\s*=(?!=)/.test(blok.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), 'IZLEME bloğu regionLayer/regionEvents/regionSource değişkenlerine yazmaz');

  // 6f) Aşama 2c: izleme bölgesi varken referans daireleri içi boş gri halka; yıldız vb. işaretler değişmez; bölge kalkınca özgün stil
  c = ortam('?izle=1');
  class CM { constructor(o) { this.options = Object.assign({ opacity: 1, fill: true }, o); } setStyle(st) { Object.assign(this.options, st); return this; } }
  class Isaret { constructor() { this.options = { icon: 'yildiz', zIndexOffset: 1000 }; } }
  const grup2 = (...ls) => { const g = { ls, eachLayer(f) { ls.forEach(f); }, clearLayers() {}, addTo(m) { m.addLayer(g); return g; } }; return g; };
  const h2 = { katmanlar: new Set(), dinle: {}, hasLayer(l) { return this.katmanlar.has(l); }, addLayer(l) { this.katmanlar.add(l); (this.dinle.layeradd || []).forEach(f => f({ layer: l })); return this; },
    removeLayer(l) { this.katmanlar.delete(l); return this; }, on(ev, f) { (this.dinle[ev] = this.dinle[ev] || []).push(f); return this; }, createPane() { return { style: {} }; }, getPane() { return { style: {} }; } };
  c.map = h2; c.L = { CircleMarker: CM, layerGroup: () => grup2(), circleMarker: () => ({ bindPopup() { return this; }, addTo() { return this; } }), polygon: () => grup2() };
  c.document.createElement = () => ({ append() {}, style: {}, setAttribute() {} });
  const usgs = () => new CM({ radius: 3.5, color: '#a78bfa', weight: 1, fillColor: '#8b5cf6', fillOpacity: 0.7 });
  const d1 = usgs(), d2 = usgs(), yildiz = new Isaret(), yildiz0 = JSON.stringify(yildiz.options);
  c.regionLayer = grup2(d1, d2, yildiz); c.regionLayer.addTo(h2); c.regionEvents = [1, 2]; c.regionSource = 'usgs';
  ok(d1.options.color === '#a78bfa' && d1.options.fillOpacity === 0.7, 'izleme bölgesi yokken referans daireleri kaynak renginde (USGS mor)');
  c.regionRect = kutuYap(38.5, 39.5, 43.1, 44.4); c.regionIsCircle = true; c.regionCircleCenter = { lat: 39.045, lon: 43.737 }; c.regionCircleRadiusKm = 50;
  c.cevaplar.push(cevap([])); c.IZLE.kontrol(); await new Promise(r => setImmediate(r));
  const gri = o => o.color === '#94a3b8' && o.weight === 1.2 && o.opacity === 0.85 && o.fill === true && o.fillOpacity === 0;
  ok(gri(d1.options) && gri(d2.options) && d1.options.radius === 3.5, 'izleme bölgesi kurulunca referans daireleri içi boş gri halka (fill: true, fillOpacity: 0; yarıçap aynı)', d1.options);
  ok(JSON.stringify(yildiz.options) === yildiz0, 'daire olmayan işaret (yıldız) değişmez');
  const e1 = new CM({ radius: 3.5, color: '#38bdf8', weight: 1, fillColor: '#0ea5e9', fillOpacity: 0.7 });
  c.regionLayer = grup2(e1); c.regionLayer.addTo(h2);   // kaynak değişimi / yeni sorgu: Bölge Analizi katmanı yeniden kurar
  ok(gri(e1.options), 'Bölge Analizi katmanı yeniden kurunca (EMSC) yeni daireler de gri halka');
  h2.removeLayer(c.regionLayer); h2.addLayer(c.regionLayer);   // katalog görünürlüğü (cat_view) katmanı çıkarıp geri ekler
  ok(gri(e1.options) && h2.hasLayer(c.regionLayer), 'katman çıkarılıp geri eklenince gri kalır');
  c.IZLE.katmanDegistir('ref'); const e2 = new CM({ color: '#f59e0b', fillColor: '#d97706', fillOpacity: 0.7, weight: 1 });
  c.regionLayer = grup2(e2); c.regionLayer.addTo(h2);
  ok(!h2.hasLayer(c.regionLayer), '2b ile uyum: referans gizliyken yeniden kurulan katman gizli kalır');
  c.IZLE.katmanDegistir('ref');
  ok(h2.hasLayer(c.regionLayer) && gri(e2.options), 'yeniden gösterilince AFAD daireleri de gri halka');
  c.regionRect = null; c.IZLE.kontrol();
  ok(e2.options.color === '#f59e0b' && e2.options.fillColor === '#d97706' && e2.options.fillOpacity === 0.7 && e2.options.weight === 1 && e2.options.opacity === 1,
    'izleme bölgesi kalkınca daireler özgün kaynak stiline döner', e2.options);
  ok(c.IZLE.REF_GRI.fill === true && c.IZLE.REF_GRI.fillOpacity === 0, 'REF_GRI: içi boş ama tıklanabilir (fill: true, fillOpacity: 0)');
  ok(/\.izle-sw-ref\{background:transparent;border:1\.5px solid #94a3b8\}/.test(blok), 'anahtardaki referans işareti içi boş gri halka');

  // 6b) Aşama 2a: bölge dışı karartma maskesi
  c = ortam('?izle=1');
  const hav = (a1, o1, a2, o2) => { const R = 6371.0088, r = x => x * Math.PI / 180; const d = Math.sin(r(a2 - a1) / 2) ** 2 + Math.cos(r(a1)) * Math.cos(r(a2)) * Math.sin(r(o2 - o1) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(d)); };
  const dh = c.IZLE.daireHalka(39.045, 43.737, 50);
  const sap = Math.max(...dh.map(([la, lo]) => Math.abs(hav(39.045, 43.737, la, lo) - 50)));
  ok(dh.length === 256 && sap < 0.01, 'daire halkası: 256 nokta, merkezden 50 km (en büyük sapma < 10 m)', sap);
  const mh = c.IZLE.maskeHalkalari({ tur: 'daire', lat: 39.045, lon: 43.737, km: 50 });
  ok(mh.length === 2 && mh[0].length === 4 && mh[0][0][0] === -85 && Math.abs(mh[0][0][1]) === 540 && mh[1].length === 256, 'daire maskesi: dünya dış halka + daire boşluk');
  const iki = { tur: 'cokgen', polys: [poly.polys[0], [[{ lat: 37, lng: 28 }, { lat: 37.2, lng: 28 }, { lat: 37.2, lng: 28.3 }]]] };
  const mc2 = c.IZLE.maskeHalkalari(iki);
  ok(mc2.length === 3 && mc2[1].length === 4 && mc2[2][1][0] === 37.2 && mc2[2][1][1] === 28, 'çokgen maskesi: her parçanın dış halkası ayrı boşluk', mc2.map(r => r.length));
  const mk = c.IZLE.maskeHalkalari({ tur: 'kutu', s: 38, n: 39, w: 43, e: 44 });
  ok(mk.length === 2 && JSON.stringify(mk[1]) === '[[38,43],[39,43],[39,44],[38,44]]', 'kutu maskesi: dikdörtgen boşluk');
  ok(c.IZLE.maskeHalkalari(null) === null, 'bölge yoksa maske yok');
  // sahte Leaflet ile katman özellikleri, sıra, aç/kapat ve tercih
  const panes = {}, katmanlar = [];
  c.map = { createPane: n => (panes[n] = { style: {} }), getPane: n => panes[n], removeLayer: l => { l.kaldirildi = true; } };
  c.L = { polygon: (h, o) => ({ h, o, addTo(m) { katmanlar.push(this); return this; } }), layerGroup: () => ({ addTo() { return this; }, clearLayers() {} }) };
  c.fetchTimeout = () => Promise.resolve(cevap([]));
  c.regionRect = kutuYap(38.5, 39.5, 43.1, 44.4); c.regionIsCircle = true; c.regionCircleCenter = { lat: 39.045, lon: 43.737 }; c.regionCircleRadiusKm = 50;
  c.IZLE.kontrol(); await new Promise(r => setImmediate(r));
  const m1 = katmanlar[0];
  ok(m1 && m1.o.pane === 'izleMaskePane' && m1.o.interactive === false && m1.o.stroke === false && m1.o.fillRule === 'evenodd' && m1.h.length === 2 && m1.o.className === 'izle-maske',
    'maske: tek çokgen, kendi bölmesinde, etkileşimsiz, kenarsız, evenodd, daire boşluklu', m1 && m1.o);
  ok(panes.izleMaskePane.style.zIndex === 350 && panes.izleMaskePane.style.pointerEvents === 'none', 'maske bölmesi z 350 (altlığın üstü, Leaflet çizim 400 / işaret 600 / canlı olay 640 bölmelerinin altı), fare olayı almaz');
  c.IZLE.maskeDegistir();
  ok(m1.kaldirildi && katmanlar.length === 1 && c.IZLE.maskeAcik() === false, 'kapat: maske kalkar');
  c.IZLE.maskeDegistir();
  ok(katmanlar.length === 2 && !katmanlar[1].kaldirildi && c.IZLE.maskeAcik() === true, 'aç: maske yeniden çizilir');
  c.regionRect = null; c.IZLE.kontrol();
  ok(katmanlar[1].kaldirildi === true, 'bölge kaldırılınca maske kalkar');
  ok(/let maskeAcik = true;/.test(blok), 'maske varsayılan açık; tercih yalnız oturumda tutulur (tarayıcı deposu kullanılmaz)');
  ok(/\.izle-maske\{pointer-events:none !important\}/.test(blok) && /md\.setAttribute\('aria-pressed'/.test(blok), 'CSS de tıklamayı geçirir; panel düğmesi erişilebilir (aria-pressed)');
  // 6c) Revizyonla dışarı çıkan olay (gerçek EMSC biçimi: { action, data: Feature })
  c = ortam('?izle=1'); const J = c.IZLE, T = k => new Date(Date.now() - 3600e3 + k * 1000).toISOString();
  c.regionRect = kutuYap(38.5, 39.5, 43.1, 44.4); c.regionIsCircle = true; c.regionCircleCenter = { lat: 39.045, lon: 43.737 }; c.regionCircleRadiusKm = 50;
  const M = (id, mag, k, lat = 39.0, action = 'update') => ({ action, data: F(id, lat, 43.75, mag, simdi, { lastupdate: T(k) }) });
  c.cevaplar.push(cevap([M('q', 2.0, 0).data])); await J.yenile();
  J.canli(M('r', 3.0, 1, 39.0, 'create'));
  ok(J.olaylar.size === 2 && J.canli(M('r', 0.8, 2)) === true && !J.olaylar.has('r'), 'canlı akış olayı M 0,8\'e revize edilince silinir');
  c.cevaplar.push(cevap([M('q', 2.0, 0).data, M('r', 3.0, 1).data])); await J.yenile();
  ok(!J.olaylar.has('r') && J.olaylar.has('q'), 'silinen olay, eski sorgu yanıtıyla geri gelmez');
  ok(J.canli(M('r', 3.0, 1)) === false && !J.olaylar.has('r'), 'geç gelen eski revizyon silinen olayı geri getirmez');
  ok(J.canli(M('q', 0.9, 3)) === true && J.olaylar.size === 0, 'sorgudan gelen olay da revizyonla silinir');
  J.canli(M('s', 2.5, 4, 39.0, 'create'));
  ok(J.canli(M('s', 2.5, 5, 38.51)) === true && !J.olaylar.has('s'), 'bölgenin kutusu içinde ama daire dışına taşınan olay silinir');
  ok(J.canli(M('s', 2.6, 6)) === true && J.olaylar.get('s').mag === 2.6, 'yeniden bölgeye giren olay geri alınır');
  ok(J.canli(M('yok', 0.5, 7)) === false && J.olaylar.size === 1, 'bilinmeyen ve uygun olmayan güncelleme etkisiz');
  J.canli(M('u', 3.0, 8, 39.0, 'create')); const uz = M('u', 0.5, 9); delete uz.data.properties.lastupdate;
  ok(J.canli(uz) === true && !J.olaylar.has('u') && J.canli(M('u', 3.0, 7)) === false, 'lastupdate\'siz revizyon işlenir; sıra korumasını sıfırlamaz');
  J.olaylar.get('s').alindi -= 16 * 60e3; c.cevaplar.push(cevap([])); await J.yenile();
  ok(!J.olaylar.has('s'), '15 dk sonra sorguda hâlâ yoksa canlı akış olayı kaldırılır (kaçırılmış revizyon)');
  ok(!/localStorage|sessionStorage|indexedDB/.test(blok), 'IZLEME bloğu tarayıcı deposu kullanmaz');

  // 7) Mevcut yollar: bağlama noktaları ve dokunulmazlık
  const ws = src.slice(src.indexOf('function connectWS()'), src.indexOf('ws.onerror'));
  ok(/if \(!d \|\| !d\.data\) return;\n\s*try \{ if \(window\.eqIzle && window\.eqIzle\.aktif\) window\.eqIzle\.canli\(d\); \} catch \(e\) \{\}/.test(ws) && ws.indexOf('eqIzle') < Math.max(ws.indexOf('inTurkey(lat, lon)'), ws.indexOf('canliIsle(d)')),
    'canlı akış bağlantısı: yalnız izle=1, hata yutulur, Türkiye süzgecinden önce');
  ok(/location\.assign\(klPresetUrl\(ad\) \+ \(window\.eqIzle && window\.eqIzle\.aktif \? '&izle=1' : ''\)/.test(src), 'Vaka Kütüphanesi kartı ?izle=1 parametresini korur');
  ok(!/\b(loadData|fetchRegionEvents|reapplyRegionQuery|syncRegionURL|regionEvents\s*=(?!=)|regionRect\s*=(?!=)|\bhours\s*=(?!=)|minMag\s*=(?!=))/.test(blok.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')),
    'IZLEME bloğu ana veri, bölge analizi ve zaman durumuna yazmaz / onları çağırmaz');
  ok(/#izlePanel\{position:absolute;left:430px;bottom:110px/.test(blok) && /@media\(max-width:1200px\)\{#izlePanel\{left:10px;bottom:120px;max-height:calc\(100% - 305px\)\}\}/.test(blok)
    && /body\.mobileDock #izlePanel\{left:8px;right:8px;width:auto;bottom:160px;max-height:40vh\}/.test(blok) && /body\.lpOpen #izlePanel\{display:none !important\}/.test(blok),
    'panel konumu: geniş ekranda açık Bölge Analizi menüsünün sağında, dar ekranda solda, mobilde tam genişlik; Yakınım paneli açıkken gizli');
  ok(/acik = !\(document\.body && document\.body\.classList\.contains\('mobileDock'\)\)/.test(blok), 'mobilde panel küçük başlar');
  ok(/vi\.insertBefore\(k, vi\.querySelector\('details'\) \|\| vi\.querySelector\('#vakaOlay'\) \|\| null\)/.test(blok), 'anahtar vaka kutusunda başlık ve bilgi satırının hemen altına (açıklama ve olay sayısından önce) yerleşir');
  ok(/#vakaInfo\{position:absolute;[^}]*max-height:calc\(100vh - 215px\);overflow-y:auto\}/.test(src), 'vaka kutusu masaüstünde en fazla yükseklikle sınırlı, fazlası kaydırılır (son büyük deprem kartının üstünde kalır)');
  ok(b > src.indexOf('/* DD-ROZET-BITIR */') && b < src.indexOf('</script>', a), 'blok bölge değişkenleri tanımlandıktan sonra, aynı betikte');

  console.log(`\n${pass} geçti, ${fail} başarısız`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
