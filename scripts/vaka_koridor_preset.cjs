// İzleme Aşama 2d (2026-12-23): fay koridoru presetleri — geometri index.html'deki aracın kendisiyle (korGeometri) üretilir.
// Fay seçimi: adı listede olan ve en az bir köşesi test dairesi merkezine ≤ 50 km olan MTA TDFH-2026 parçalarının TAMAMI
// (sitedeki "Fay izinden araştırma poligonu" aracında her parçanın iki ucuna yapışık tıklamaya eşdeğer: korPath aynı parçada parçanın kendisini izler).
// Olay sayısı, harita görünümü ve 9 ondalığa yuvarlanmış rpoly özeti (SHA-256) sitede aynı ayarlarla yapılan sorgudan alınır ve burada doğrulanır;
// geometri tutmazsa dosya yazılmaz.
// Kullanım (depo kökünde): node scripts/vaka_koridor_preset.cjs [--yaz]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..'), HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const between = (a, b) => { const i = HTML.indexOf(a), j = HTML.indexOf(b, i); if (i < 0 || j < 0) throw new Error('blok yok: ' + a); return HTML.slice(i, j); };
const fnSrc = name => { const i = HTML.indexOf('function ' + name + '('); let d = 0, k = HTML.indexOf('{', i);
  for (let j = k; j < HTML.length; j++) { if (HTML[j] === '{') d++; else if (HTML[j] === '}') { d--; if (!d) return HTML.slice(i, j + 1); } } };
const ctx = { console, Math, JSON, Set, Map, Uint8Array, Infinity, isFinite, Number };
ctx.geodesic = require(path.join(ROOT, 'vendor', 'geographiclib-geodesic-2.2.0.min.js'));
ctx.polygonClipping = require(path.join(ROOT, 'vendor', 'polygon-clipping-0.15.7.umd.min.js'));
vm.createContext(ctx);
vm.runInContext(between('const AREA_METHOD = ', '// Bölge Karşılaştırma, G–R Oran/Yoğunluk') + '\n' + fnSrc('pointInPolygon') + '\n' + fnSrc('pointInPolys') + '\n' +
  between('// ══ Fay Geometrisine Uyumlu Sismik Zonlama', '// ── Fay İzinden Araştırma Poligonu: iz çizimi') +
  '\nthis.K = { korGeometri, korLengths }; this.areaKm2 = areaKm2;', ctx);
const K = ctx.K, PC = ctx.polygonClipping, G = ctx.geodesic.Geodesic.WGS84;
const korHav = (a, b) => 2 * 6371.0088 * Math.asin(Math.sqrt(Math.sin((b[0] - a[0]) * Math.PI / 360) ** 2 + Math.cos(a[0] * Math.PI / 180) * Math.cos(b[0] * Math.PI / 180) * Math.sin((b[1] - a[1]) * Math.PI / 360) ** 2));
// korTraceLine gibi: art arda yinelenen köşeler (≤ 1e-9°) atılır
const tekil = ll => ll.filter((p, i) => !i || Math.abs(ll[i - 1][0] - p[0]) > 1e-9 || Math.abs(ll[i - 1][1] - p[1]) > 1e-9);
const FAY = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'turkiye_diri_fay_mta2026.geojson'), 'utf8'));
const F = []; FAY.features.forEach(f => { const g = f.geometry; if (!g) return; const parts = g.type === 'MultiLineString' ? g.coordinates : g.type === 'LineString' ? [g.coordinates] : [];
  parts.forEach(c => { if (c.length >= 2) F.push({ name: (f.properties || {}).fay_adi || '—', kayma: (f.properties || {}).kayma_turu || null, ll: c.map(([lo, la]) => [la, lo]) }); }); });

const PENCERE = { rfrom: '2025-12-22', rto: '2026-12-22' };
const EMSC_NOT = 'Referans: EMSC, sabit 1 yıl; Türkiye kayıtlarının çoğu AFAD aktarımıdır (Muradiye dizisinde AFAD\'a göre %14 eksik, Mc 1,8; AFAD 1,5).';
const ORTAK = 'Araştırma penceresidir; kırılma genişliği ya da sismojenik zon sınırı değildir.';
// İngilizce karşılıklar (vaka kutusunda ?lang=en; sayılar Türkçesiyle aynı olmalı, scripts/test_dil.js denetler)
const EMSC_NOT_EN = 'Reference: EMSC, fixed 1-year window; most of its records for Türkiye are relayed from AFAD (in the Muradiye sequence it has 14% fewer events than AFAD, Mc 1.8; AFAD 1.5).';
const ORTAK_EN = 'This is a research window, not a rupture width or a seismogenic-zone boundary.';
const SECIM = 'Fay seçimi ve W, 2026-12-05 – 2026-12-22 AFAD ham arşivinde olayların aday faylara uzaklığına göre verildi (analysis/2026-12-23_asama2d_fay_uzakligi).';
const VAKALAR = [
  { ad: 'muradiye-ercis-koridor', merkez: [39.045, 43.737], faylar: ['ERCİŞ FAYI'], W: 20,
    tarayici: { sha9: 'c8bef54ac8ae3e15b05f185eb3906ea9c58e36afbc576c5d3b8807e8d6f2fb63', n: 267, olay: 525, lat: 38.9896, lng: 43.6621, zoom: 10, olusturma: '2026-12-22T22:59:52.252Z' },
    vaka: { baslik: 'Muradiye 2026 — Erciş Fayı koridoru', baslik_en: 'Muradiye 2026 — Erciş Fault corridor', yil: 2026,
      not: 'Olaylar fay izinin kuzeyinde yoğunlaşıyor (medyan +3,1 km; AFAD, 17 gün); koridor simetriktir.',
      not_en: 'Events are concentrated north of the fault trace (median +3.1 km; AFAD, 17 days); the corridor is symmetric.',
      kapsama: 'Uzaklık ölçümünde (AFAD, M ≥ 1,0, N = 491) olayların %97,8\'i Erciş Fayı\'na ≤ 10 km; Çaldıran Fayı\'na medyan uzaklık 24,5 km.',
      isaretler: [{ tur: 'merkez', lat: 38.93717, lon: 43.75567, yon: 'left', metin: '19.12.2026 · Mw 5.7', metin_en: '19 Dec 2026 · Mw 5.7',
        ayrinti: 'Merkez üssü 38.937°K, 43.756°D; derinlik 10,2 km; Mw 5.7', ayrinti_en: 'Epicentre 38.937°N, 43.756°E; depth 10.2 km; Mw 5.7',
        kaynak: 'AFAD olay 737783 (data/arsiv/afad/ham)', kaynak_en: 'AFAD event 737783 (data/arsiv/afad/ham)' }] } },
  { ad: 'sindirgi-simav-koridor', merkez: [39.240, 28.178], faylar: ['SİMAV FAY ZONU', 'DÜVERTEPE FAY ZONU', 'GELENBE FAY ZONU'], W: 20,
    tarayici: { sha9: 'aa94c9882dc147c7e237c9b8f9dad52a4beed5651eb13ab02cc9b9e13b36d328', n: 347, olay: 6105, lat: 39.1768, lng: 28.3077, zoom: 10, olusturma: '2026-12-22T23:00:03.332Z' },
    vaka: { baslik: 'Sındırgı — Simav, Düvertepe ve Gelenbe koridoru', baslik_en: 'Sındırgı — Simav, Düvertepe and Gelenbe corridor', tur: 'izleme', yil: '',
      kapsama: 'Uzaklık ölçümünde (AFAD, M ≥ 1,0, N = 205) olayların %88,8\'i üç faydan birine ≤ 10 km; tek bir fay en çok %53,7 kapsar.', isaretler: [] } },
  { ad: 'malatya-dafz-koridor', merkez: [38.355, 38.309], faylar: ['DOĞU ANADOLU FAY ZONU', 'KALE FAYI'], W: 20,
    tarayici: { sha9: '99a19587040e5b76bbe990202d1b8425202834a25c53b8bd04689eea4f8ed1f5', n: 544, olay: 2564, lat: 38.1838, lng: 38.3416, zoom: 10, olusturma: '2026-12-22T23:00:07.698Z' },
    vaka: { baslik: 'Malatya — Doğu Anadolu Fay Zonu ve Kale Fayı koridoru', baslik_en: 'Malatya — East Anatolian Fault Zone and Kale Fault corridor', tur: 'izleme', yil: '',
      not: 'Olaylar fay izinin kuzeyinde yoğunlaşıyor (medyan +4,2 km; AFAD, 17 gün); koridor simetriktir.',
      not_en: 'Events are concentrated north of the fault trace (median +4.2 km; AFAD, 17 days); the corridor is symmetric.',
      kapsama: 'Uzaklık ölçümünde (AFAD, M ≥ 1,0, N = 133) olayların %68,4\'ü DAFZ\'a ≤ 10 km; Kale Fayı tek başına %15,8. Malatya Fayı koridora alınmadı (medyan 53,3 km).', isaretler: [] } },
  { ad: 'mugla-gokova-koridor', merkez: [37.215, 28.363], faylar: ['GÖKOVA FAY ZONU'], W: 30,
    tarayici: { sha9: '9119f18a8a6d24ebfa08e580986961746df44fc0a2a4abb36891468c1ee3c414', n: 312, olay: 786, lat: 37.0601, lng: 28.1551, zoom: 11, olusturma: '2026-12-22T23:00:11.332Z' },
    vaka: { baslik: 'Muğla — Gökova Fay Zonu koridoru', baslik_en: 'Muğla — Gökova Fault Zone corridor', tur: 'izleme', yil: '',
      kapsama: 'Uzaklık ölçümünde (AFAD, M ≥ 1,0, N = 49; örneklem küçük) olayların %89,8\'i Gökova Fay Zonu\'na ≤ 15 km. Datça Fayı koridora alınmadı (medyan 45,4 km).', isaretler: [] } },
];
const yaz = process.argv.includes('--yaz'); let hata = 0;
for (const v of VAKALAR) {
  const lines = F.filter(P => v.faylar.includes(P.name) && P.ll.some(q => korHav(q, v.merkez) <= 50)).map(P => tekil(P.ll));
  const r = K.korGeometri(lines, { W: v.W, p: 0.5, cap: 'yuvarlak', temiz: true, sekil: 'koridor' }, PC, G);
  if (!r || r.polys.length !== 1 || r.polys[0].length !== 1) { console.log('KALDI', v.ad, 'tek parça/deliksiz değil'); hata++; continue; }
  let ring = r.polys[0][0].slice(); const a = ring[0], z = ring[ring.length - 1]; if (a[0] === z[0] && a[1] === z[1]) ring.pop();   // Leaflet kapanış köşesini atar
  const rpoly = ring.map(p => p.join(',')).join(';'), sha = crypto.createHash('sha256').update(rpoly).digest('hex');
  // Tarayıcı (V8/Chrome) ile Node'un Math kitaplıkları son basamakta (1 ulp) ayrışabilir: denetim 9 ondalığa (≈ 0,1 mm) yuvarlanmış köşelerle yapılır
  const sha9 = crypto.createHash('sha256').update(ring.map(p => p.map(x => x.toFixed(9)).join(',')).join(';')).digest('hex');
  const la = ring.map(p => p[0]), lo = ring.map(p => p[1]), { Luni } = K.korLengths(lines, G);
  const alan = ctx.areaKm2({ type: 'MultiPolygon', polys: r.polys });
  const esit = sha9 === v.tarayici.sha9 && ring.length === v.tarayici.n;
  console.log(esit ? 'GEÇTİ' : 'KALDI', v.ad, JSON.stringify({ parca_mta: lines.length, kose: ring.length, L_birlesik_km: +Luni.toFixed(3), alan_km2: +alan.toFixed(1), sitedeki_geometriyle_ayni_9_ondalik: sha9 === v.tarayici.sha9 }));
  if (!esit) { hata++; continue; }
  const j = {
    _aciklama: 'EQ-Live Türkiye preset: kayıpsız analiz parametreleri. "_" ile başlayan alanlar uygulanmaz.',
    _olusturma: v.tarayici.olusturma,
    _vaka: { ...(v.vaka.tur ? { tur: v.vaka.tur } : {}), baslik: v.vaka.baslik, baslik_en: v.vaka.baslik_en, yil: v.vaka.yil,
      bilgi: `W = ${v.W} km, ≈ ${Math.round(alan).toLocaleString('tr-TR')} km² · izleme bölgesi (?izle=1)`,
      bilgi_en: `W = ${v.W} km, ≈ ${Math.round(alan).toLocaleString('en-US')} km² · monitoring region (?izle=1)`,
      aciklama: `MTA fay izi boyunca her yana ${v.W / 2} km (L_birleşik ≈ ${Luni.toFixed(1).replace('.', ',')} km). ${ORTAK}${v.vaka.not ? ' ' + v.vaka.not : ''} ${EMSC_NOT}`,
      aciklama_en: `${v.W / 2} km on each side of the MTA fault trace (combined L ≈ ${Luni.toFixed(1)} km). ${ORTAK_EN}${v.vaka.not_en ? ' ' + v.vaka.not_en : ''} ${EMSC_NOT_EN}`,
      kaynak: 'fay: MTA TDFH-2026 · katalog: EMSC FDSN' + (v.vaka.isaretler.length ? ' · ana şok: AFAD' : ''),
      kaynak_en: 'fault: MTA TDFH-2026 · catalogue: EMSC FDSN' + (v.vaka.isaretler.length ? ' · mainshock: AFAD' : ''),
      katmanlar: ['labels'], isaretler: v.vaka.isaretler },
    _olay_sayisi: v.tarayici.olay, _poligon_nokta: ring.length,
    lat: v.tarayici.lat, lng: v.tarayici.lng, zoom: v.tarayici.zoom,
    rminlat: Math.min(...la), rmaxlat: Math.max(...la), rminlon: Math.min(...lo), rmaxlon: Math.max(...lo),
    rlimit: 20000, rorder: 'time', rfrom: PENCERE.rfrom, rto: PENCERE.rto, btn: 100, bclass: 1, rpoly,
    _koridor: { W_km: v.W, ust_pay: 0.5, uc: 'yuvarlak', L_birlesik_km: +Luni.toFixed(3), alan_km2: +alan.toFixed(1), mta_parca: lines.length, fay_adlari: v.faylar,
      gerekce: `${SECIM} ${v.vaka.kapsama}`,
      ...(v.vaka.not ? { asimetri: 'İşaretli dik uzaklık ve küme ekseni: analysis/2026-12-23_asama2d_fay_uzakligi/asama2d_isaretli_uzaklik.csv, asama2d_kume_ekseni.csv' } : {}),
      secim: 'adı listede olan ve en az bir köşesi merkeze ≤ 50 km olan MTA parçalarının tamamı', merkez: v.merkez, arac: 'fault-trace-zonation-v2 (2026-12-22) · scripts/vaka_koridor_preset.cjs', rpoly_sha256: sha },
  };
  if (yaz) fs.writeFileSync(path.join(ROOT, 'presets', v.ad + '.json'), JSON.stringify(j, null, 2) + '\n');
}
if (yaz && !hata) { const p = path.join(ROOT, 'presets', 'index.json'), ix = JSON.parse(fs.readFileSync(p, 'utf8'));
  VAKALAR.forEach(v => { if (!ix.vakalar.includes(v.ad)) ix.vakalar.push(v.ad); }); fs.writeFileSync(p, JSON.stringify(ix, null, 2) + '\n'); }
console.log(hata ? `${hata} preset tutmadı` : (yaz ? 'presetler yazıldı' : 'hepsi tutuyor (yazmak için --yaz)')); process.exit(hata ? 1 : 0);
