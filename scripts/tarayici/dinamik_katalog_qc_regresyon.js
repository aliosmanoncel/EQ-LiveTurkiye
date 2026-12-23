// Tarayıcı kabul testi — dinamik katalog veri kalitesi (QC-1…QC-4, 2026-12-14, Rapor 4 Bölüm 6).
// Ağ gerekmez: EMSC ve USGS FDSN yanıtları taklit edilir.
// Denetimler (her biri başarısızsa çıkış kodu 1):
//  K1  Eksik/kesilmiş katalogda Mc hesaplanmaz:
//      K1a EMSC tek sorgu limite takılır (500/500) → bölge bilgi kutusunda "Mc/b: hesaplanmadı", Auto-Mc yok.
//      K1b Aynı katalog limitin altında (499 olay) → Auto-Mc gösterilir (kontrol).
//      K1c (C5, uçtan uca) USGS parçalı sorgu: 21.000 olay 30 dakikada, sayım servisi eskimiş (%60) → 2 saatten kısa
//          parça 20.000'de kalır, bölünemez (anyCapped) → regionCapped, "Mc/b: hesaplanmadı" ve doğru neden; bayrak elle
//          kurulmaz. (Önceki K1c bayrağı elle kuruyordu.)
//  K2  Katalog kesme sınırı (en küçük M = MAXC) → Mc yerine açıklayıcı uyarı:
//      K2a EMSC, M 2,0'da kesilmiş katalog → "Mc/b: belirlenemez … M 2,0 değerinde kesilmiş", Auto-Mc yok (C5 metni).
//      K2b Doğal (kesilmemiş) katalog → Auto-Mc gösterilir, uyarı yok.
//      K2c Elle Mc (2,5) girilince b hesaplanır, kesme uyarısı eklenir.
//      K2d Tarihsel Katalog modunda kural uygulanmaz (davranış değişmez).
//      K2e (v2) Gerçek EMSC Türkiye 2016 dağılımı (2,0 altında %1,2 sızıntı) uçtan uca → "belirlenemez".
//      K2f (v2) Saf sınıflayıcı dkKesmeSinifla, gerçek katalog fikstürü (238 pencere: EMSC/USGS dinamik, statik
//          tarihsel ve Marmara) üzerinde Python referans kuralıyla BİREBİR aynı karar (parite).
//  K3  USGS 20.000 sınırına ulaşan parça yeniden bölünür: count servisi eskimiş (gerçeğin %60'ı) → plan 1 parça,
//      sorgu 20.000 döner → yeniden bölünür; tüm 25.000 olay benzersiz gelir, anyCapped=false, nResplit ≥ 1.
//  K4  USGS kaynak ajans ve olay türü korunur: parseGeoJSON net/sources/evtype alanlarını taşır; bilgi kutusu
//      "USGS kaynak ağ" ve "deprem dışı" sayısını gösterir; olaylar süzülmez (N aynı).
//  K5  (düzeltme 3 + C2) Son sayım: bir alt aralığın sayımı kalıcı olarak hatalı 0 dönerse eksik indirme sessizce
//      kabul edilmez — C2 sonrası tek kurtarma turu (yeniden sayım) açığı kapatamaz → AÇIK HATA: durum satırında
//      "hâlâ … olay eksik … eksik katalogla analiz yapılmadı" (uçtan uca, fetchRegionEventsLive üzerinden).
//      (C2 öncesi davranış: eksik bayrağı + "EKSİK İNDİRME" + "Mc/b: hesaplanmadı".)
//  C3 (PR #122 D3) — canlı bölge sorgusu hata verir ya da iptal edilirse önceki sonuç güncel gibi görünmez:
//  K6  başarılı sorgudan sonra HATA (USGS 503): kırmızı durum satırı "önceki sorguya ait", bilgi kutusunun başında
//      "Son sorgu tamamlanamadı … pencere 2020-01-01 → 2020-12-31", Mc/b satırı gri ve "[önceki sorgu — güncel değil]",
//      regionEvents silinmez (N aynı).
//  K6b art arda başarısızlık: 1. başarılı → 2. hata → 3. hata → 4. iptal; her adımda işaretler 1. sorgunun
//      penceresini ve kaynağını gösterir (önceki başarısız sorgu "önceki sonuç" sayılmaz), N değişmez.
//  K7  başarılı sorgudan sonra İPTAL (onay penceresi reddedilir): aynı işaretler, neden "iptal edildi".
//  K8  ardından başarılı sorgu: işaretler temizlenir, durum satırı hata değil.
//  K9  önceki başarılı sonuç yokken (ilk sorgu) hata ve iptal: yalnız kırmızı durum satırı; bilgi kutusunda eski-sonuç
//      uyarısı, boş tarih/pencere ("undefined", "—" pencere) yok.
//  C5 (PR #122 B1 metin daraltma ve kalan test boşlukları):
//  K10 0,2 adımlı (yalnız çift onda birler) doğal EMSC kataloğu, uçtan uca → yanlış kesme yok, Auto-Mc gösterilir.
//  K11 Kullanıcının "Min M" süzgeci (2,0) kesme yaratır → metin "Min M" süzgecini söyler.
//  K12 Poligon süzgeci + bölünemeyen parça (K1c verisi) → poligon dışı olaylar dışlanır, bayrak korunur, Mc/b yok.
//  K13 Kapsam notu: QC-1 ve QC-2 uyarılarında "yalnızca Bölge Analizi satırında uygulanır" notu var; elle Mc kesmenin
//      üstündeyse kesme notu bilgi düzeyinde (ℹ), değilse uyarı (⚠); parça günlüğünde genelleyici "Mc/b hesaplanmaz" yok.
//  v3 bağımsız inceleme düzeltmeleri:
//  K14 (C7, D1) parçalı EMSC eksik katalog (neden 'emsc-eksik') → ardından yeni sorgu fetchRegionEvents üzerinden başarısız:
//      eski sonuç gösteriminde neden hâlâ 'emsc-eksik' (USGS 20.000 değil), parça günlüğü geri gelir.
//  K14b (C13, v4 incelemesi #3) parçalı EMSC eksik katalog (günlük dolu) → üst üste iki sorgu fetchRegionEvents ile:
//      A (yavaş USGS, 503) ve B (EMSC, 503; en son başlatılan) → günlük geri gelir ve doludur (saklanan kayıt
//      ikinci sorguda null ile ezilmez). Ardından statik AFAD yüklemesi başarılı → saklanan kayıt temizlenir; sonraki
//      canlı hata eski EMSC günlüğünü geri getirmez.
//  K15 (C8, D2) EMSC sorgusu başarılı (400 olay) → kaynak USGS'ye çevrilir, USGS 503: eski sonuçta USGS'ye özgü
//      QC-4 satırı ("USGS kaynak ağ", "deprem dışı") YOK, kaynak etiketi "EMSC (canlı sorgu)", eski-sonuç işareti var.
//  K16 (C10, Ö1) yarış: yavaş USGS sorgusu A başlar, hızlı EMSC sorgusu B başarılı olur, sonra A 503 verir → ekrandaki B
//      sonucu "eski" diye işaretlenmez; durum satırı A'nın geride kaldığını söyler.
//  K16b (C14) K16'nın üretim yolu: iki sorgu da fetchRegionEvents ile (A yavaş USGS 503, B EMSC başarılı) → aynı beklenti.
//  K17 (C10, Ö2) USGS tek sorgu 200 + HTML gövde (<i id="enj">) → hata mesajı bilgi kutusuna ve durum satırına kaçışlı
//      yazılır; sayfada id="enj" öğesi oluşmaz.
//  K18 (C11, Ö3) EMSC tek sorgu: başarılı (N > 0) → ardından HTTP 503: açık hata ("EMSC HTTP 503"), önceki sonuç korunur
//      ve "eski" diye işaretlenir (eskiden sessizce 0 olay). Ardından HTTP 204: gerçekten boş, hata yok, N = 0.
//  K15b (C12, v4 incelemesi #1–#2) kaynak etiketi ve eski-sonuç uyarısı aynı kayıttan, tüm kaynaklar için:
//      (a) AFAD yüklü (60 olay) → canlı USGS 503: "Kaynak: AFAD …", uyarıda "(AFAD, …)";
//      (e) AFAD boş sonuç (0 olay) → canlı USGS 503: liste boş, eski-sonuç uyarısı ve "önceki sorguya ait" YOK;
//      (b) USGS yüklü → AFAD dosyası 500 (veri ekranda kalır): eski diye işaretli, "Kaynak: USGS", uyarıda "(USGS, …)";
//      (c) USGS yüklü → SCEDC manifest 500 (liste boşalır): "Kaynak: SCEDC SCSN", eski-sonuç uyarısı ve eski ad YOK;
//      (d) regionSourceLabel(undefined | null | '' | 'bilinmeyen') = regionSourceLabel().
//  #163 (B1 tam çözümü) — doğrulama durumu ve kaynak bilgisi çıktılarda:
//  B1 (E1) bolgeKatalogDurumu(): doğal → tam/doğrulanmış; kesik EMSC → 'kesik', kaynak EMSC; bölünemeyen USGS parçası →
//      'eksik'/'parca-siniri'; elle Mc kesmenin üstünde → bilgi düzeyi (uyarı yok); başarısız sorgudan sonra → eski.
//  B2 (E2) Zaman–Büyüklük paneli: kesik katalogda kırmızı bant (neden + kaynak), TÜM .tmStats kutuları (Time-Mag, b(t),
//      G–R + P30/Poisson, Benioff) gri "doğrulanmamış"; declustering (GK74) açıkken de; doğal katalogda bant yok, gri
//      yok; elle Mc kesmenin üstünde → ℹ bilgi bandı, gri yok; başarısız sorgudan sonra bant "önceki sorguya ait".
//  B3 (E3) Katalog karşılaştırması (ham/bağımsız/bağımlı, GK74): kesik katalogda tablonun üstünde "Katalog doğrulanmamış"
//      satırı (neden + kaynak), tablo gri; doğal katalogda uyarı yok, tablo gri değil, kaynak satırı var.
//  B4 (E4) Bölge karşılaştırması: kesik EMSC kataloğuyla eklenen bölge (eklerken kaynak seçimi USGS'ye çevrilmiş) →
//      "Katalog" EMSC (verinin kaynağı), "Katalog durumu" ⚠ doğrulanmamış (kesik), sütunu gri, uyarı notu; doğal katalogla
//      eklenen bölge → "doğrulandı", gri değil.
//  B5 (E5) CSV: bölge ve G–R dışa aktarımlarının başlığında "# Katalog kaynağı" ve "# Katalog doğrulama durumu"
//      (kesik → DOĞRULANMAMIŞ, doğal → doğrulandı); veri satırları ve sütun başlığı değişmez (satır sayısı = N);
//      bölge karşılaştırması CSV'sinde katalog_durumu ve katalog_durumu_aciklama sütunları.
//  B6 (E6) Poster: kesik katalogda AGU posteri (TR ve EN) Sonuçlar'da "⚠ Katalog doğrulanmamış" / "Catalogue not verified"
//      ve Veri ve yöntem'de kaynak + "katalog doğrulanmamış"; hızlı özet PNG (16:9) bant satırını ve "— doğrulanmamış"
//      etiketlerini içerir; kaynak seçimi USGS'ye çevrilmiş olsa da posterdeki kaynak EMSC (verinin kaynağı); doğal katalogda
//      bu uyarıların hiçbiri yok. Poster üretimi engellenmez.
//  B7 (#171 K5) Yalnız 2018–2022 kesik: durum 'kismen_kesik'; Mc ve b gösterilir, uyarı eklenir; bant, CSV, poster (TR/EN) ve İngilizce
//      arayüz aynı bulguyu taşır; elle Mc kesmenin üstünde → bilgi düzeyi, gri yok.
//  B8 (#171 K1/K2/K4) Dönem önerisi: basamaklar kapalıyken yalnız öneri (tek Mc sonucu ve adres değişmez); "Dönemleri uygula" basamakları kurar.
//  B9 (#171 K3/K3b) Dönem içi karışım: tür uyarısı (sayı değişmez); dönüşümde Mc ve ΔM basamağa taşınır; dönüşüm değişince eski basamak uyarısı.
//  E   Sayfa hatası yok.
// Ortam: LB (leaflet paketleri), PORT (yerel sunucu), BEKLENEN=yeni|eski (eski: main davranışını belgelemek için,
//        çıkış kodu her zaman 0, sonuçlar yazdırılır).
// Kullanım: LB=/tmp/lb PORT=8781 node scripts/tarayici/dinamik_katalog_qc_regresyon.js
const { chromium } = require('playwright');
const LB = process.env.LB, PORT = process.env.PORT || '8781', ESKI = process.env.BEKLENEN === 'eski';
const sonuc = {}, hatalar = [];
const dogrula = (ad, kosul, ayrinti) => { sonuc[ad] = kosul ? 'GEÇTİ' : 'KALDI'; if (!kosul) hatalar.push(ad + ': ' + JSON.stringify(ayrinti).slice(0, 1200)); };

// Sentetik büyüklükler (tekrarlanabilir LCG)
function rng(seed) { let s = seed >>> 0; return () => ((s = (1664525 * s + 1013904223) >>> 0) / 4294967296); }
function grMags(n, mmin, b, seed, detect) {   // detect: { mu, sd } → altında olasılıksal algılama (doğal katalog)
  const r = rng(seed), out = [];
  while (out.length < n) {
    // kesik katalog: alt sınıf tam genişlikte (gerçek kataloglar 0,1 adımla raporlar) → mmin − 0,05'ten başla
    const m = (detect ? detect.mu - 1.2 : mmin - 0.05) - Math.log10(1 - r()) / b;
    if (detect) { const z = (m - detect.mu) / detect.sd, p = 0.5 * (1 + Math.tanh(0.8 * z * 1.2)); if (r() > p) continue; }
    out.push(Math.round(m * 10) / 10);
  }
  return out;
}
const T0 = Date.parse('2020-01-01T00:00:00Z'), T1 = Date.parse('2021-01-01T00:00:00Z');
const emscText = mags => '#EventID|Time|Latitude|Longitude|Depth/km|Author|Catalog|Contributor|ContributorID|MagType|Magnitude|MagAuthor|EventLocationName\n' +
  mags.map((m, i) => [`2020_${String(i).padStart(7, '0')}`, new Date(T1 - (i + 1) * 3600e3 * 8).toISOString().replace('Z', ''), (40.5 + (i % 10) * 0.03).toFixed(3), (29 + (i % 7) * 0.04).toFixed(3), 10, 'EMSC', 'EMSC-RTS', 'EMSC', i, 'ML', m.toFixed(1), 'EMSC', 'TEST'].join('|')).join('\n');

// USGS sahte veri tabanı: 25.000 olay, eşit aralıklı; count servisi "eskimiş" (gerçeğin %60'ı).
let NUS = 25000, usTimes = Array.from({ length: NUS }, (_, i) => T0 + Math.floor((i + 0.5) * (T1 - T0) / NUS));
const NUS0 = NUS, usTimes0 = usTimes;
// C5 K1c/K12: 21.000 olay 2020-06-01 12:00'den itibaren 30 dakika içinde (bölünemeyen yoğun parça)
const yogunVeri = () => { NUS = 21000; usTimes = Array.from({ length: NUS }, (_, i) => Date.parse('2020-06-01T12:00:00Z') + Math.floor(i * 1800e3 / NUS)); };
const normalVeri = () => { NUS = NUS0; usTimes = usTimes0; };
const usMags = grMags(NUS, 2.5, 1.0, 7);
const usNet = i => (i % 10 === 0 ? 'ak' : 'us'), usType = i => (i % 97 === 0 ? 'quarry blast' : 'earthquake');
let sayimOran = 0.6, sifirAralik = null;   // K5 için: doğru sayım + bir alt aralıkta hatalı 0
let usgsBozuk = false, dialogRed = false;   // C3: K6–K9
let emscMod = null;   // C7/C11
let usgsGecikmeMs = 0, usgsOzelGovde = null;   // C10: K16 (yavaş sorgu yarışı), K17 (HTML içeren hata gövdesi)
let afadBozuk = false, scedcBozuk = false, afadVeri = null;   // C12: K15b (statik kaynak hata yolları)
function usgsYanit(url, sayac) {
  const u = new URL(url), q = u.searchParams;
  const t0 = Date.parse(q.get('starttime') + (/Z$/.test(q.get('starttime')) ? '' : 'Z')), t1 = Date.parse(q.get('endtime') + (/Z$/.test(q.get('endtime')) ? '' : 'Z'));
  const idx = []; for (let i = 0; i < NUS; i++) if (usTimes[i] >= t0 && usTimes[i] <= t1) idx.push(i);
  if (/\/count/.test(u.pathname)) { sayac.count++; if (sifirAralik && t0 >= sifirAralik[0] && t1 <= sifirAralik[1]) return { count: 0 }; return { count: Math.round(idx.length * sayimOran) }; }
  sayac.query++;
  const lim = +(q.get('limit') || 20000), sec = idx.slice(0, lim);
  return { type: 'FeatureCollection', features: sec.map(i => ({ type: 'Feature', id: `us${i}`,
    properties: { mag: usMags[i], magType: 'mb', place: 'TEST', time: usTimes[i], net: usNet(i), sources: `,${usNet(i)},`, type: usType(i) },
    geometry: { type: 'Point', coordinates: [29 + (i % 50) * 0.01, 40.5 + (i % 30) * 0.01, 10] } })) };
}

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 860 }, serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  p.on('dialog', d => (dialogRed ? d.dismiss() : d.accept()));
  const sayac = { count: 0, query: 0 }; let emscGovde = '';
  if (ctx.routeWebSocket) await ctx.routeWebSocket(/./, ws => ws.close());
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js', contentType: 'application/javascript' }));
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css', contentType: 'text/css' }));
  await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js', contentType: 'application/javascript' }));
  // emscMod (C7, C11): null = her istekte emscGovde; 'eksik' = sayım 120, parça indirmesi 503 (eksik parçalı katalog);
  // 'bozuk' = her istek 503.
  await ctx.route(u => /seismicportal\.eu\/fdsnws/.test(u.href), r => {
    if (emscMod === 'bozuk') return r.fulfill({ status: 503, contentType: 'text/plain', body: 'Service Unavailable' });
    if (emscMod === '204') return r.fulfill({ status: 204, body: '' });
    if (emscMod === 'eksik') return /\/count/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/xml', body: '<Events>120</Events>' }) : r.fulfill({ status: 503, contentType: 'text/plain', body: 'Service Unavailable' });
    return r.fulfill({ status: 200, contentType: 'text/plain', body: emscGovde }); });
  await ctx.route(u => /earthquake\.usgs\.gov\/fdsnws/.test(u.href), async r => { if (usgsGecikmeMs) await new Promise(z => setTimeout(z, usgsGecikmeMs));
    if (usgsOzelGovde != null) return r.fulfill({ status: 200, contentType: 'text/html', body: usgsOzelGovde });
    return usgsBozuk ? r.fulfill({ status: 503, contentType: 'text/plain', body: 'Service Unavailable' }) : r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(usgsYanit(r.request().url(), sayac)) }); });
  await ctx.route(u => /raw\.githubusercontent\.com/.test(u.href), r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ generated: new Date().toISOString(), events: [] }) }));
  await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet|seismicportal\.eu\/fdsnws|earthquake\.usgs\.gov\/fdsnws|raw\.githubusercontent\.com/.test(u.href), r => r.abort());
  await p.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'domcontentloaded' });
  // C12: statik kaynak dosyalarını bozmak için (sonradan kaydedilen yönlendirme önceliklidir)
  await ctx.route(u => /eq_[a-z]+_afad\.json/.test(u.href), r => afadBozuk ? r.fulfill({ status: 500, contentType: 'text/plain', body: 'x' })
    : afadVeri ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ generated: new Date().toISOString(), events: afadVeri }) }) : r.fallback());
  await ctx.route(u => /data\/scedc\/manifest\.json/.test(u.href), r => scedcBozuk ? r.fulfill({ status: 500, contentType: 'text/plain', body: 'x' }) : r.fallback());
  await p.waitForFunction(() => typeof fetchRegionEventsLive === 'function' && typeof map !== 'undefined' && map._loaded, null, { timeout: 60000 });
  // C12/C14: durum satırı günlüğü — arka plandaki katalog yükleyicisi durum satırını sonradan ezebildiği için testler,
  // bölge sorgusunun yazdığı mesajı (metin + kırmızı/hata bayrağı) bu günlükten denetler. Ürün davranışı değişmez.
  await p.evaluate(() => { const asil = setStatus; window.__durumlar = [];
    setStatus = function (m, hata) { window.__durumlar.push({ m: String(m), hata: !!hata }); return asil.apply(this, arguments); }; });

  // Ortak: bölge dikdörtgeni, tarih aralığı, kaynak
  const hazirla = (kaynak, opts = {}) => p.evaluate(([kaynak, o]) => {
    historicalMode = !!o.tarihsel; regionSource = kaynak;
    if (regionRect) map.removeLayer(regionRect);
    regionRect = L.rectangle([[40.4, 28.8], [41.0, 29.6]]).addTo(map); regionIsPolygon = false; regionIsCircle = false;
    document.getElementById('regionDateFrom').value = '2020-01-01'; document.getElementById('regionDateTo').value = '2020-12-31';
    document.getElementById('regionLimit').value = String(o.limit || 500);
    document.getElementById('regionOrder').value = 'time';
    document.getElementById('regionMagMin').value = o.magMin || ''; document.getElementById('regionMcOverride').value = o.mcOverride || '';
    document.getElementById('regionChunked').checked = !!o.parcali;
  }, [kaynak, opts]);
  const infoMetni = () => p.evaluate(() => document.getElementById('regionInfo').textContent);
  const calistir = (kaynak) => p.evaluate(k => fetchRegionEventsLive(regionRect.getBounds(), k).then(() => ({ N: regionEvents.length, capped: regionCapped, info: document.getElementById('regionInfo').textContent })), kaynak);

  // K1a/K1b — EMSC tek sorgu limiti
  const dogal = grMags(500, 1.5, 1.0, 11, { mu: 2.2, sd: 0.25 });
  emscGovde = emscText(dogal); await hazirla('emsc', { limit: 500 });
  const k1a = await calistir('emsc');
  dogrula('K1a_limitte_Mc_yok', k1a.capped && /Mc\/b: hesaplanmadı/.test(k1a.info) && !/Auto-Mc/.test(k1a.info), k1a);
  emscGovde = emscText(dogal.slice(0, 499)); await hazirla('emsc', { limit: 500 });
  const k1b = await calistir('emsc');
  dogrula('K1b_limit_alti_Mc_var', !k1b.capped && /Auto-Mc/.test(k1b.info), k1b);

  // K2 — kesme sınırı
  const kesik = grMags(400, 2.0, 1.0, 21);   // en küçük 2,0 = tepe
  emscGovde = emscText(kesik); await hazirla('emsc', { limit: 2000 });
  const k2a = await calistir('emsc');
  dogrula('K2a_kesmede_uyari', /Mc\/b: belirlenemez/.test(k2a.info) && (ESKI ? /M 2\.0'de kesilmiş/ : /M 2,0 değerinde kesilmiş/).test(k2a.info) && !/Auto-Mc/.test(k2a.info), k2a);
  emscGovde = emscText(grMags(400, 1.5, 1.0, 31, { mu: 2.2, sd: 0.25 })); await hazirla('emsc', { limit: 2000 });
  const k2b = await calistir('emsc');
  dogrula('K2b_dogal_katalog_Mc_var', /Auto-Mc/.test(k2b.info) && !/kesilmiş görünüyor/.test(k2b.info), k2b);
  emscGovde = emscText(kesik); await hazirla('emsc', { limit: 2000, mcOverride: '2.5' });
  const k2c = await calistir('emsc');
  dogrula('K2c_elle_Mc_b_var_uyari_ekli', /Selected-Mc = 2\.5/.test(k2c.info) && /b = \d/.test(k2c.info) && /kesilmiş görünüyor/.test(k2c.info), k2c);
  const k2d = await p.evaluate(([mags]) => { historicalMode = true; document.getElementById('regionMcOverride').value = ''; const ev = mags.map((m, i) => ({ mag: m, time: new Date(1.6e12 + i * 1e6) }));
    const s = computeRegionStatsLine(ev, 'time', false, null); historicalMode = false; return s; }, [kesik]);
  dogrula('K2d_tarihselde_kural_yok', /Auto-Mc/.test(k2d) && !/belirlenemez/.test(k2d), k2d.slice(0, 200));

  // K2e — gerçek 2016 dağılımı (fikstürden), uçtan uca
  const FX = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'fixtures', 'qc2_gercek_katalog_histogramlari.json'), 'utf8'));
  const h16 = FX.find(f => f.id === 'EMSC dinamik|Türkiye|2016').h, m16 = [];
  Object.entries(h16).forEach(([b, n]) => { for (let i = 0; i < n; i++) m16.push(+b / 10); });
  emscGovde = emscText(m16); await hazirla('emsc', { limit: 20000 });
  const k2e = await calistir('emsc');
  dogrula('K2e_gercek_2016_sizintili_kesme', /Mc\/b: belirlenemez/.test(k2e.info) && (ESKI ? /M 2\.0'de kesilmiş/ : /M 2,0 değerinde kesilmiş/).test(k2e.info) && !/Auto-Mc/.test(k2e.info), { N: k2e.N, info: k2e.info.slice(-300) });
  // K2f — parite (saf fonksiyon)
  const k2f = await p.evaluate(fx => { if (typeof dkKesmeSinifla !== 'function') return { yok: true };
    const fark = []; let n = 0;
    for (const f of fx) { const k = []; for (const [b, c] of Object.entries(f.h)) for (let i = 0; i < c; i++) k.push(+b);
      const r = dkKesmeSinifla(k); const js = k.length < 50 ? null : !!r; n++; if (js !== f.beklenen) fark.push([f.id, js, f.beklenen]); }
    return { n, fark: fark.slice(0, 5), nFark: fark.length }; }, FX);
  dogrula('K2f_python_parite_238', !k2f.yok && k2f.n === FX.length && k2f.nFark === 0, k2f);

  // K3 — USGS yeniden bölme
  const k3 = await p.evaluate(() => fetchUsgsChunked(regionRect.getBounds(), new Date('2020-01-01T00:00:00Z'), new Date('2020-12-31T23:59:59Z'), { magMin: 0 })
    .then(r => ({ N: r.events.length, anyCapped: r.info.anyCapped, nResplit: r.info.nResplit ?? null, nChunks: r.info.nChunks, uniq: new Set(r.events.map(e => e.eid)).size })));
  dogrula('K3_20000_parca_yeniden_bolunur', k3.N === NUS && k3.uniq === NUS && !k3.anyCapped && k3.nResplit >= 1, { ...k3, sayac });

  // K1c — bölünemeyen parça (anyCapped) → Mc yok: regionCapped=true ile bilgi kutusu
  // K1c — uçtan uca: bölünemeyen yoğun parça (anyCapped) gerçek sorgu akışıyla oluşur, bayrak elle kurulmaz
  yogunVeri(); sayimOran = 0.6; await hazirla('usgs', { limit: 20000, parcali: true });
  const k1c = await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'usgs').then(() => ({ N: regionEvents.length, capped: regionCapped,
    anyCapped: !!(regionChunkInfo && regionChunkInfo.anyCapped),
    planCapped: !!(regionChunkInfo && regionChunkInfo.plan.some(q => q.capped)), log: (document.getElementById('regionChunkLog') || {}).textContent || '', neden: typeof bolgeKatalogNedeni === 'function' ? bolgeKatalogNedeni() : null,
    info: document.getElementById('regionInfo').textContent, durum: document.getElementById('statusTxt').textContent })));
  // C9 (v3 inceleme D3): parça günlüğünde 20.000'de kalan parça satırı 🔴 ile işaretli ve "yeniden bölündü" satırları var
  dogrula('K1c_parca_sinirinda_Mc_yok', k1c.anyCapped && k1c.capped && k1c.N > 0 && (ESKI || (k1c.planCapped && /\d\. [^\n]*indirilen 20000 🔴/.test(k1c.log) && /yeniden bölündü/.test(k1c.log))) && /Mc\/b: hesaplanmadı/.test(k1c.info) && !/Auto-Mc/.test(k1c.info)
    && (ESKI || (k1c.neden === 'parca-siniri' && /20\.000 kayıt sınırına ulaştı ve bölünemedi/.test(k1c.info) && !/"Parçalı" sorguyu açın/.test(k1c.info))),
    { N: k1c.N, capped: k1c.capped, anyCapped: k1c.anyCapped, planCapped: k1c.planCapped, log: k1c.log.slice(0, 500), neden: k1c.neden, info: k1c.info.slice(-400), durum: k1c.durum.slice(0, 200) });
  // K12 — poligon süzgeci + bölünemeyen parça: bayrak korunur
  await p.evaluate(() => { if (regionRect) map.removeLayer(regionRect);
    regionRect = L.polygon([[40.4, 28.8], [41.0, 28.8], [41.0, 29.25], [40.4, 29.25]]).addTo(map); regionIsPolygon = true; regionIsCircle = false; });
  const k12 = await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'usgs').then(() => ({ N: regionEvents.length, capped: regionCapped,
    pc: regionPolyCounts, info: document.getElementById('regionInfo').textContent })));
  dogrula('K12_poligon_ve_parca_siniri_bayrak_korunur', k12.capped && k12.pc && k12.pc.dis > 0 && k12.pc.ic > 0 && k12.N === k12.pc.ic && /Mc\/b: hesaplanmadı/.test(k12.info) && !/Auto-Mc/.test(k12.info),
    { N: k12.N, capped: k12.capped, pc: k12.pc, info: k12.info.slice(-300) });
  await p.evaluate(() => { regionIsPolygon = false; });
  normalVeri();

  // K4 — USGS ajans/olay türü
  await hazirla('usgs', { limit: 20000 });
  const k4 = await p.evaluate(() => {
    const js = { features: [{ id: 'a1', properties: { mag: 3.1, magType: 'ml', place: 'x', time: 1.6e12, net: 'ak', sources: ',ak,us,', type: 'quarry blast' }, geometry: { coordinates: [29, 40.6, 5] } }] };
    const e = parseGeoJSON(js)[0]; return { net: e.net, sources: e.sources, evtype: e.evtype }; });
  const k4b = await p.evaluate(() => { const t0 = new Date('2020-12-01T00:00:00Z'); document.getElementById('regionDateFrom').value = '2020-12-01';
    return fetchRegionEventsLive(regionRect.getBounds(), 'usgs').then(() => ({ N: regionEvents.length, nDisi: regionEvents.filter(e => e.evtype && e.evtype !== 'earthquake').length,
      info: document.getElementById('regionInfo').textContent })); });
  dogrula('K4a_parse_alanlari', k4.net === 'ak' && k4.sources === ',ak,us,' && k4.evtype === 'quarry blast', k4);
  dogrula('K4b_bilgi_kutusu_ve_suzme_yok', /USGS kaynak ağ: us %\d+ · ak %\d+/.test(k4b.info) && new RegExp(`${k4b.nDisi} deprem dışı`).test(k4b.info) && k4b.nDisi > 0, { N: k4b.N, nDisi: k4b.nDisi, info: k4b.info.slice(-400) });

  // K5 — son sayım ve eksik indirme (uçtan uca)
  sayimOran = 1; sifirAralik = [Date.parse('2020-06-30T00:00:00Z'), Date.parse('2021-01-01T00:00:00Z')];   // ikinci yarının parçası (plan ~2 Temmuz'da böler)
  await hazirla('usgs', { limit: 20000, parcali: true });
  const k5 = await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'usgs').then(() => ({ capped: regionCapped,
    info: document.getElementById('regionInfo').textContent, log: (document.getElementById('regionChunkLog') || {}).textContent || '',
    durum: document.getElementById('statusTxt').textContent, durumHata: !!document.querySelector('#statusTxt .err'),
    eksik: regionChunkInfo && regionChunkInfo.eksik })).catch(e => ({ hata: String(e) })));
  sayimOran = 0.6; sifirAralik = null;
  const k5Eski = k5.capped === true && !!k5.eksik && /EKSİK İNDİRME/.test(k5.log) && /Mc\/b: hesaplanmadı/.test(k5.info) && !/Auto-Mc/.test(k5.info);
  const k5Yeni = k5.durumHata && /hâlâ [\d.]+ olay eksik/.test(k5.durum || '') && /eksik katalogla analiz yapılmadı/.test(k5.durum || '');
  dogrula('K5_eksik_indirme_sessiz_kabul_yok', ESKI ? k5Eski : k5Yeni, { eksik: k5.eksik, hata: k5.hata, durum: (k5.durum || '').slice(0, 260), info: (k5.info || '').slice(-200), log: (k5.log || '').slice(0, 300) });

  // K6–K9 — C3: hata / iptal sonrası eski sonuç işareti
  // C14 (v4 incelemesi #5): durum satırını arka plandaki katalog yükleyicisi sonradan ezebiliyor (K6 ara sıra kalıyordu).
  // Bu yüzden durum metni ve kırmızı bayrak, sorgudan hemen önce sıfırlanan durum günlüğünden (window.__durumlar) okunur:
  // sorgunun kendi yazdığı SON bölge mesajı. Denetimin gücü aynı (aynı metin ve aynı kırmızı bayrak), yalnız zamanlamadan
  // bağımsız. Bölge mesajı yoksa (başarılı sorgu) ekrandaki durum satırı okunur.
  const durumOku = () => p.evaluate(() => { const bm = (window.__durumlar || []).filter(d => /^(Bölge sorgusu|Daha önce başlatılan)/.test(d.m)); const son = bm[bm.length - 1];
    return { N: regionEvents.length, durum: son ? son.m.replace(/<[^>]+>/g, '') : document.getElementById('statusTxt').textContent,
    durumHata: son ? son.hata : !!document.querySelector('#statusTxt .err'), bolgeMesajSayisi: bm.length, info: document.getElementById('regionInfo').textContent,
    uyari: !!document.querySelector('#regionInfo .region-eski-uyari'), griMcb: !!document.querySelector('#regionInfo .region-eski-mcb'),
    griMcbMetin: (document.querySelector('#regionInfo .region-eski-mcb') || {}).textContent || '' }; });
  const canli = () => p.evaluate(() => { window.__durumlar = []; return fetchRegionEventsLive(regionRect.getBounds(), 'usgs').then(() => 1, e => String(e)); });
  if (!ESKI) {
    sayimOran = 1;   // toplam 25.000 > 20.000 → parçalı sorgu onay penceresi açılır (iptal yolu için)
    await hazirla('usgs', { limit: 20000, parcali: true }); await canli();          // önceki başarılı sonuç (25.000 olay)
    const k6once = await durumOku();
    usgsBozuk = true; await canli(); usgsBozuk = false; const k6 = await durumOku();
    const SP = process.env.SP;   // isteğe bağlı: görsel kanıt (bilgi kutusu + durum satırı) ve metinler
    const kanit = async (ad, o) => { if (!SP) return; require('fs').mkdirSync(SP, { recursive: true });
      await p.locator('#regionInfo').screenshot({ path: `${SP}/${ad}_bilgi.png` }).catch(() => {});
      require('fs').writeFileSync(`${SP}/${ad}.json`, JSON.stringify({ durum: o.durum, info: o.info }, null, 1)); };
    await kanit('K6_hata', k6);
    const eskiIsaret = (o, neden) => o.durumHata && /önceki sorguya ait/.test(o.durum) && neden.test(o.durum) && o.uyari && /Son sorgu tamamlanamadı/.test(o.info)
      && /pencere 2020-01-01 → 2020-12-31/.test(o.info) && o.griMcb && /\[önceki sorgu — güncel değil\]/.test(o.griMcbMetin) && /Mc|b/.test(o.griMcbMetin) && o.N === k6once.N && o.N > 0;
    dogrula('K6_hata_sonrasi_eski_sonuc_isaretli', !k6once.uyari && eskiIsaret(k6, /hatası \(USGS\): /), { Nonce: k6once.N, N: k6.N, durum: k6.durum.slice(0, 240), info: k6.info.slice(0, 300) });
    usgsBozuk = true; await canli(); usgsBozuk = false; const k6b3 = await durumOku();      // 3. sorgu: yine hata
    dialogRed = true; await canli(); dialogRed = false; const k6b4 = await durumOku();      // 4. sorgu: iptal
    dogrula('K6b_art_arda_hata_iptal_ilk_sonuc_korunur', eskiIsaret(k6b3, /hatası \(USGS\): /) && eskiIsaret(k6b4, /iptal edildi \(USGS\)/)
      && /önceki sorguya ait \(USGS, 2020-01-01 → 2020-12-31\)/.test(k6b3.durum) && /önceki sorguya ait \(USGS, 2020-01-01 → 2020-12-31\)/.test(k6b4.durum),
      { durum3: k6b3.durum.slice(0, 200), durum4: k6b4.durum.slice(0, 200), N3: k6b3.N, N4: k6b4.N });
    await canli(); const k7ara = await durumOku();                                    // arada yeniden başarılı
    dialogRed = true; await canli(); dialogRed = false; const k7 = await durumOku();
    dogrula('K7_iptal_sonrasi_eski_sonuc_isaretli', !k7ara.uyari && eskiIsaret(k7, /iptal edildi \(USGS\)/), { N: k7.N, durum: k7.durum.slice(0, 240), info: k7.info.slice(0, 300) });
    await canli(); const k8 = await durumOku();
    // durum satırını arka plandaki katalog yükleyicisi de yazabilir ("kaynaklar yanıt vermedi … tekrar denenecek");
    // bu yüzden genel hata sınıfı değil, bölge sorgusunun kendi hata/iptal metni denetlenir (C5 test sağlamlaştırması).
    dogrula('K8_basarili_sorgu_isareti_temizler', !k8.uyari && !k8.griMcb && !/Bölge sorgusu (hatası|iptal edildi)/.test(k8.durum) && !/önceki sorguya ait/.test(k8.durum) && k8.N > 0, { durum: k8.durum.slice(0, 200), uyari: k8.uyari, griMcb: k8.griMcb });
    await p.evaluate(() => regionDeselect()); await hazirla('usgs', { limit: 20000, parcali: true });
    usgsBozuk = true; await canli(); usgsBozuk = false; const k9h = await durumOku();
    await kanit('K9_ilk_hata', k9h);
    dialogRed = true; await canli(); dialogRed = false; const k9i = await durumOku();
    const temizIlk = o => o.durumHata && !/önceki sorguya ait/.test(o.durum) && !o.uyari && !o.griMcb && !/undefined|pencere\s*—|→ —/.test(o.durum + o.info) && o.N === 0;
    dogrula('K9_ilk_sorguda_yalniz_kirmizi_durum', temizIlk(k9h) && /hatası \(USGS\)/.test(k9h.durum) && temizIlk(k9i) && /iptal edildi \(USGS\)/.test(k9i.durum),
      { hata: { durum: k9h.durum.slice(0, 200), info: k9h.info.slice(0, 200) }, iptal: { durum: k9i.durum.slice(0, 200), info: k9i.info.slice(0, 200) } });
    sayimOran = 0.6;
  }

  // K10 — 0,2 adımlı doğal katalog (yalnız çift onda birler), uçtan uca
  const adim02 = grMags(600, 1.4, 1.0, 41, { mu: 2.2, sd: 0.3 }).map(m => Math.round(m * 5) / 5);
  emscGovde = emscText(adim02); await hazirla('emsc', { limit: 2000 });
  const k10 = await calistir('emsc');
  dogrula('K10_02_adim_yanlis_kesme_yok', !k10.capped && /Auto-Mc/.test(k10.info) && !/kesilmiş görünüyor|belirlenemez/.test(k10.info),
    { N: k10.N, info: k10.info.slice(-300), sinif: [...new Set(adim02.map(m => m.toFixed(1)))].sort().slice(0, 12) });
  // K11 — kullanıcının "Min M" süzgeci (2,0) kesme yaratır
  emscGovde = emscText(kesik); await hazirla('emsc', { limit: 2000, magMin: '2.0' });
  const k11 = await calistir('emsc');
  dogrula('K11_min_M_suzgeci_metni', /belirlenemez/.test(k11.info) && /"Min M" süzgeci/.test(k11.info) && (ESKI || /M 2,0 değerinde/.test(k11.info)), { info: k11.info.slice(-300) });
  // K13 — kapsam notu ve bilgi/uyarı düzeyi
  const kapsam = /Bu kontrol yalnızca Bölge Analizi satırında uygulanır/;
  emscGovde = emscText(dogal); await hazirla('emsc', { limit: 500 }); const k13a = await calistir('emsc');            // QC-1
  emscGovde = emscText(kesik); await hazirla('emsc', { limit: 2000 }); const k13b = await calistir('emsc');           // QC-2 belirlenemez
  await hazirla('emsc', { limit: 2000, mcOverride: '2.5' }); const k13c = await calistir('emsc');                      // elle Mc > kesme → ℹ
  emscGovde = emscText(grMags(400, 2.5, 1.0, 22)); await hazirla('emsc', { limit: 2000, mcOverride: '2.5' }); const k13d = await calistir('emsc');   // M 2,5'te kesik, elle Mc = 2,5 → ⚠ (Mc seçimi açılır listedir: 2,5…5,0)
  const k13log = await p.evaluate(() => { regionChunkInfo = { t0: 0, t1: 1, total: 1, totalEnd: 1, nHam: 1, eksik: null, kurtarma: null, plan: [], nChunks: 1, nResplit: 0, nCountCalls: 1,
    nMerged: 1, nUnique: 1, tFirst: 0, tLast: 1, anyCapped: true }; renderChunkLog(); const t = (document.getElementById('regionChunkLog') || {}).textContent || ''; regionChunkInfo = null; renderChunkLog(); return t; });
  dogrula('K13_kapsam_notu_ve_duzey', kapsam.test(k13a.info) && kapsam.test(k13b.info) && kapsam.test(k13c.info)
    && /ℹ Katalog M 2,0 değerinde kesilmiş/.test(k13c.info) && /kesmenin üstünde\./.test(k13c.info) && !/⚠ Katalog M/.test(k13c.info)
    && /⚠ Katalog M 2,5 değerinde kesilmiş/.test(k13d.info) && /kesmenin üstünde olmalı/.test(k13d.info)
    && /Bölge Analizi Mc\/b satırı hesaplanmaz/.test(k13log) && !/query-limit QC/.test(k13log),
    { kosul: [kapsam.test(k13a.info), kapsam.test(k13b.info), kapsam.test(k13c.info), /ℹ Katalog M 2,0 değerinde kesilmiş/.test(k13c.info), /⚠ Katalog M 2,5 değerinde kesilmiş/.test(k13d.info),
      /Bölge Analizi Mc\/b satırı hesaplanmaz/.test(k13log)], c: k13c.info.slice(-330), d: k13d.info.slice(-330), log: k13log.slice(0, 300) });

  // K14 — C7 (D1): başarısız sorgudan sonra önceki EMSC eksik-parça nedeni korunur
  if (!ESKI) {
    emscMod = 'eksik'; await hazirla('emsc', { limit: 2000, parcali: true });
    await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'emsc').then(() => 1, () => 0));
    const k14a = await p.evaluate(() => ({ neden: bolgeKatalogNedeni(), capped: regionCapped, info: document.getElementById('regionInfo').textContent, durum: document.getElementById('statusTxt').textContent, ci: regionChunkInfo && { provider: regionChunkInfo.provider, complete: regionChunkInfo.complete, failed: regionChunkInfo.failed }, chk: document.getElementById('regionChunked')?.checked }));
    emscMod = 'bozuk';
    await p.evaluate(() => fetchRegionEvents(regionRect.getBounds()).then(() => 1, () => 0));
    const k14b = await p.evaluate(() => ({ neden: bolgeKatalogNedeni(), eski: !!regionSonucEski, info: document.getElementById('regionInfo').textContent,
      log: (document.getElementById('regionChunkLog') || {}).textContent || '', logGorunur: (document.getElementById('regionChunkLog') || {}).style?.display !== 'none',
      cs: (document.getElementById('csDiag') || {}).textContent || '' }));
    emscMod = null;
    dogrula('K14_hata_sonrasi_emsc_eksik_nedeni_korunur', k14a.capped && k14a.neden === 'emsc-eksik' && /Parçalı EMSC sorgusunda bazı parçalar indirilemedi/.test(k14a.info)
      && k14b.eski && k14b.neden === 'emsc-eksik' && /Parçalı EMSC sorgusunda bazı parçalar indirilemedi/.test(k14b.info) && !/USGS sorgusunda bir parça 20\.000/.test(k14b.info)
      && k14b.logGorunur && k14b.log.length > 0,
      { a: { neden: k14a.neden, durum: k14a.durum.slice(0, 250), ci: k14a.ci, chk: k14a.chk }, b: { neden: k14b.neden, eski: k14b.eski, info: k14b.info.slice(0, 300), log: k14b.log.slice(0, 200), logGorunur: k14b.logGorunur } });
  }

  // K14b — C13: üst üste sorgularda dolu günlük korunur, statik yüklemede temizlenir
  if (!ESKI) {
    const logOku = () => p.evaluate(() => { const el = document.getElementById('regionChunkLog') || {};
      return { log: el.textContent || '', gorunur: !!el.style && el.style.display !== 'none', ci: !!regionChunkInfo, onceki: regionChunkInfoOnceki !== null, eski: !!regionSonucEski }; });
    emscMod = 'eksik'; await hazirla('emsc', { limit: 2000, parcali: true });
    await p.evaluate(() => fetchRegionEvents(regionRect.getBounds()).then(() => 1, () => 0));
    const g0 = await logOku();
    usgsBozuk = true; usgsGecikmeMs = 2500; emscMod = 'bozuk';
    await p.evaluate(() => { regionSource = 'usgs'; window.__A = fetchRegionEvents(regionRect.getBounds()); });   // A: yavaş, 503
    await p.waitForTimeout(200); usgsGecikmeMs = 0;
    await p.evaluate(() => { regionSource = 'emsc'; return fetchRegionEvents(regionRect.getBounds()).then(() => 1, () => 0); });   // B: en son, 503
    await p.evaluate(() => window.__A.then(() => 1, () => 0));
    usgsBozuk = false; emscMod = null;
    const g1 = await logOku();
    afadVeri = Array.from({ length: 30 }, (_, i) => ({ lat: 40.5 + (i % 10) * 0.04, lon: 28.9 + (i % 6) * 0.1, dep: 8, mag: 2 + (i % 20) / 10, mtype: 'ML', place: 'Marmara', time: Date.now() - (i + 1) * 3600e3 }));
    await p.evaluate(() => { regionSource = 'afad'; return fetchRegionEvents(regionRect.getBounds()); });
    const g2 = await logOku(); afadVeri = null;
    usgsBozuk = true;
    await p.evaluate(() => { regionSource = 'usgs'; return fetchRegionEvents(regionRect.getBounds()).then(() => 1, () => 0); });
    usgsBozuk = false; const g3 = await logOku();
    await p.evaluate(() => { regionSource = 'emsc'; });
    dogrula('K14b_ust_uste_sorguda_gunluk_korunur_statikte_temizlenir', g0.ci && g0.gorunur && g0.log.length > 0
      && g1.eski && g1.ci && g1.gorunur && g1.log === g0.log
      && !g2.ci && !g2.onceki && !(g2.gorunur && g2.log.length) && g3.eski && !g3.ci && !(g3.gorunur && g3.log.length),
      { g0: { ci: g0.ci, n: g0.log.length }, g1: { eski: g1.eski, ci: g1.ci, gorunur: g1.gorunur, ayni: g1.log === g0.log }, g2: { ci: g2.ci, onceki: g2.onceki, gorunur: g2.gorunur, n: g2.log.length }, g3: { eski: g3.eski, ci: g3.ci, gorunur: g3.gorunur, n: g3.log.length } });
  }
  // K15 — C8 (D2): QC satırları ekrandaki verinin kaynağını izler
  if (!ESKI) {
    emscGovde = emscText(dogal); await hazirla('emsc', { limit: 2000 });
    await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'emsc').then(() => 1, () => 0));
    const k15a = await p.evaluate(() => ({ N: regionEvents.length, info: document.getElementById('regionInfo').textContent }));
    usgsBozuk = true;
    await p.evaluate(() => { regionSource = 'usgs'; return fetchRegionEvents(regionRect.getBounds()).then(() => 1, () => 0); });
    usgsBozuk = false;
    const k15b = await p.evaluate(() => ({ N: regionEvents.length, eski: !!regionSonucEski, info: document.getElementById('regionInfo').textContent }));
    await p.evaluate(() => { regionSource = 'emsc'; });
    dogrula('K15_eski_sonuc_qc_satiri_verinin_kaynagina_gore', k15a.N > 0 && !/USGS kaynak ağ/.test(k15a.info) && k15b.eski && k15b.N === k15a.N
      && !/USGS kaynak ağ|deprem dışı/.test(k15b.info) && /Kaynak: EMSC \(canlı sorgu\)/.test(k15b.info) && /Auto-Mc/.test(k15b.info),
      { N: [k15a.N, k15b.N], eski: k15b.eski, info: k15b.info.slice(0, 600) });
  }

  // K16 — C10 (Ö1): yalnız en son başlatılan sorgu eski-sonuç işareti koyabilir
  if (!ESKI) {
    await hazirla('usgs', { limit: 2000 });
    usgsBozuk = true; usgsGecikmeMs = 2500;
    await p.evaluate(() => { window.__A = fetchRegionEventsLive(regionRect.getBounds(), 'usgs'); });   // A: yavaş, sonra 503
    await p.waitForTimeout(200);
    usgsGecikmeMs = 0;   // A'nın isteği zaten bekliyor
    emscGovde = emscText(dogal);
    await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'emsc'));   // B: hızlı, başarılı
    const k16b = await p.evaluate(() => regionEvents.length);
    await p.evaluate(() => window.__A.then(() => 1, () => 0));
    usgsBozuk = false;
    const k16 = await p.evaluate(() => ({ N: regionEvents.length, eski: !!regionSonucEski, uyari: !!document.querySelector('#regionInfo .region-eski-uyari'),
      durum: document.getElementById('statusTxt').textContent }));
    dogrula('K16_geride_kalan_sorgu_hatasi_yeni_sonucu_isaretlemez', k16b > 0 && k16.N === k16b && !k16.eski && !k16.uyari && /Daha önce başlatılan bir bölge sorgusu \(USGS\) başarısız oldu/.test(k16.durum),
      { Nb: k16b, N: k16.N, eski: k16.eski, uyari: k16.uyari, durum: k16.durum.slice(0, 220) });
  }
  // K16b — C14: K16'nın üretim yolu (fetchRegionEvents)
  if (!ESKI) {
    await hazirla('usgs', { limit: 2000 });
    usgsBozuk = true; usgsGecikmeMs = 2500;
    await p.evaluate(() => { window.__durumlar = []; regionSource = 'usgs'; window.__A = fetchRegionEvents(regionRect.getBounds()); });
    await p.waitForTimeout(200);
    usgsGecikmeMs = 0; emscGovde = emscText(dogal);
    await p.evaluate(() => { regionSource = 'emsc'; return fetchRegionEvents(regionRect.getBounds()); });
    const n16b = await p.evaluate(() => regionEvents.length);
    await p.evaluate(() => window.__A.then(() => 1, () => 0));
    usgsBozuk = false;
    const k16b = await p.evaluate(() => ({ N: regionEvents.length, eski: !!regionSonucEski, uyari: !!document.querySelector('#regionInfo .region-eski-uyari'),
      mesajlar: window.__durumlar.map(d => d.m) }));
    dogrula('K16b_uretim_yolu_geride_kalan_sorgu_hatasi', n16b > 0 && k16b.N === n16b && !k16b.eski && !k16b.uyari
      && k16b.mesajlar.some(m => /^Daha önce başlatılan bir bölge sorgusu \(USGS\) başarısız oldu/.test(m)) && !k16b.mesajlar.some(m => /^Bölge sorgusu hatası/.test(m)),
      { N: [n16b, k16b.N], eski: k16b.eski, uyari: k16b.uyari, mesajlar: k16b.mesajlar.slice(-3).map(m => m.slice(0, 120)) });
  }
  // K17 — C10 (Ö2): hata metni kaçışlanır
  if (!ESKI) {
    emscGovde = emscText(dogal); await hazirla('emsc', { limit: 2000 });
    await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'emsc'));
    usgsOzelGovde = '<i id="enj">x</i>';
    await p.evaluate(() => { regionSource = 'usgs'; return fetchRegionEventsLive(regionRect.getBounds(), 'usgs').then(() => 1, () => 0); });
    usgsOzelGovde = null;
    const k17 = await p.evaluate(() => ({ enj: !!document.getElementById('enj'), eski: !!regionSonucEski, info: document.getElementById('regionInfo').textContent,
      durum: document.getElementById('statusTxt').textContent }));
    await p.evaluate(() => { regionSource = 'emsc'; });
    dogrula('K17_hata_metni_kacisli', k17.eski && !k17.enj && /Son sorgu tamamlanamadı/.test(k17.info), { enj: k17.enj, info: k17.info.slice(0, 260), durum: k17.durum.slice(0, 200) });
  }

  // K18 — C11 (Ö3): EMSC tek sorguda HTTP hatası sessiz boş katalog değildir
  {
    emscMod = null; emscGovde = emscText(dogal); await hazirla('emsc', { limit: 2000 });
    await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'emsc'));
    const k18a = await p.evaluate(() => regionEvents.length);
    emscMod = 'bozuk';
    await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'emsc').then(() => 1, () => 0));
    const k18b = await p.evaluate(() => ({ N: regionEvents.length, eski: typeof regionSonucEski !== 'undefined' && !!regionSonucEski, durum: document.getElementById('statusTxt').textContent,
      durumHata: !!document.querySelector('#statusTxt .err') }));
    emscMod = '204';
    await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'emsc').then(() => 1, () => 0));
    const k18c = await p.evaluate(() => ({ N: regionEvents.length, eski: typeof regionSonucEski !== 'undefined' && !!regionSonucEski, durumHata: !!document.querySelector('#statusTxt .err'),
      durum: document.getElementById('statusTxt').textContent }));
    emscMod = null;
    dogrula('K18_emsc_tek_sorgu_http_hatasi_acik', k18a > 0 && k18b.N === k18a && k18b.eski && k18b.durumHata && /EMSC HTTP 503/.test(k18b.durum)
      && k18c.N === 0 && !k18c.eski && !/HTTP 204|hatası/.test(k18c.durum),
      { Na: k18a, b: { N: k18b.N, eski: k18b.eski, durum: k18b.durum.slice(0, 200) }, c: { N: k18c.N, eski: k18c.eski, durum: k18c.durum.slice(0, 160) } });
  }

  // K15b — C12: kaynak etiketi ve eski-sonuç uyarısı aynı kayıttan
  if (!ESKI) {
    const durumBas = () => p.evaluate(() => { window.__durumlar = []; });
    const oku = () => p.evaluate(() => ({ N: regionEvents.length, eski: !!regionSonucEski, uyari: !!document.querySelector('#regionInfo .region-eski-uyari'),
      info: document.getElementById('regionInfo').textContent, kaynak: (document.getElementById('regionInfo').innerHTML.match(/Kaynak: <b>([^<]*)<\/b>/) || [])[1] || null,
      hataMesajlari: window.__durumlar.filter(d => d.hata).map(d => d.m) }));
    // (a) AFAD (60 olay) → canlı USGS hatası
    afadVeri = Array.from({ length: 60 }, (_, i) => ({ lat: 40.5 + (i % 10) * 0.04, lon: 28.9 + (i % 6) * 0.1, dep: 8, mag: 2 + (i % 20) / 10, mtype: 'ML', place: 'Marmara', time: Date.now() - (i + 1) * 3600e3 }));
    await hazirla('afad'); await p.evaluate(() => fetchRegionEvents(regionRect.getBounds()));
    const a0 = await oku();
    usgsBozuk = true; await durumBas();
    await p.evaluate(() => { regionSource = 'usgs'; return fetchRegionEvents(regionRect.getBounds()); });
    usgsBozuk = false; const a1 = await oku();
    // (e) AFAD boş sonuç → canlı USGS hatası: liste boş, uyarı yok
    afadVeri = []; await hazirla('afad'); await p.evaluate(() => fetchRegionEvents(regionRect.getBounds()));
    const e0 = await oku();
    usgsBozuk = true; await durumBas();
    await p.evaluate(() => { regionSource = 'usgs'; return fetchRegionEvents(regionRect.getBounds()); });
    usgsBozuk = false; const e1 = await oku(); afadVeri = null;
    // (b) USGS yüklü → AFAD hatası, veri ekranda kalır
    await hazirla('usgs', { limit: 2000 }); await p.evaluate(() => fetchRegionEvents(regionRect.getBounds()));
    const b0 = await oku();
    afadBozuk = true; await durumBas();
    await p.evaluate(() => { regionSource = 'afad'; return fetchRegionEvents(regionRect.getBounds()); });
    afadBozuk = false; const b1 = await oku();
    // (c) USGS yüklü → SCEDC hatası, liste boşalır
    await hazirla('usgs', { limit: 2000 }); await p.evaluate(() => fetchRegionEvents(regionRect.getBounds()));
    scedcBozuk = true; await durumBas();
    await p.evaluate(() => { regionSource = 'scedc'; return fetchRegionEvents(regionRect.getBounds()); });
    scedcBozuk = false; const c1 = await oku();
    const d = await p.evaluate(() => { const v = regionSourceLabel(); return [undefined, null, '', 'bilinmeyen'].every(x => regionSourceLabel(x) === v); });
    await p.evaluate(() => { regionSource = 'emsc'; historicalMode = false; });
    const aOk = a0.N === 60 && a1.eski && a1.N === a0.N && a1.kaynak === 'AFAD (önceden çekilmiş katalog, statik)' && a1.hataMesajlari.some(m => /önceki sorguya ait \(AFAD, /.test(m));
    const eOk = e0.N === 0 && e1.N === 0 && !e1.uyari && !e1.hataMesajlari.some(m => /önceki sorguya ait/.test(m)) && e1.hataMesajlari.some(m => /^Bölge sorgusu hatası \(USGS\)/.test(m));
    const bOk = b0.N > 0 && b1.eski && b1.N === b0.N && b1.kaynak === 'USGS (canlı sorgu)' && b1.hataMesajlari.some(m => /^Bölge sorgusu hatası \(AFAD statik veri\)/.test(m) && /önceki sorguya ait \(USGS, /.test(m));
    const cOk = c1.N === 0 && !c1.eski && !c1.uyari && /^SCEDC SCSN/.test(c1.kaynak || '') && !/USGS/.test(c1.info) && c1.hataMesajlari.some(m => /^SCEDC SCSN hatası/.test(m)) && !c1.hataMesajlari.some(m => /önceki sorguya ait/.test(m));
    dogrula('K15b_kaynak_etiketi_ve_uyari_ayni_kayittan', aOk && bOk && cOk && d && eOk,
      { aOk, bOk, cOk, d, eOk, e: { N: [e0.N, e1.N], uyari: e1.uyari, m: e1.hataMesajlari.slice(-1) }, a: { N: [a0.N, a1.N], kaynak: a1.kaynak, m: a1.hataMesajlari.slice(-1) }, b: { N: [b0.N, b1.N], kaynak: b1.kaynak, m: b1.hataMesajlari.slice(-1) }, c: { N: c1.N, eski: c1.eski, kaynak: c1.kaynak, m: c1.hataMesajlari.slice(-1) } });
  }

  // ── #163 testleri ──
  if (!ESKI) {
    const durum = () => p.evaluate(() => typeof bolgeKatalogDurumu === 'function' ? (({ dogrulanmis, durum, neden, bilgiDuzeyi, eski, kaynakAnahtari, kaynakEtiketi, uyariGerekir }) =>
      ({ dogrulanmis, durum, neden, bilgiDuzeyi, eski, kaynakAnahtari, kaynakEtiketi, uyariGerekir }))(bolgeKatalogDurumu()) : null);
    const panel = () => p.evaluate(() => { const pn = document.getElementById('tmPanel'), b = document.getElementById('tmB1Bant');
      const k = [...pn.querySelectorAll('.tmStats')]; return { bant: b && b.style.display !== 'none' ? b.textContent : '', durum: pn.dataset.b1Durum || null,
        kutu: k.length, gri: k.filter(x => x.classList.contains('b1-gri')).length, griId: k.filter(x => x.classList.contains('b1-gri')).map(x => x.id) }; });
    const emscCalistir = async (mags, o = {}) => { emscMod = null; emscGovde = emscText(mags); await hazirla('emsc', { limit: 2000, ...o }); await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'emsc')); };
    // B1 — E1
    await emscCalistir(dogal); const b1dogal = await durum();
    await emscCalistir(kesik); const b1kesik = await durum();
    await emscCalistir(kesik, { mcOverride: '2.5' }); const b1elle = await durum();
    yogunVeri(); sayimOran = 0.6; await hazirla('usgs', { limit: 20000, parcali: true });
    await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'usgs')); const b1eksik = await durum(); normalVeri();
    await emscCalistir(dogal); usgsBozuk = true; await p.evaluate(() => { regionSource = 'usgs'; return fetchRegionEventsLive(regionRect.getBounds(), 'usgs').then(() => 1, () => 0); });
    usgsBozuk = false; const b1eski = await durum(); await p.evaluate(() => { regionSource = 'emsc'; });
    dogrula('B1_bolgeKatalogDurumu', !!b1dogal && b1dogal.dogrulanmis && b1dogal.durum === 'tam' && !b1dogal.uyariGerekir && b1dogal.kaynakAnahtari === 'emsc'
      && !b1kesik.dogrulanmis && b1kesik.durum === 'kesik' && b1kesik.neden === 'kaynak-kesmesi' && b1kesik.uyariGerekir && b1kesik.kaynakEtiketi === 'EMSC (canlı sorgu)'
      && b1elle.durum === 'kesik' && b1elle.bilgiDuzeyi && !b1elle.uyariGerekir
      && b1eksik.durum === 'eksik' && b1eksik.neden === 'parca-siniri' && b1eksik.uyariGerekir && b1eksik.kaynakAnahtari === 'usgs'
      && b1eski.eski && !b1eski.dogrulanmis && b1eski.uyariGerekir && b1eski.kaynakAnahtari === 'emsc',
      { b1dogal, b1kesik, b1elle, b1eksik, b1eski });
    // B2 — E2: Zaman–Büyüklük paneli
    await p.evaluate(() => { if (!showTimeMag) toggleTimeMag(); });
    const tmCiz = () => p.evaluate(() => renderTimeMag([...events, ...liveEv()]));
    await emscCalistir(kesik); await tmCiz(); const b2kesik = await panel();
    await p.evaluate(async () => { if (!regionDeclusterOn) await toggleRegionDecluster(); renderTimeMag([...events, ...liveEv()]); });
    const b2dek = await panel(); await p.evaluate(async () => { if (regionDeclusterOn) await toggleRegionDecluster(); });
    await emscCalistir(dogal); await tmCiz(); const b2dogal = await panel();
    await emscCalistir(kesik, { mcOverride: '2.5' }); await tmCiz(); const b2elle = await panel();
    await emscCalistir(dogal); await tmCiz(); usgsBozuk = true;
    await p.evaluate(() => { regionSource = 'usgs'; return fetchRegionEventsLive(regionRect.getBounds(), 'usgs').then(() => 1, () => 0); });
    usgsBozuk = false; const b2eski = await panel(); await p.evaluate(() => { regionSource = 'emsc'; if (showTimeMag) toggleTimeMag(); });
    const tumGri = o => o.kutu >= 4 && o.gri === o.kutu && ['tmStats', 'tmStatsB', 'tmStatsGR'].every(id => o.griId.includes(id));
    dogrula('B2_GR_paneli_dogrulama_bandi', tumGri(b2kesik) && /Katalog doğrulanmamış/.test(b2kesik.bant) && /M 2,0 değerinde kesilmiş/.test(b2kesik.bant) && /Kaynak: EMSC \(canlı sorgu\)/.test(b2kesik.bant)
      && /b\(t\), declustering ve Gutenberg–Richter/.test(b2kesik.bant) && tumGri(b2dek) && /Katalog doğrulanmamış/.test(b2dek.bant)
      && !b2dogal.bant && b2dogal.gri === 0 && b2dogal.durum === 'dogrulanmis'
      && /^ℹ/.test(b2elle.bant) && b2elle.gri === 0 && b2elle.durum === 'bilgi'
      && tumGri(b2eski) && /önceki sorguya ait/.test(b2eski.bant),
      { b2kesik, b2dek: { bant: b2dek.bant.slice(0, 60), gri: b2dek.gri, kutu: b2dek.kutu }, b2dogal, b2elle: { bant: b2elle.bant.slice(0, 80), gri: b2elle.gri }, b2eski: { bant: b2eski.bant.slice(0, 120), gri: b2eski.gri, kutu: b2eski.kutu } });
  }

  // B3 — E3: katalog karşılaştırması
  if (!ESKI) {
    const kk = () => p.evaluate(async () => { if (!regionDeclusterOn) await toggleRegionDecluster(); renderCatCompare(); const b = document.getElementById('catCompare');
      const r = { metin: b ? b.textContent : '', uyari: !!(b && b.querySelector('.b1-uyari')), griTablo: !!(b && b.querySelector('table.b1-gri')), tablo: !!(b && b.querySelector('table')) };
      await toggleRegionDecluster(); return r; });
    emscMod = null; emscGovde = emscText(kesik); await hazirla('emsc', { limit: 2000 }); await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'emsc'));
    const b3k = await kk();
    emscGovde = emscText(dogal); await hazirla('emsc', { limit: 2000 }); await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'emsc'));
    const b3d = await kk();
    dogrula('B3_katalog_karsilastirmasi_dogrulama', b3k.tablo && b3k.uyari && b3k.griTablo && /Katalog doğrulanmamış/.test(b3k.metin) && /M 2,0 değerinde kesilmiş/.test(b3k.metin) && /Kaynak: EMSC \(canlı sorgu\)/.test(b3k.metin)
      && b3d.tablo && !b3d.uyari && !b3d.griTablo && /Kaynak: EMSC \(canlı sorgu\)/.test(b3d.metin),
      { b3k: { ...b3k, metin: b3k.metin.slice(0, 260) }, b3d: { ...b3d, metin: b3d.metin.slice(0, 160) } });
  }

  // B4 — E4: bölge karşılaştırması
  if (!ESKI) {
    await p.evaluate(() => { CMP.length = 0; if (!showTimeMag) toggleTimeMag(); });
    const ekle = (ad, secimUsgs) => p.evaluate(([ad, su]) => { renderTimeMag([...events, ...liveEv()]); document.getElementById('cmpName').value = ad;
      if (su) regionSource = 'usgs'; cmpAdd(); regionSource = 'emsc'; }, [ad, secimUsgs]);
    emscMod = null; emscGovde = emscText(kesik); await hazirla('emsc', { limit: 2000 }); await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'emsc'));
    await ekle('KesikBolge', true);
    emscGovde = emscText(dogal); await hazirla('emsc', { limit: 2000 }); await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'emsc'));
    await ekle('DogalBolge', false);
    const b4 = await p.evaluate(() => { cmpRender(); const t = document.getElementById('cmpTable'); const rows = [...t.querySelectorAll('tr')];
      const satir = ad => (rows.find(r => (r.cells[0] || {}).textContent === ad) || { cells: [] });
      const durumHucre = satir('Katalog durumu').cells, katHucre = satir('Katalog').cells;
      const sutunGri = i => rows.slice(1).filter(r => r.cells[i] && r.cells[i].classList.contains('b1-gri')).length;
      return { n: CMP.length, kat: [...katHucre].slice(1).map(c => c.textContent), durum: [...durumHucre].slice(1).map(c => c.textContent),
        gri1: sutunGri(1), gri2: sutunGri(2), msg: document.getElementById('cmpMsg').textContent, b1: CMP.map(r => r.b1 && r.b1.dogrulanmis) }; });
    await p.evaluate(() => { CMP.length = 0; cmpRender(); if (showTimeMag) toggleTimeMag(); });
    dogrula('B4_bolge_karsilastirmasi_dogrulama', b4.n === 2 && b4.kat[0] === 'EMSC (canlı sorgu)' && b4.kat[1] === 'EMSC (canlı sorgu)'
      && /⚠ doğrulanmamış \(kesik\)/.test(b4.durum[0]) && /doğrulandı/.test(b4.durum[1]) && b4.gri1 > 3 && b4.gri2 === 0
      && /1 bölge doğrulanmamış katalogla eklendi \(KesikBolge\)/.test(b4.msg), b4);
  }

  // B5 — E5: CSV
  if (!ESKI) {
    await p.evaluate(() => { window.__csv = []; const o = URL.createObjectURL; window.__urlAsil = o;
      URL.createObjectURL = b => { if (b instanceof Blob) window.__csv.push(b.text()); return o.call(URL, b); };
      HTMLAnchorElement.prototype.__click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () {}; });
    const al = async fn => p.evaluate(async f => { window.__csv = []; window[f](); return Promise.all(window.__csv); }, fn);
    await p.evaluate(() => { CMP.length = 0; if (!showTimeMag) toggleTimeMag(); });
    emscMod = null; emscGovde = emscText(kesik); await hazirla('emsc', { limit: 2000 }); await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'emsc'));
    await p.evaluate(() => { renderTimeMag([...events, ...liveEv()]); document.getElementById('cmpName').value = 'K'; cmpAdd(); });
    const Nk = await p.evaluate(() => regionEvents.length);
    const [rk] = await al('exportRegionCSV'), [gk] = await al('exportGrCSV');
    emscGovde = emscText(dogal); await hazirla('emsc', { limit: 2000 }); await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'emsc'));
    await p.evaluate(() => { renderTimeMag([...events, ...liveEv()]); document.getElementById('cmpName').value = 'D'; cmpAdd(); });
    const Nd = await p.evaluate(() => regionEvents.length);
    const [rd] = await al('exportRegionCSV'), [ck] = await al('cmpExportCSV');
    await p.evaluate(() => { URL.createObjectURL = window.__urlAsil; HTMLAnchorElement.prototype.click = HTMLAnchorElement.prototype.__click; CMP.length = 0; cmpRender(); if (showTimeMag) toggleTimeMag(); });
    const veri = t => t.split('\n').filter(l => l && !l.startsWith('#'));
    const ckS = ck.replace(/^\ufeff/, '').split('\n'), ckH = ckS[0].split(',');
    const okR = /\n# Katalog kaynağı: EMSC \(canlı sorgu\)\n/.test(rk) && /# Katalog doğrulama durumu: DOĞRULANMAMIŞ — Katalog M 2,0 değerinde kesilmiş/.test(rk)
      && veri(rk).length === Nk + 1 && /^time_utc,lat,lon,depth_km,mag,mtype,mw,place/.test(veri(rk)[0])
      && /# Katalog doğrulama durumu: doğrulandı/.test(rd) && veri(rd).length === Nd + 1;
    const okG = /# Katalog kaynağı: EMSC \(canlı sorgu\)/.test(gk) && /# Katalog doğrulama durumu: DOĞRULANMAMIŞ/.test(gk) && /^magnitude,n_bin,n_cumulative/m.test(gk);
    const okC = ckH.slice(-2).join(',') === 'katalog_durumu,katalog_durumu_aciklama' && /"dogrulanmamis_kesik","Katalog M 2,0 değerinde kesilmiş/.test(ckS[1]) && /"dogrulandi",""$/.test(ckS[2]);
    dogrula('B5_csv_dogrulama_ve_kaynak', okR && okG && okC, { okR, okG, okC, rkBas: rk.split('\n').filter(l => /Katalog/.test(l)), gkBas: gk.split('\n').filter(l => /Katalog/.test(l)), ckH: ckH.slice(-3), ck1: (ckS[1] || '').slice(-140), ck2: (ckS[2] || '').slice(-60), Nk, Nd, vk: veri(rk).length, vd: veri(rd).length });
  }

  // B6 — E6: poster
  let posterMetin;   // B7 de kullanır
  if (!ESKI) {
    await p.evaluate(() => { if (!window.__fillAsil) { window.__fillAsil = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { try { (window.__metin = window.__metin || []).push(String(t)); } catch (_) {} return window.__fillAsil.call(this, t, ...a); }; } });
    posterMetin = async (dil, hizli) => { await p.evaluate(dil => { document.getElementById('posterLang').value = dil; document.getElementById('posterRegion').value = 'B6';
      const m = document.getElementById('posterMessage'); if (m) m.value = ''; window.__metin = []; }, dil);
      // kaynak SEÇİMİ çıktı boyunca USGS'ye çevrilir (ekrandaki veri EMSC); poster verinin kaynağını yazmalı
      await p.evaluate(() => { regionSource = 'usgs'; });
      await Promise.all([p.waitForEvent('download', { timeout: 240000 }), p.evaluate(h => h ? exportTimeMagPNG('dark', null, 'poster') : exportPosterAGU(1, null), hizli)]);
      await p.waitForTimeout(300);
      return p.evaluate(() => { regionSource = 'emsc'; return window.__metin.join(' ').replace(/\s+/g, ' '); }); };
    await p.evaluate(() => { if (!showTimeMag) toggleTimeMag(); });
    emscMod = null; emscGovde = emscText(kesik); await hazirla('emsc', { limit: 2000 }); await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'emsc'));
    await p.evaluate(() => renderTimeMag([...events, ...liveEv()])); await p.waitForTimeout(800);
    const ktr = await posterMetin('tr', false), ken = await posterMetin('en', false), kh = await posterMetin('tr', true);
    emscGovde = emscText(dogal); await hazirla('emsc', { limit: 2000 }); await p.evaluate(() => fetchRegionEventsLive(regionRect.getBounds(), 'emsc'));
    await p.evaluate(() => renderTimeMag([...events, ...liveEv()])); await p.waitForTimeout(800);
    const dtr = await posterMetin('tr', false), dh = await posterMetin('tr', true);
    await p.evaluate(() => { if (showTimeMag) toggleTimeMag(); });
    const A = { ktrUyari: /Katalog\s+doğrulanmamış/.test(ktr), ktrKaynak: /EMSC/.test(ktr) && /katalog\s+doğrulanmamış/.test(ktr), ktrUsgsYok: !/USGS \(canlı sorgu\)/.test(ktr),
      kenUyari: /Catalogue\s+not\s+verified/.test(ken), khBant: /⚠ Katalog doğrulanmamış/.test(kh) && /— doğrulanmamış/.test(kh),
      dtrTemiz: !/doğrulanmamış|not verified/i.test(dtr), dhTemiz: !/doğrulanmamış/.test(dh) };
    dogrula('B6_poster_dogrulama_ve_kaynak', Object.values(A).every(Boolean), { A, ktr: (ktr.match(/.{0,60}Katalog\s+doğrulanmamış.{0,140}/) || [''])[0], kh: (kh.match(/.{0,20}Katalog doğrulanmamış.{0,80}/) || [''])[0], dtr: (dtr.match(/.{0,60}(doğrulanmamış|not verified).{0,60}/i) || [''])[0] });
  }

  // B7 — #171 K5: dönem içi kesme (2018–2022 M 2,0'da kesik, 2023–2024 doğal)
  if (!ESKI) {
    const yilMetni = [], ekle = (y, mg) => mg.forEach((m, i) => yilMetni.push([Date.UTC(y, 0, 2) + Math.floor(i * 360 * 864e5 / mg.length), m]));
    for (let y = 2018; y <= 2022; y++) ekle(y, grMags(120, 2.0, 1.0, 500 + y));
    for (let y = 2023; y <= 2024; y++) ekle(y, grMags(900, 1.3, 1.0, 600 + y, { mu: 1.4, sd: 0.2 }));
    const bas = emscText([2]).split('\n')[0], satir = yilMetni.sort((p, q) => q[0] - p[0]).map(([t, m], i) => [`y_${i}`, new Date(t).toISOString().replace('Z', ''), (40.5 + (i % 10) * 0.03).toFixed(3), (29 + (i % 7) * 0.04).toFixed(3), 10, 'EMSC', 'EMSC-RTS', 'EMSC', i, 'ml', m.toFixed(1), 'EMSC', 'TEST'].join('|'));
    emscMod = null; emscGovde = bas + '\n' + satir.join('\n') + '\n';
    const yukle = async mc => { await hazirla('emsc', { limit: 5000, mcOverride: mc || '' }); await p.evaluate(() => { document.getElementById('regionDateFrom').value = '2018-01-01'; document.getElementById('regionDateTo').value = '2024-12-31'; });
      const r = await calistir('emsc'); await p.evaluate(() => { if (!showTimeMag) toggleTimeMag(); renderTimeMag([...events, ...liveEv()]); }); await p.waitForTimeout(800);
      return { ...r, bant: await p.evaluate(() => { const b = document.getElementById('tmB1Bant'); return b && b.style.display !== 'none' ? b.innerText : ''; }), gri: await p.evaluate(() => document.querySelectorAll('#tmPanel .b1-gri').length), durum: await p.evaluate(() => bolgeKatalogDurumu(regionEvents).durum) }; };
    const oto = await yukle();
    const csv = await p.evaluate(async () => { const o = URL.createObjectURL, c = HTMLAnchorElement.prototype.click, l = []; URL.createObjectURL = b => { l.push(b.text()); return o.call(URL, b); }; HTMLAnchorElement.prototype.click = function () {};
      exportRegionCSV(); URL.createObjectURL = o; HTMLAnchorElement.prototype.click = c; return (await Promise.all(l))[0]; });
    const pt = await posterMetin('tr', false), pe = await posterMetin('en', false);
    const en = await p.evaluate(() => { window.eqDil.sec('en'); renderRegionInfo(); const t = document.getElementById('regionInfo').textContent; window.eqDil.sec('tr'); renderRegionInfo(); return t; });
    const elle = await yukle('2.5'); await p.evaluate(() => { if (showTimeMag) toggleTimeMag(); });
    const A = { durum: oto.durum === 'kismen_kesik', satir: /Auto-Mc = 1\.\d/.test(oto.info) && /b = \d/.test(oto.info) && /⚠ Katalog dönemin bir bölümünde kesilmiş görünüyor: 2018–2022 \(M 2,0\)/.test(oto.info) && /en az 2,1 olarak/.test(oto.info),
      bant: /Katalog doğrulanmamış/.test(oto.bant) && /2018–2022/.test(oto.bant) && oto.gri >= 3, csv: /# Katalog doğrulama durumu: DOĞRULANMAMIŞ — Katalog dönemin bir bölümünde/.test(csv),
      posterTr: /Katalog\s+doğrulanmamış/.test(pt) && /2018–2022/.test(pt), posterEn: /Catalogue\s+not\s+verified/.test(pe) && /truncated\s+in\s+part/.test(pe), ingilizce: /truncated in part of the period: 2018–2022 \(M 2\.0\)/.test(en),
      elle: /ℹ Katalog dönemin bir bölümünde/.test(elle.info) && /^ℹ/.test(elle.bant) && elle.gri === 0 };
    dogrula('B7_donem_ici_kesme', Object.values(A).every(Boolean), { A, info: oto.info.slice(-420), bant: oto.bant.slice(0, 200), gri: oto.gri, en: en.slice(-300), elle: elle.info.slice(-200) });
  }

  // B8 — #171 K1/K2/K4: dönem önerisi. MD 2012–2016 (Mc yüksek) → ML 2017–2020; kapalıyken yalnız öneri, uygulayınca iki basamak
  if (!ESKI) {
    const L = [], ekle = (y, mt, mg) => mg.forEach((m, i) => L.push([Date.UTC(y, 0, 2) + Math.floor(i * 360 * 864e5 / mg.length), mt, m]));
    for (let y = 2012; y <= 2016; y++) ekle(y, 'md', grMags(200, 2.3, 1.0, 700 + y, { mu: 2.8, sd: 0.2 }));
    for (let y = 2017; y <= 2020; y++) ekle(y, 'ml', grMags(400, 1.3, 1.0, 800 + y, { mu: 2.0, sd: 0.2 }));
    emscGovde = emscText([2]).split('\n')[0] + '\n' + L.sort((p, q) => q[0] - p[0]).map(([t, mt, m], i) => [`d_${i}`, new Date(t).toISOString().replace('Z', ''), (40.5 + (i % 10) * 0.03).toFixed(3), (29 + (i % 7) * 0.04).toFixed(3), 10, 'EMSC', 'EMSC-RTS', 'EMSC', i, mt, m.toFixed(1), 'EMSC', 'TEST'].join('|')).join('\n') + '\n';
    await hazirla('emsc', { limit: 5000 }); await p.evaluate(() => { document.getElementById('regionDateFrom').value = '2012-01-01'; document.getElementById('regionDateTo').value = '2020-12-31'; });
    const r = await calistir('emsc'); await p.evaluate(() => { if (!showTimeMag) toggleTimeMag(); renderTimeMag([...events, ...liveEv()]); }); await p.waitForTimeout(800);
    const oku = () => p.evaluate(() => ({ oneri: document.getElementById('csOneri').textContent, acik: csEnabled, st: csSteps.map(s => [s.start, s.mc]), not: document.getElementById('csNote').textContent, tek: lastGrSimple && [lastGrSimple.mc, lastGrSimple.b], gr: document.getElementById('tmStatsGR').textContent, url: location.search }));
    const once = await oku();
    if (process.env.SP) { await p.evaluate(() => { document.querySelector('#csOneri details').open = true; }); await p.locator('#csPanel').screenshot({ path: process.env.SP + '/B8_oneri.png' }).catch(() => {}); }
    await p.evaluate(() => document.querySelector('#csOneri button').click()); await p.waitForTimeout(800); const sonra = await oku();
    if (process.env.SP) await p.locator('#csPanel').screenshot({ path: process.env.SP + '/B8_uygulandi.png' }).catch(() => {});
    await p.evaluate(() => { csEnabled = false; csSteps = []; document.getElementById('csEnabled').checked = false; document.getElementById('csNote').textContent = ''; onCsChange(true); }); await p.waitForTimeout(500); const geri = await oku();
    const A = { kapali: !once.acik && !once.st.length && !/cs=/.test(once.url), oneri: /2 dönem \(tür MD → ML\)/.test(once.oneri) && /2012–2016/.test(once.oneri) && /b \d,\d\d \[/.test(once.oneri), bilgi: /Auto-Mc/.test(r.info),
      uygula: sonra.acik && sonra.st.length === 2 && sonra.st[1][0] === '2017-01-01' && +sonra.st[0][1] > +sonra.st[1][1] && sonra.oneri === '' && /Öneri: 2 dönem/.test(sonra.not) && /Weichert/.test(sonra.gr), geri: JSON.stringify(geri.tek) === JSON.stringify(once.tek) };
    dogrula('B8_donem_onerisi', Object.values(A).every(Boolean), { A, once, sonra, geri: geri.tek }); await p.evaluate(() => { if (showTimeMag) toggleTimeMag(); });
  }

  // B9 — #171 K3/K3b: 2012–2016 küçükler MD, büyükler ML; 2017–2020 ML. Dönüşümsüz: K3b uyarısı; dönüşümlü: Mc ve ΔM basamağa taşınır
  if (!ESKI) {
    const L = [], ekle = (y, tur, mg) => mg.forEach((m, i) => L.push([Date.UTC(y, 0, 2) + Math.floor(i * 360 * 864e5 / mg.length), tur(m, i), m]));
    for (let y = 2012; y <= 2016; y++) ekle(y, (m, i) => m >= 3.5 || i % 12 === 0 ? 'ml' : 'md', grMags(200, 2.3, 1.0, 700 + y, { mu: 2.8, sd: 0.2 }));
    for (let y = 2017; y <= 2020; y++) ekle(y, () => 'ml', grMags(400, 1.3, 1.0, 800 + y, { mu: 2.0, sd: 0.2 }));
    emscGovde = emscText([2]).split('\n')[0] + '\n' + L.sort((p, q) => q[0] - p[0]).map(([t, mt, m], i) => [`e_${i}`, new Date(t).toISOString().replace('Z', ''), (40.5 + (i % 10) * 0.03).toFixed(3), (29 + (i % 7) * 0.04).toFixed(3), 10, 'EMSC', 'EMSC-RTS', 'EMSC', i, mt, m.toFixed(1), 'EMSC', 'TEST'].join('|')).join('\n') + '\n';
    await hazirla('emsc', { limit: 5000 }); await p.evaluate(() => { document.getElementById('regionDateFrom').value = '2012-01-01'; document.getElementById('regionDateTo').value = '2020-12-31'; });
    await calistir('emsc'); await p.evaluate(() => { if (!showTimeMag) toggleTimeMag(); renderTimeMag([...events, ...liveEv()]); }); await p.waitForTimeout(800);
    const oku = () => p.evaluate(() => ({ oneri: document.getElementById('csOneri').textContent, diag: document.getElementById('csDiag').textContent, st: csSteps.map(s => ({ ...s })), tek: lastGrSimple && [lastGrSimple.mc, lastGrSimple.b], url: location.search, gr: document.getElementById('tmStatsGR').textContent, u: aktifUyarilar().map(q => q[0]), nB: window.lastBtSeries ? window.lastBtSeries.length : null }));
    const donusum = m => p.evaluate(m => { const s = document.getElementById('tmConversionSel'); s.value = m; s.dispatchEvent(new Event('change')); renderTimeMag([...events, ...liveEv()]); }, m);
    const once = await oku(); await p.evaluate(() => csSuggest()); await p.waitForTimeout(800); const yok = await oku();
    if (process.env.SP) await p.locator('#csPanel').screenshot({ path: process.env.SP + '/B9_k3b.png' }).catch(() => {});
    await donusum('combined_dispatch_md'); await p.waitForTimeout(500); const eski = await oku(); await p.evaluate(() => csSuggest()); await p.waitForTimeout(800); const don = await oku();
    if (process.env.SP) await p.locator('#csPanel').screenshot({ path: process.env.SP + '/B9_k3.png' }).catch(() => {});
    await donusum('none'); await p.evaluate(() => { csEnabled = false; csSteps = []; document.getElementById('csEnabled').checked = false; document.getElementById('csNote').textContent = ''; onCsChange(true); }); await p.waitForTimeout(500); const geri = await oku();
    const k3b = /Tür büyüklükle değişiyor; b ölçek etkisi taşıyabilir: M ≥ Mc olaylarında MD %\d+, ML %\d+/;
    const A = { oneri: k3b.test(once.oneri), tani: k3b.test(yok.diag) && yok.u.includes('Dönem içinde karışık büyüklük türü') && !once.u.includes('Dönem içinde karışık büyüklük türü'), dmYok: yok.st.length === 2 && yok.st.every(s => !s.dm),
      eskiUyari: /başka bir büyüklük dönüşümüyle önerilmişti/.test(eski.diag), tasima: don.st.length === 2 && don.st.every(s => s.dm > 0.08 && s.dm < 0.1 && s.mcT > 0) && !/başka bir büyüklük/.test(don.diag), url: /rcs=2012-01-01_\d\.\d~2017-01-01_\d\.\d(&|$)/.test(decodeURIComponent(don.url)),
      weichert: /Weichert/.test(don.gr) && /Weichert/.test(yok.gr), geri: JSON.stringify(geri.tek) === JSON.stringify(once.tek) };
    dogrula('B9_donem_ici_karisim', Object.values(A).every(Boolean), { A, once: once.oneri, yok: yok.diag, st: don.st, diag: don.diag, url: don.url }); await p.evaluate(() => { if (showTimeMag) toggleTimeMag(); });
  }

  dogrula('E_sayfa_hatasi_yok', errs.length === 0, errs);
  await b.close();
  console.log(JSON.stringify(sonuc, null, 1));
  if (hatalar.length) console.log('KALANLAR:\n' + hatalar.join('\n'));
  process.exit(ESKI ? 0 : hatalar.length ? 1 : 0);
})();
