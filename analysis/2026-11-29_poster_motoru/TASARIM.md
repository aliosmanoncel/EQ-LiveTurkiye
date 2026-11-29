# EQ-Live Dinamik Araştırma Posteri Motoru — Aşama 1: mimari ve örnek üretim

Tarih: 2026-11-29 · Dal: `poster-motoru` · **Siteye bağlı değil; `index.html`, b(t) hesabı ve canlı site değişmedi.** Entegrasyon (Aşama 2 ve sonrası) kullanıcı onayı gerektirir.

## 1. Amaç ve ilke

Poster metinleri, seçilen bölgenin hesaplanmış analiz sonuçlarından üretilmeli; belirli bir depreme ya da bölgeye göre sabit yazılmamalı.

Temel ilke (kullanıcı kararı): metin yalnızca hesaplanmış ve doğrulanmış sonuçlardan üretilir. Veri tarafından desteklenmeyen öncül deprem göstergesi, fiziksel mekanizma ya da nedensellik iddiası üretilmez. Veri yetersizse sonuç yazılmaz; bunun yerine nedeni yazılır.

## 2. Mevcut durum denetimi (`exportPosterAGU`, `index.html`)

Mevcut poster sanıldığından daha dinamiktir; sorun daha çok **yorum kurallarının dağınık olmasında** ve birkaç sabit çerçevededir.

| Poster bölümü | Bugün | Sorun |
|---|---|---|
| Başlık | Ana şok varsa "M7,8 CENTRAL TURKEY Depremi (…) **Öncesi** Sismisite…", yoksa bölge + konu + yıllar | "Öncesi" çerçevesi öncül yorumu davet eder; EMSC'nin İngilizce, büyük harfli Flinn–Engdahl adı Türkçe başlığa girer |
| Giriş | Ana şok varsa sabit soru: "…anlamlı bir değişim ya da hızlanma gösteriyor mu?" | Öncül sorusu olarak kurulmuş (Hardebeck uyarısı içeriyor, ama çerçeve sabit) |
| Çalışma alanı | Koordinatlar, olay sayısı, en büyük olay — dinamik | — |
| Veri ve Yöntem | Kaynak, dönem, N, büyüklük türleri, Mc, b(t) parametreleri — dinamik | Dönem, seyrek erken kayıtlarla başlar (ör. 1905–2026) |
| Şekil altyazıları | Dinamik; #40 / #42 ile taşma uyarısı | — |
| Ana mesaj | Otomatik (#43 ile azalma ifadesi düzeltildi) | Kural kodun içinde, tek cümle |
| Sonuçlar | Otomatik maddeler (Weichert, G-R, b(t), ana şok öncesi/sonrası) | Kurallar dağınık; slayt düzeninde çoğu madde sığmıyor |
| Kaynaklar, teşekkür | Dinamik (yönteme göre) | — |
| Büyük depremler listesi | Yok (yalnız en büyük olay) | Eksik |
| Veri yetersizliği, ölçek doygunluğu, seyrek erken kayıt | Yok | Eksik |

## 3. Mimari

```
 Bölge + katalog seçimi (site)
        │
 [1] VERİ MOTORU — "olgular" (JSON)                       Aşama 1: scripts/tarayici/poster_olgular.js (headless)
     Sitenin kendi değerlerini OKUR, yeniden hesaplamaz:   Aşama 2: index.html içinde posterOlgular()
     regionEvents, lastGrSimple, lastBts (seri, msWin,
     taşma), posterMainshock(), bCiDiffSig(), catExportInfo()
        │
 [2] BİLİMSEL YORUM MOTORU — lab/poster-motoru/yorum_motoru.mjs (saf modül, deterministik, TR/EN)
     Kurallar (§4) → { başlık, alt satır, giriş, ana mesaj, sonuçlar[öncelikli], veriYöntem[], sınırlılıklar[],
                       büyük depremler, tetiklenen kurallar, yasaklı iddia denetimi }
        │
 [3] POSTER MOTORU — mevcut exportPosterAGU (tasarım ve grafik düzeni korunur)
     Aşama 1: motor metni posterin mevcut elle düzenlenebilir alanlarına yalnız test tarayıcısında yazılır
     Aşama 2: alanlar boşsa motor metni varsayılan olur; elle girilen metin her zaman önceliklidir
```

- **İzlenebilirlik:** her cümle bir kural kimliği taşır (`K5-A-azalma` gibi). Her sayı olgular dosyasındaki bir alandan gelir.
- **Aynı sonuçtan iki dil:** TR ve EN metin aynı olgulardan, aynı kurallarla üretilir. Sayı ve tarih biçimi dile göre değişir.

## 4. Kurallar

| Kimlik | Koşul (olgulardan) | Metin (özet) | Dayanak |
|---|---|---|---|
| K0-baslik | her zaman | "{bölge}: b-Değerinin Zamansal Değişimi ve Frekans–Büyüklük Dağılımı ({dönem})". Bölge adı yoksa koordinat; "Öncesi" çerçevesi yok | kullanıcı tablosu |
| K1-giris | her zaman | Nötr soru (değişim ve katalog kaynaklı payı); "nedensellik ya da öngörü iddiası taşımaz" | kullanıcı ilkesi |
| K2-veri, K3-mc-b | her zaman | Kaynak ve dönemleri, N, büyüklük aralığı ve türleri; Mc, b [%95], b(t) parametreleri | — |
| K4-buyuk | M ≥ 6 olay varsa | En büyük 5 olay: tarih, M (Mw) ve asıl tür | kullanıcı tablosu |
| K5-A-azalma | ana şok öncesi ilk ↔ son pencere farkı %95'te anlamlı ve **azalma** | Durum A metni + "fiziksel kökeni… ayrıca değerlendirilmelidir". Ana mesaj: #43 ifadesi | kullanıcı Durum A, #43 |
| K5-artis / K5-degisim-yok | anlamlı artış / anlamsız fark | Betimleyici metin + katalog uyarısı | — |
| K6-B-artci | ana şok sonrası ilk pencere b'si, ana şok öncesi son pencereden düşük | Durum B metni (artçı kümelenmesi ve eksik kayıt) | kullanıcı Durum B, P3 |
| K7-C-tasma | taşan pencere > 0 ve damga ortalama/ortanca | Durum C metni + sayı ve gün; "öncül… yorumlanmamalıdır" | kullanıcı Durum C, #40 |
| K8-once-yetersiz | ana şok öncesi M ≥ Mc olay < 150 ya da pencere < 3 | "değerlendirilmedi" + ana mesaj "veri yetersizdir; b(t) yalnızca betimleyicidir". En büyük olay seyrek dönemdeyse bu da yazılır | P3 (İzmit) |
| K9-olcek | ana şok M ≥ 6 ve türü mb / ML / MD / Ms | Ölçek doygunluğu notu, Mw dönüşüm yöntemi | P3 |
| S1–S5 | veriye göre | Tek Mc; karışık tür (baskın tür < %90); Mw dönüşümü; kümesizleştirme yok (STAI); seyrek erken kayıt | P3 sınırlılıkları |

**Eşikler** (`ESIK`; kullanıcı onayıyla değişir):
- "uzun süreli" için ≥ 3 yıl;
- karışık tür için baskın tür payı < %90;
- ana şok öncesi en az 150 olay ve 3 pencere;
- seyrek erken kaynak: payı < %10 ve baskın kaynaktan önce biten.

**Sonuçlar sırası** (kutu dolarsa sondakiler düşer):
1. ana şok öncesi bulgu;
2. zamansal pencere uyarısı (C);
3. ana şok sonrası (B);
4. sınırlılıklar.

Veri ve Mc özeti posterin "Veri ve Yöntem" kutusunda zaten bulunduğu için Sonuçlar'a konmaz.

**Yasaklı iddia denetimi:**
- Taranan sözcükler: öncül / öncü / habercisi, tahmin / öngör, neden olmuş / yol açmış / tetikle, gerilim artışı / birikimi, mekanizma, kanıtla, gösterge. EN: precursor, forecast / predict, caused, trigger, stress accumulation, mechanism, prove, indicator.
- Bu sözcükler yalnızca olumsuzlayan bir cümlede geçebilir (yorumlanmamalı / değildir / taşımaz…; not / no).
- Motorun her çıktısı bu denetimden geçer; ihlal varsa `denetim.temiz = false` olur. Aşama 2'de bu durumda metin postere yazılmaz.

## 5. Örnek üretim (4 bölge × TR/EN)

Olgular `analysis/2026-11-29_poster_motoru/olgular/` altında. Sitenin kendi hesaplarından çıkarıldılar; katalog `data/eq_historical.json` alt kümeleri (ISC+EMSC), b(t) N = 100, adım 10, ortalama damga.

| Bölge | Katalogdaki en büyük olay | Tetiklenen bulgu kuralları | Ana mesaj (TR) |
|---|---|---|---|
| Adıyaman | M7,8, 6 Şubat 2023 | A (1,58 → 0,92; 2004–2020), C (10 pencere, 449 gün), B (0,92 → 0,43) | M7,8 öncesi dönemde uzun süreli b-değeri azalması gözlenmiştir (öncül deprem göstergesi olarak yorumlanmamalıdır). |
| Saimbeyli | M7,8, 6 Şubat 2023 | A, C, B | aynı biçim |
| Van-batı | M7,4, 23 Ekim 2011 (Ms 7,3 → Mw) | artış (0,82 → 1,42), C, B, K9 | betimleyici (b = 0,96 [0,92–1,00]) |
| İzmit-doğu | M7,4, **22 Temmuz 1967** (seyrek ISC dönemi) | K8 (öncesinde 7 olay) | "M7,4 öncesi dönem için katalog verisi yetersizdir; b(t) yalnızca betimleyicidir." |

- Metinler: `ornek/<bölge>.md`; poster alanları: `ornek/<bölge>_<dil>.json`; posterler: `ornek_poster/*.jpg`.
- 8 çıktının tamamında yasaklı iddia denetimi temiz.

## 6. Örnek üretimin ortaya çıkardığı sorunlar (Aşama 2'nin girdisi)

1. **Sonuçlar kutusunun kapasitesi.** 1920×1080 slayt düzeninde yalnızca ilk madde sığıyor; taşma uyarısı, ana şok sonrası notu ve sınırlılıklar düşüyor. Öneri: motor her kural için kısa ve uzun metin üretsin; posterde kısa metin kullanılsın, uzun metin uygulamada kalsın. Sınırlılıklar tek satırlık bir özete indirilebilir.
2. **Dönem tutarsızlığı.** Motor başlığı baskın kaynağın döneminden kuruyor (1998–2026). Sitenin "Veri ve Yöntem" satırı ve Şekil 3 ekseni ise seyrek ISC kayıtlarıyla 1905'ten başlıyor; ilk b(t) penceresi 1905–1999'u kapsıyor.
3. **Ana şok seçimi.** İzmit-doğu'da sitenin `posterMainshock()` fonksiyonu 1999 İzmit depremini değil, en büyük olay olan 1967 Mudurnu (M7,4) depremini seçiyor. Ana şok, verinin seyrek olduğu döneme düşebiliyor. Öneri: kullanıcı ana şoku seçebilsin ya da seçim yoğun kayıt dönemiyle sınırlansın. Bu bir bilimsel karardır.
4. **Mevcut posterin sabit çerçeveleri.** Ana şok varken kurulan "Öncesi" başlığı ve sabit öncül sorusu, motorun nötr K0/K1 metniyle değiştirilmeli (Aşama 2, onayla).

## 7. Aşamalar (her biri ayrı PR ve kullanıcı onayı)

| Aşama | İçerik | Siteye etkisi |
|---|---|---|
| **1 (bu PR)** | Mimari, yorum motoru, olgu çıkarıcı, testler, 4 bölgede örnek poster | yok |
| 2 | `posterOlgular()` site içinde; motor metni boş alanlara varsayılan olarak gelir; kısa ve uzun metin; denetim başarısızsa metin yazılmaz | poster metni |
| 3 | §6.2 dönem tutarlılığı ve §6.3 ana şok seçimi (bilimsel karar sonrası) | poster ve panel metinleri |
| 4 | Kural tablosunun genişletilmesi (Mc(t), Reasenberg / GK74 katalog karşılaştırması, AMR) | poster metni |

## 8. Karar bekleyen konular

1. K0/K1: başlık ve girişte "Öncesi" çerçevesi yerine bölge-merkezli nötr metin kullanılsın mı?
2. §4 eşikleri (3 yıl, %90, 150 olay, %10) uygun mu?
3. §6.3: ana şok kullanıcı tarafından mı seçilsin, yoksa yoğun kayıt dönemiyle mi sınırlansın?
4. Aşama 2'de poster için kısa metin + uygulama için uzun metin ayrımı uygun mu?

## 9. Yeniden üretim

```
node scripts/poster_motoru_tests/yorum_motoru.test.mjs                                  # 25 test
LB=<leaflet klasörü> node scripts/tarayici/poster_olgular.js                           # olgular (yerel sunucu :8772)
node analysis/2026-11-29_poster_motoru/ornek_uret.mjs                                   # örnek metinler
LB=<leaflet klasörü> SP=<çıktı> node scripts/tarayici/poster_ornek.js                  # örnek posterler
```

---

## 10. Aşama 2 — siteye entegrasyon (kullanıcı kararları, 2026-11-29)

| Karar | Uygulama |
|---|---|
| 1. Nötr, alan odaklı başlık ve giriş | Motor varsayılanı (`K0`, `K1`). Eski "… Depremi Öncesi" başlığı ve sabit öncül sorusu yalnızca motor yüklenemezse devreye giren yedektir. Elle girilen metin her zaman önceliklidir. |
| 2. Eşikler uyarı kuralıdır | Eşik altı veri sonucu engellemez; "Eşik altı veri: … sonuç sınırlıdır" notuyla sunulur (`K8-once-az`). Karşılaştırma yalnızca 3'ten az pencere varsa yapılmaz (`K8-once-hesaplanamadi`). |
| 3. Ana şok kullanıcı seçimiyle | Poster panelinde "Ana şok" seçicisi (`posterMsSel`): katalogdaki en büyük 8 olay aday olarak listelenir, hiçbiri otomatik seçilmez. `posterMainshock()` yalnızca seçimi döndürür. Seçim yoksa poster bölgesel ve betimleyici olur; haritadaki yıldız "en büyük olay" diye etiketlenir. b(t) panelinin gri bandı ve Zamansal Pencere Uyarısı (#40) aynı olay için **aynen hesaplanır**; seçim yoksa metinlerde "en büyük olay" diye anılır (`posterMainshockAuto`, `btNoun`). |
| 4. Kısa ve uzun metin | Her kuralın `kisa` (poster) ve `uzun` (uygulama) metni var. Uygulamada "🔬 Bilimsel yorum (ayrıntılı)" düğmesi uzun metinleri kural kimlikleriyle gösterir. |
| 5. Dönemlerin ayrılması | Başlık = analiz dönemi (M ≥ Mc olaylar). Veri ve Yöntem kutusunda "Dönemler" maddesi: katalog / analiz / Şekil 3 / yoğun kayıt. Seyrek erken kayıt sınırlılık olarak yazılır (`S5`). |
| 6. Yazar ve kurum | Boşsa posterde yer tutucu basılmaz. |
| 7. TR/EN aynı sonuçlardan | `posterOlgular()` bir kez okur; motor iki dili aynı olgulardan üretir. |

**Hesap ilkesi:**
- `posterOlgular()` yalnızca mevcut değerleri okur: `regionEvents` ya da analiz kataloğu, `lastGrSimple`, `lastBts`, `bCiDiffSig`.
- b(t) serisi, #40 öncesi `main` ile 48/48 durumda birebir aynı.
- Motor `import()` ile yüklenir; yüklenemezse ya da yasaklı iddia denetiminden geçmezse poster eski metinleri kullanır.

**Kalan sınırlar:**
- 1920×1080 slaytta ana şok seçiliyken Sonuçlar kutusuna en fazla 1–2 madde sığıyor (Durum C ve sınırlılıklar düşebiliyor; tam metin uygulamada).
- Zamana bağlı tamlık (Mc(t)) modunda motor devre dışı; eski metinler kullanılır.
- AMR testi kendi ana şokunu kullanmayı sürdürür; aday listesinde "· AMR" olarak işaretlidir.

**Testler:**
- `scripts/poster_motoru_tests/yorum_motoru.test.mjs`: 36 test. Olgular sitenin `posterOlgular()` fonksiyonundan çıkarıldı (`olgular/<bölge>.json` seçimsiz, `<bölge>_anasok.json` seçili).
- `scripts/tarayici/poster_a2.js`: uçtan uca tarayıcı testi. Metin alanlarına hiçbir şey yazılmaz; 4 bölge için seçimsiz TR/EN ve seçili TR posterler (`ornek_poster/`), panel uyarı kutusu ve ayrıntılı yorum alanı kontrol edilir.

---

## 11. Aşama 3 — akademik tasarım standardı ve kalite kontrol (2026-11-29)

**Uygulananlar** (tek noktadan, bütün posterlere):

| Standart | Uygulama |
|---|---|
| §1 Sola hizalı, justify yok | Metin çizici `rich()` artık varsayılan olarak sola hizalı. İki yana yaslama yalnızca `justify: true` ile açılabilir; hiçbir çağrı bunu kullanmıyor. |
| §2 Bulgular paneli baskın değil | Ana mesaj kutusunun renkli dolgusu kaldırıldı; ince sol çizgi kaldı, yazı kalın değil. |
| §4 Gözlem / istatistik / değerlendirme | Motor her kuralı üç parçaya ayırıyor (`bolumParcalari`). Poster Sonuçlar'ında üç madde: **Gözlem**, **Değerlendirme ve sınırlılıklar**, **İstatistik**. Küçük kutuda sondaki düştüğü için istatistik sona alındı; yorum sınırları düşmesin diye. İstatistik ayrıntısı Şekil 4'te ve uygulamada var. |
| §7 Otomatik kalite kontrol | Her dışa aktarımda rapor: kesilen satır, sığma uyarıları, iki yana yaslanan satır, en küçük metin boyutu (A0 karşılığı mm), Kaynaklar kutusu, bulgu bölümleri. **Düzeltme yapılmaz, raporlanır** (`#posterQC`, `window.lastPosterQC`). |
| Bilimsel Bütünlük Kontrolü | `butunlukKontrolu(r, olgular)`: yasaklı iddia; "anlamlı azalma/artış" iddiasının testle tutarlılığı; "değişim yok"; ana şok sonrası yön ve anlamlılık; taşma uyarısının yalnızca taşma varken yazılması; ana mesaj yönü; ana şok seçilmemişse posterde ana şok anılmaması; sayıların olgularla aynılığı; bölümlerin ayrılması. |

**Yasaklı iddia denetiminde düzeltilen açık:** JS'deki `\b`, Türkçe harfleri kelime karakteri saymıyor. "öncü depremi" ve "öncülüdür" gibi ifadeler denetimden kaçıyordu. Kökler artık eksiz aranıyor; test eklendi.

**Kalite kontrolünün Adıyaman örneğinde bulduğu, önceden var olan sorunlar** (`ornek_poster_a3/kalite_raporu_adiyaman.json`):
- en küçük metin 10 px (alt sınır 11);
- 2–3 satır kesiliyor (Veri ve Yöntem kutusu);
- Sonuçlar'da 3 madde sığmıyor.

Bunlar düzen sorunları ve bilinçli olarak düzeltilmedi; Aşama 4'ün girdisi.

**Aşama 4 planı (onay gerektirir):**
1. **Tasarım sistemi:** punto hiyerarşisi (başlık / panel başlığı / gövde / altyazı / kaynakça) ve çizgi kalınlıkları tek bir sabit tablosunda toplansın; renk körlüğüne uygun büyüklük sınıfı paleti (Okabe–Ito) seçeneği eklensin.
2. **Format:** A4 / A3 / A0 ve PDF çıktısı; boyuta göre düzen (A4 dikey için tek sütun).
3. **Taşmayı önleme:** metin küçültmek yerine kısa metin seçimi; kutu dolarsa düşen maddeler raporda listelensin.
4. **Kaynakça:** DOI'ler, doğrulanmış künyelerle (uydurma DOI yok).
5. **Bütünlük kontrolü başarısızsa:** dışa aktarımdan önce onay istensin.

### 11.1 AGU/SSA akademik dil (kullanıcı kararı 2026-11-29 09:47)

- **Sonuçlar:** başlık cümlesi ve yalnızca nicel gözlem ve istatistik, %95 GA'larla.
  - Örnek başlık: "M7,8 ana şoku öncesinde uzun dönemli b-değeri azalması gözlenmiştir."
  - Maddeler: uzun dönemli değişim; ana şok öncesi–sonrası karşılaştırması; istatistiksel anlamlılık; Gutenberg–Richter.
- **Tartışma ve Sınırlılıklar** (sağ alt kutu; QR kutusu kapalıysa Sonuçlar'da ayrı madde): yorum, katalog etkileri, STAI, zamansal pencere ve sınırlılıklar. Bilimsel edilgen dil; uyarı ya da tavsiye yok.
- **Kaldırılan yazılım ifadeleri:** posterdeki "… tam metin EQ-Live uygulamasında" notu (artık yalnızca kalite raporunda), "QR kodu tarayın" satırı ve girişteki "… iddia taşımaz" cümlesi.
- **Bütünlük kontrolüne eklenenler:** `sonuc-saf` (Sonuçlar'da yorum, uyarı ya da yazılım ifadesi yok; her maddede sayı var) ve `tartisma-ayri`.
- **#43'teki ana mesaj** ("… (öncül deprem göstergesi olarak yorumlanmamalıdır)") motor etkinken artık kullanılmıyor; yalnızca motor yüklenemezse devreye giren yedek metin olarak kalıyor.

### 11.2 Kalan sığma sorunu → dinamik yerleşim (kullanıcı kararı 09:51–09:52)

Bu dal sabit 1920×1080 düzenini değiştirmez. Kalite raporu taşmayı bildiriyor (Adıyaman: Veri ve Yöntem 2–4 satır kesik; ana şok seçiliyken Sonuçlar'da 1 madde ve Tartışma'da 1 satır). Çözüm, içeriğe uyan yerleşim motorudur; kurallar:
- kutu büyüme toleransı %10;
- yerleşim rezervi %5;
- konferans sınırında taşma %0;
- yazı küçültme yok;
- içerik silinmez.

Bu motor `lab/poster-yerlesim/` altında ayrı bir prototip olarak geliştirilir.
