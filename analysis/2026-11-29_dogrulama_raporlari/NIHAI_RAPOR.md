# EQ-Live: dinamik poster ve derinlik sınıflandırması — nihai karşılaştırmalı rapor

> Güncelleme 16:20: Ek D (teknik denetim) eklendi. A yamasının yorum satırı düzeltildi ve SHA-256 değeri yenilendi. Parçalı sorgu testi ve olay bazında M–t doğrulaması eklendi.

Tarih: 2026-11-29.

**Durum:**
- Commit, push, merge ve PR yok.
- `main`, `index.html` ve `data/` değişmedi. `index.html` SHA-256 değeri origin/main 3eb39fe ile aynı.
- 1.0.0 arşivlendi. 2.0.0 aday sürüm olarak ayrı prototipte duruyor.
- Yayın ve ana uygulamaya aktarım kullanıcı onayına bağlıdır.

## 1. 1.0.0 – 2.0.0 nihai sonuçları

**Sabitlenen parametreler (kullanıcı kararı, 15:38):**
- F ≥ 1,5; N ≥ 500.
- Rejim eşikleri: ilk yıl %10, giriş %15, çıkış %5.
- Rejim, aynı kaynak ve katalog ürününün tam kapsamından belirlenir.
- Tamsayı rejiminde tepe → "belirlenemez – çözünürlük yetersiz".
- Sürüm adı: `derinlik-kalite/2.0.0-aday`.

**Benzetim (100 tekrar):**
- 2.0.0, test edilen tüm parametre ve senaryolarda %0 yanlış pozitif verdi. 1.0.0, dar gerçek kümelerde %99–100 yanlış pozitif verdi.
- **Uyarı:** %0 yanlış pozitif yalnızca test edilen benzetim koşulları için geçerlidir; genel bir garanti değildir. Test edilen dağılımlar: dar küme σ = 0,7 / 1,0 km, σ = 1,5 km, geniş σ = 4 km, iki tepeli; N = 300–10 000; ondalık payı p = 0 / 0,25 / 0,6.

**Gerçek veri, olası sabit sayıları:**

| Küme | 1.0.0 | 2.0.0 | 2.0.0 belirlenemez |
|---|---|---|---|
| EMSC + ISC Türkiye (88 333) | 36 558 | 4 051 | 37 262 |
| ISC-GEM küresel (74 159) | 24 559 | 15 784 | 5 621 |
| USGS yıllık (2 000) | 1 152 | 1 150 | 0 |

## 2. Bölge sonuçları (fikstürler; rejim tam ürün kapsamından)

| Bölge | n | 1.0.0 olası sabit | 2.0.0 olası sabit | 2.0.0 belirlenemez | 2.0.0 ölçüm |
|---|---|---|---|---|---|
| Adıyaman (EMSC + ISC) | 4 231 | 1 899 | 0 | 2 337 | 1 883 |
| İzmit Doğusu (EMSC + ISC) | 2 267 | 1 357 | 0 | 1 380 | 883 |
| Marmara (EMSC ML ≥ 2,0; ayrı ürün) | 25 206 | 3 805 | 3 784 | 5 607 | 15 792 |

**Adıyaman:**
- EMSC 1998–2023 (tamsayı rejimi): 2, 5 ve 10 km tepeleri belirlenemez, çözünürlük yetersiz. 5 km'nin payı %33,1.
- EMSC 2024–2026 (n = 390): 5 ve 7 km belirlenemez, küçük grup.

**İzmit Doğusu:** Bütün adaylar ya tamsayı rejiminde ya da küçük grupta; hepsi belirlenemez.

**Marmara:**
- Olası sabit: 2007–2011'de 2, 5, 10, 12 ve 15 km; 2023–2025'te 7 km (F = 2,57).
- Belirlenemez: 2007–2011'de 7 km (F = 0,31; dar gerçek küme ile ayrılamaz); 2023–2025'te 5 km (F = 1,14).

Hiçbir bölge için fiziksel yorum yapılmamıştır.

## 3. USGS 10 km pozitif kontrolü

- USGS'de 10 km değeri 1 018 olayda (%50,9) var. 1.0.0 ve 2.0.0 ikisi de bu olayları "olası sabit" sayıyor.
- 2.0.0 değerleri: F = 35,1; z = 18,1.
- Gerekçeler: ondalık fazlalık, yerel tepe, bilinen varsayılan.
- Ayrıca 35 km de olası sabit (F = 15,2).

## 4. ISC-GEM kalite sınıfları (dep_q)

| dep_q | n | 1.0.0 | 2.0.0 |
|---|---|---|---|
| A | 42 232 | ölçüm 36 555 · olası sabit **5 676** | ölçüm 42 231 · olası sabit **0** |
| B | 2 675 | ölçüm 1 656 · olası sabit 1 010 | ölçüm 1 415 · olası sabit 1 067 · belirlenemez 184 |
| C | 29 252 | olası sabit 17 873 · düşük kalite 11 379 | olası sabit 14 717 · belirlenemez 5 437 · düşük kalite 9 098 |

A sınıfının A/B/C tanımı ISC-GEM belgesinden (Di Giacomo vd. 2018) ayrıca doğrulanmalıdır.

## 5. Canlı EMSC poster testleri

Ortam: kullanıcının Chrome'u, canlı site. Sorgu: EMSC, 2000-01-01 – 2026-11-28, M ≥ 2,5.

| Bölge | Olay | Başlık | Mc | b (%95 GA) |
|---|---|---|---|---|
| Adıyaman | 12 654 | Aletsel dönem deprem analizi (2000–2026) | 3,0 | 1,03 (1,01–1,07) |
| İzmit Doğusu | 7 161 | Aletsel dönem deprem analizi (1999–2026) | 2,9 | 1,79 (1,75–1,89) |
| Marmara | 14 545 | Aletsel dönem deprem analizi (1999–2026) | 2,9 | 1,51 (1,48–1,57) |

- **Site değerleri:** katman eklenmeden önce, katman açıkken ve katman kaldırılıp yeniden sorgulandıktan sonra birebir aynı. Kapsam: b(t), M–t, istatistik, Benioff, olay sayısı, Mc ve b.
- **Ekran:** çakışma ve taşma 0.
- **Canlı testte bulunan prototip hatası:** UTC kenar yılı sahte bir seyrek dönem üretiyordu. Düzeltildi, test eklendi ve canlıda yeniden doğrulandı.
- **"1999" yılının nedeni:** Başlıktaki dönem, katalogdaki ilk olayın UTC yılından alınıyor ve "1999" sitenin yerel saat kaymasından geliyor. Site düzeltmesi A uygulandığında bu dönem 2000'de başlar. Canlı EMSC ile doğrudan karşılaştırma: İzmit Doğusu eski pencerede 7 161 olay (biri 1999'da), UTC penceresinde 7 160 olay (1999'da olay yok).
- **EMSC zaman damgaları:** EMSC metin biçimindeki zaman damgaları `Z` ile bitiyor ve olay zamanları doğru UTC olarak ayrıştırılıyor (canlıda doğrulandı). Sorun yalnızca sorgu penceresinde.

## 6. Site düzeltmelerinin regresyon testleri

İki bağımsız yama hazırlandı; depodaki `index.html` değiştirilmedi.
- Her biri origin/main'e tek başına uygulanıyor (`git apply --check`); birlikte uygulandığında çakışma yok.
- Test edilen sürümler: orijinal, yalnız A, yalnız B, A+B.
- Testler: `scripts/tarayici/site_duzeltme_regresyon.js`.

### A. UTC tarih (`lab/site-duzeltmeleri/A_utc_tarih.patch`)

**Değişiklik:** `fetchRegionEventsLive` içinde `'T00:00:00'` → `'T00:00:00Z'` ve `'T23:59:59'` → `'T23:59:59Z'`. SCEDC yolu zaten bu biçimi kullanıyor.

**Test düzeni:**
- Dört saat dilimi (İstanbul, Los Angeles, Tokyo, UTC) × masaüstü ve mobil.
- EMSC yanıtı fikstürden, istenen pencereye uyularak üretildi.
- Dört sınır olayı eklendi: 1999-12-31 22:44Z, 2000-01-01 00:30Z, 2026-11-28 23:30Z, 2026-11-29 00:10Z.

**Sonuç:**

| Sürüm | Doğru UTC pencere | Not |
|---|---|---|
| A ve A+B | 8/8 | Her saat diliminde EMSC ve USGS sorgusu 2000-01-01T00:00:00 – 2026-11-28T23:59:59. Pencere içi iki sınır olayı dahil, dıştaki iki olay hariç. |
| Orijinal ve yalnız B | 2/8 (yalnız UTC) | İstanbul: 1999-12-31T22:00 – 2026-11-28T20:59:59; 1999 olayı içeri girer, 28 Kasım 23:30 olayı kaçar. Los Angeles: 8 saat ileri kayar. Tokyo: 9 saat geri kayar. |

- **Tarihsel modda etki yok:** Adıyaman, İzmit-doğu ve Marmara fikstürlerinde A sürümünün hesapları ve M–t grafiği orijinalle birebir aynı.
- **Sayfa hatası:** 0.
- **Kapsam dışı:** Parçalı sorgu (`regionChunked`) aynı `s` ve `endT` değerlerini kullanıyor, ancak ayrı test edilmedi. AFAD yolu tarih kutusunu kullanmıyor.

### B. M–t büyük olaylar (`lab/site-duzeltmeleri/B_mt_buyuk_olaylar.patch`)

**Değişiklik:** M–t çizimi, zaman dengeli örneklemi koruyor ve buna M ≥ 5,0 olayların tümünü ekliyor.
- Aynı olay `Set` ile bir kez çiziliyor.
- Büyük olaylar en üstte görünsün diye sona ekleniyor.
- Hesaplar tam olay listesinden yapılıyor; değişmiyor.

**Sonuç (masaüstü ve mobil aynı):**

| Fikstür | Sürüm | Çizilen nokta / tekil | Çizilen M ≥ 5 olay | Maksimum nokta yarıçapı (beklenen) |
|---|---|---|---|---|
| Adıyaman (4 231) | Orijinal | 3 000 / 3 000 | 35 / 45 | 14,5 (14,5) |
| Adıyaman (4 231) | B | 3 010 / 3 010 | 45 / 45 | 14,5 (14,5) |
| Marmara (25 206) | Orijinal | 3 000 / 3 000 | **2 / 30** | 11,9 (12,1: en büyük olay eksik) |
| Marmara (25 206) | B | 3 028 / 3 028 | 30 / 30 | 12,1 (12,1) |
| İzmit-doğu (2 267 < 3000) | B | 2 267 / 2 267 | 25 / 25 | M–t SVG orijinalle birebir aynı |

- **Hesaplar:** b(t), istatistik metni, G-R (Mc, b, GA), Benioff ve olay sayısı dört sürümde birebir aynı.
- **Çift çizim yok:** Çizilen nokta sayısı tekil nokta sayısına eşit.
- **Sayfa hatası:** 0.
- **Kapsam dışı:** Haritadaki bölge katmanı da aynı örneklemeyi kullanıyor (`fetchRegionEventsFromHistorical` ve diğerleri). Talep yalnızca M–t için olduğundan bu kısım değiştirilmedi; ayrı karar gerekir.

## 7. İnceleme notları (iletilen değerlendirme)

- **"%0 yanlış pozitif genel garanti değildir":** Doğru. Modül başlığına ve raporlara eklendi.
- **N ≥ 500 gerekçesi:** Makul, muhafazakâr bir tercih. Not: Adıyaman 2024–2026'daki 7 km sonucu istatistiksel olarak anlamlıydı (F = 3,94). N ≥ 500 bu sonucu "belirlenemez" olarak bırakıyor. Bu bir hata değil, küçük gruplarda bilinçli bir temkinlilik.
- **"İki düzeltme bağımsız olmalı":** Uygulandı ve doğrulandı. A, B'nin M–t sonucunu, B de A'nın sorgu penceresini etkilemiyor.
- **"Olaylar iki kez çizilmemeli":** Doğrulandı (çizilen = tekil).
- **"index.html değişmeden kalacak" ile "düzeltmeler hazırlanmalı" çelişkisi:** Düzeltmeler yama dosyası olarak hazırlanıp geçici kopyalarda test edilerek çözüldü.

## 8. SHA-256 (tam değerler)

Ekteki liste, dosya yolları ve tam SHA-256 değerlerini içerir.

```
# Ana depo (eq-liveturkiye; dal zaman-kapsam-prototip, commit edilmemiş; geçici yama kopyaları /tmp/yama)
8956695015e5eb27eaa8d8fda454c5f87fe88bb3402d9a6115a7fbccc35f7bbb  index.html @ origin/main 3eb39fe
8956695015e5eb27eaa8d8fda454c5f87fe88bb3402d9a6115a7fbccc35f7bbb  index.html
4a25084c9ddd44a2816ff05a5548e662f57ba65d393348130416554a2d38bab6  index.html + yama A (geçici kopya)
d90610e200dd69eb61fbb1062f66d2bca7bf09da84419c418cbc31e5b0ecbcfa  index.html + yama B (geçici kopya)
5bfb8e4b3c9eae73af5d5808513e53d9271ba3df438d823ea2e3fc2110e08464  index.html + yama AB (geçici kopya)
307637b53b60788ae1e5e38144cf1021b4412cf9506fe7a769db898526cf02e5  lab/site-duzeltmeleri/A_utc_tarih.patch
b6657ee88e542b4141835cf1f3c8d0cd6755acd29dc8d400cc9d2fee1cd39f77  lab/site-duzeltmeleri/B_mt_buyuk_olaylar.patch
7eef755a037eecfb5fb8599844d209936d36cd0ac40d470f50d0b79080757cab  lab/zaman-kapsam/baslik.mjs
14dfaf71f9c9f10fc71bf28507f39dccaaebbd8775e875f6d516ae4debcae529  lab/zaman-kapsam/kapsam.mjs
3023db118d112cb7d8d0c39bf04c33ffb08e92e5cb8883a465ba1ec2013efec1  lab/zaman-kapsam/prototip.html
28873ef8a2fef44b0a15df5ab878aa48fe125d3a67e5281565337ee09355fd69  lab/zaman-kapsam/canli_katman.js
1cff36fafb49eb9ae714127577d8cb2472a0c8720d6652a120dc659de9952e40  lab/zaman-kapsam/katman_uret.py
d83a44ddde70351de74eaf6dc17be78ec8faeeb3481281365bc2f0595159f9cc  scripts/zaman_kapsam_tests/baslik.test.mjs
e8d0f766a7cc780819ac61a29a0043beb1b3abc7f19c26e0c87e174da6c55932  scripts/zaman_kapsam_tests/kapsam.test.mjs
868cc96c45ee0b57b06273eecc05df28323f140f2df1749745bd73b881807347  scripts/tarayici/zaman_kapsam.js
2829e4e5ecf4d053bce9868fec8a0d55cf269295706cd469b186d8583e7098b9  scripts/tarayici/zaman_kapsam_dinamik.js
4d2b5d4c0532aebe7e8d121d2c8ec9f7419735495757db6dc500f2ccb21e8693  scripts/tarayici/site_duzeltme_regresyon.js
# derinlik-zaman-prototip çalışma kopyası (commit edilmemiş eklemeler)
c04b5a91f5d49980e4c9bd1c9a01180579bec3075b68c32266e170fa78a0d27e  lab/derinlik-zaman/derinlik_kalite.mjs
c04b5a91f5d49980e4c9bd1c9a01180579bec3075b68c32266e170fa78a0d27e  lab/derinlik-zaman/arsiv/derinlik_kalite_1.0.0.mjs
60285ebca9eb5e23000dbc0551f1e5de482bd2551810fe8817af56eb3db7fdf5  lab/derinlik-zaman/derinlik_kalite_v2.mjs
08f375c4eb14591456df6eda70026364b403e1c2a87f128637325dbf5ce8e33f  scripts/derinlik_tests/derinlik_kalite.test.mjs
9346412a2bcbd5ceb9caeb477667885ca9d79b30952e1a466cc8ba6c1c81e933  scripts/derinlik_tests/derinlik_kalite_v2.test.mjs
# Analiz betikleri ve çıktıları (depo dışı)
339171b64cdbc6b01dc29e4ce924adf41247c01514ffe8747aa9a153e1611156  nihai.mjs
31127b88613957565d31fbdfd96429bfe193d2269a23b696115a25603917695f  nihai.json
438fef67770ad82bae55cd358ae5ae0e5e1c8723f8eb75c11b71939d86da37e4  duyarlilik.mjs
1e59710815508c10edf8315273abdcb549809eb8800143f93ed7645c361bfec4  duyarlilik.json
10e820c348d22e8842c17da40cc99f5201d827456beb3c16d7e0b041cfbc1656  karsilastir.mjs
e6eea4e9356655375cd99aa4104702aa6b72bab2ef38c9b8636fdc263d8ba7c9  analiz.mjs
```


## Ek D. Teknik denetim (2026-11-29 16:20)

### D1. origin/main değişti

- Yeni commit: `51d93c6` — otomatik deprem güncellemesi, yalnız `data/` altında 17 dosya.
- `index.html` 3eb39fe ile aynı. Her iki yama ayrı ayrı ve birlikte bu commit'e temiz uygulanıyor (`git apply --check`).
- Yerel dalda `data/` dosyalarına dokunulmadı. Fark, botun origin/main'e yaptığı yeni veri güncellemesinden geliyor.

### D2. A yaması yorum düzeltmesi (kod değişmedi)

- Yorum "UTC+3'te 1999-12-31T21:00:00Z" diyordu; doğrusu "İstanbul 2000'de UTC+2 → 1999-12-31T22:00:00Z".
- Bu, hem canlı EMSC sorgusu hem test ölçümüyle doğrulandı.
- Yeni SHA-256: `307637b53b60788ae1e5e38144cf1021b4412cf9506fe7a769db898526cf02e5`.

### D3. A: parçalı sorgu yolu (`regionChunked`)

**Test düzeni:**
- EMSC `count` uç noktası (`<Events>N</Events>`) ve `query?orderby=time-asc` taklit edildi.
- Aralık, `emsc_chunk.js`'deki gibi yarı açık: `[başlangıç, bitiş)`.
- Dört saat dilimi × masaüstü ve mobil.

**Sonuç:**

| Sürüm | Hızlı yol | Parçalı yol |
|---|---|---|
| A | 8/8 | 8/8 |
| A+B | 8/8 | 8/8 |
| Orijinal | 2/8 (yalnız UTC) | 2/8 (yalnız UTC) |
| Yalnız B | 2/8 (yalnız UTC) | 2/8 (yalnız UTC) |

- A uygulanınca parçalı yolun `count` ve `query` aralığı her saat diliminde [2000-01-01T00:00:00.000Z, 2026-11-29T00:00:00.000Z); `regionChunkInfo` de aynı.
- 28 Kasım 2026'nın tamamı dahil, 29 Kasım hariç.
- Orijinal sürüm İstanbul'da [1999-12-31T22:00Z, 2026-11-28T21:00Z) aralığını sorguluyor.
- Sayfa hatası: 0.

### D4. B: olay bazında doğrulama

**Yöntem:** Her M ≥ 5 olay, M–t'deki `tmSelectPoint(t, m)` noktasıyla olay zamanı (ms) üzerinden eşleştirildi.

**Sonuç (masaüstü ve mobil aynı):**

| Fikstür | Orijinal | B ve A+B | Çizilen nokta / tekil (B) |
|---|---|---|---|
| Marmara | 30 olaydan yalnız 2'si çizili | 30/30 tam bir kez | 3 028 / 3 028 |
| Adıyaman | 35/45 | 45/45 tam bir kez | 3 010 / 3 010 |
| İzmit-doğu (< 3000 olay) | M–t SVG değişmedi | M–t SVG değişmedi | — |

- **Hesaplar:** b(t), istatistik, G-R ve Benioff dört sürümde birebir aynı.
- **Orijinal sürümde Marmara'da çizilmeyen M ≥ 5 olaylar (28 adet):** 1999-08-17 (M6,3 ve üç M5,0), 1999-09-13 M5,8, 1999-11-12 M6,0, 2019-09-26 M5,7, 2022-11-23 M6,1, 2025-04-23 (M5,3 ve iki M5,0) ve diğerleri. Tam liste test çıktısında (`site_duzeltme_rapor.json`).

### D5. İletilen inceleme notlarına yanıt

- **`dotSet.has(e)` referans karşılaştırması:** `timeBalancedSample` yeni nesne üretmiyor. Olay sayısı sınırın altındaysa `evList`'in kendisini, üstündeyse `[...evList]` sığ kopyasındaki aynı referansları döndürüyor. Referans eşitliği bu yüzden doğru; ölçülen sonuç da çizilen = tekil ve her M ≥ 5 olay tam bir kez.
- **mw/mag geçerliliği:** `(e.mw ?? e.mag) >= 5` karşılaştırması `NaN`, `null` ve `undefined` için `false` döner; geçersiz büyüklük eklenmez. Sıralama yalnız geçerli sayılar üzerinde yapılır.
- **"İstanbul 00:00 = UTC 21:00 (1999-12-31)" ifadesi:** 2000 yılı için yanlış. Doğrusu 22:00Z (UTC+2). Günümüz tarihlerinde UTC+3 olduğundan 21:00Z doğru olur.
- **Parçalı yol:** Eksikti; D3'te test edildi.

### D6. Hâlâ kapsam dışı

- Haritadaki bölge katmanı da aynı 3000 olay örneklemesini kullanıyor; B yalnız M–t'yi düzeltiyor.
- Yamalar canlı sitede uygulanarak test edilmedi; aktarım sonrası canlı doğrulama gerekir.
- 2.0.0 sınıflandırıcı sitede hiçbir yere bağlı değil. Canlıya alınmadan önce ayrıştırıcıların eksik derinliği 0'a çevirmesi (`|| 0`) sorunu ayrı PR olarak çözülmelidir.
