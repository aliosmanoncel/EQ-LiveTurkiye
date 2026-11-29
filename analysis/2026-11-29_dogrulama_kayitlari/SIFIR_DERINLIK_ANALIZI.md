# Eksik derinliğin `|| 0` ile işlenmesi: etki analizi (salt okunur)

Tarih: 2026-11-29. İncelenen sürüm: main `fe5a549` (`index.html`), `data/` ve `scripts/`.

Kod değişikliği, PR ya da yayına müdahale yok. Ham kaynak ölçümleri kullanıcının Chrome'unda, yalnız okuma amaçlı sorgularla yapıldı.

**Temel ayrım:**
- `dep = 0`: kaynağın bildirdiği 0 km.
- `dep = null`: derinlik bilgisi yok.

Bugünkü kod ve veri üretim hattı bu iki durumu üç farklı biçimde ele alıyor:
- tarayıcıda 0'a çeviriyor;
- veri üretiminde kaynağa göre 0 ya da 10 km'ye çeviriyor;
- EPICA/SHARE-CET'te `null` olarak koruyor.

## 1. Eksik derinlikli olayların sayısı ve oranı

### 1a. Ham kaynaklar (doldurma öncesi)

| Kaynak (bölge 33–45° K, 23–48° D) | Olay | Derinliği boş | Tam 0 km | Tam 10 km |
|---|---|---|---|---|
| EMSC FDSN, 1998–2026, M ≥ 3,0 | 81 786 | **0** (%0) | 386 | 13 753 |
| USGS FDSN, 2000–2026, M ≥ 3,0 | 17 015 | **0** (%0) | 43 | — |
| ISC FDSN, 1900–1997 | ölçülemedi | — | — | — |

ISC'ye tarayıcıdan erişilemedi (CORS); web aracı erişimi ise onaya takıldı.

### 1b. Sitenin kullandığı veri dosyaları (`data/`, origin/main)

- Olay içeren 25 dosyanın 24'ünde `null` derinlik yok.
  - Tek istisna `eshm20_turkey_historical.json` (1 102 `null`); bu dosya `index.html`'de kullanılmıyor.
- Tam 0 km sayıları:
  - `eq_historical.json`: 482 (ISC 99, EMSC 383)
  - `eq_marmara_catalog.json`: 23 (ham EMSC metninde de 23; kaynağın kendi değerleri)
  - `eq_month.json`: 76
  - `iscgem_global.json`: 10

### 1c. Üretim aşamasında doldurma (ISC kısmı için üst sınır)

- `eq_historical.json`'daki ISC kayıtlarının (7 404) 1 245'i tam 10 km (%16,8). Bunların kaçının boş derinlikten doldurulduğu, ISC ham verisi olmadan ayrılamaz. **Üst sınır: 1 245 olay (%16,8).**
- ISC'nin kendisi de 10 km'yi sabit derinlik olarak kullanır. Bu yüzden gerçek doldurma sayısı büyük olasılıkla çok daha düşüktür; ancak ölçülmedi.
- EMSC kısmında doldurma **hiç tetiklenmemiş** (ham veride boş derinlik 0). EMSC'deki 10 km yığılması (13 646 olay) kaynaktan geliyor, EQ-Live hattından değil.

## 2. Eksik derinliği dolduran yerler

### 2a. Tarayıcı (`index.html`)

| Satır | Fonksiyon / yer | Davranış | Kaynak |
|---|---|---|---|
| 1919 | `parseEMSCText` | `parseFloat(c[4]) \|\| 0` | canlı EMSC (bölge sorgusu) |
| 1935 | `parseGeoJSON` | `dep \|\| 0` | canlı USGS |
| 8342 | `loadData` | `e.dep \|\| 0` | `eq_hour/day/week/month(_afad/_usgs).json` |
| 8540 | `filterHistoricalWindow` | `e.dep \|\| 0` | `eq_historical.json` (+ ISC-GEM düzeltmeli) |
| 8743 | `connectWS` | `parseFloat(info.depth \|\| 0)` | EMSC WebSocket (yeni olay) |
| 10670 | `fetchRegionEventsFromAfad` | `e.dep \|\| 0` | AFAD bölge |
| 14528 | `annualEvents` | `e.dep \|\| 0` | `eq_annual.json` (açılır pencere risk istatistikleri) |
| 14311, 14362 | tahmin katmanı açılır pencereleri | `(e.dep \|\| 0).toFixed(0)` | yalnız görüntü |

**Tutarlı olan yollar:**
- `normalizeEpicaEvent` derinliği `null` bırakıyor; renk "bilinmiyor", açılır pencere "pre-instrumental".
- `iscgemGlobalEvents` ham değeri koruyor.
- HK yolları süzgeçte `!= null` denetimi yapıyor.

### 2b. Veri üretim betikleri (`scripts/`)

| Betik | Boş derinlik → | Not |
|---|---|---|
| `fetch_combined_catalog.py` (`eq_historical.json`) | **10,0 km** | Büyüklük dönüşümüne doğru biçimde `None` veriyor, ama kayda 10,0 yazıyor |
| `fetch_historical.py` (USGS) | 10,0 km | |
| `eq_fetch_turkey.py` (EMSC metni / AFAD) | 0,0 km | Canlı besleme dosyaları |
| `build_hazard_grid.py` | `dep or 10.0`, yani **gerçek 0 km da 10 km sayılıyor** | |
| `build_forecast_test.py`, `build_marmara_test.py` | eksik → 0 | |
| `decluster_reasenberg.py` | Derinliği **hiposantral uzaklıkta** kullanıyor | Doldurulmuş değerler hesaba giriyor |

## 3. Etkilenen grafik ve istatistikler

| Kullanım | 0 ile `null` farkı | Bilimsel etki |
|---|---|---|
| **Ms → Mw dönüşüm koşulu** (satır 2469, 2492, 2508, 7203: `Number.isFinite(e.dep) && e.dep < 70` ya da `≤ 60`) | 0/10 km "sığ" sayılır ve dönüştürülür; `null` dönüştürülmez | **Evet:** Mw → Mc, b, G-R, b(t) |
| Reasenberg declustering (betik; `reasenberg_gk74_emsc.json`) | Doldurulmuş derinlik 3B uzaklığa girer | **Evet** (küme üyeliği) |
| Tehlike ızgarası (betik) | Gerçek 0 km, 10 km sayılır | Olası (derinliğe bağlı bileşenlerde) |
| Ana harita derinlik süzgeci (2007–2008) | `null` süzgeçten geçer (bilinmiyor = dahil); 0 ise "0 km" olarak elenir | Olay seçimi |
| Bölge tarihsel süzgeci (10093/10100) | `null >= x` JS'de 0 gibi davranır; 0 ile aynı sonuç | Fark yok, ama ana haritayla **tutarsız** |
| Derinlik renk modu (2078) | `null` → gri "bilinmiyor"; 0 → sarı (0–40 km) | Görsel |
| Açılır pencereler, olay listesi (9233), CSV (12251) | `null` → "bilinmiyor" / "—" / boş; 0 → "0 km" | Görsel / dışa aktarım |
| Kagan derin olay ayrımı (7563) | İkisi de dahil | Fark yok |
| GK74 | Derinlik kullanmıyor | Fark yok |

**`null` tutulursa hata verecek yerler (aynı düzeltmede korunmalı):** `e.dep.toFixed(…)` çağrıları:
- 8757 (WebSocket açılır pencere)
- 10505 (SCEDC)
- 10611 (canlı EMSC/USGS)
- 10698 (AFAD)
- 10748, 10763
- 14462 (konum arama)

## 4. Mevcut ve düzeltilmiş sonuçların karşılaştırması

**A) Yalnız tarayıcı düzeltmesi (`|| 0` → `null` koruma):**
- Bugünkü veride **hiçbir grafik ya da istatistik değişmez.**
- Gerekçe: Sitenin kullandığı veri dosyalarında `null` derinlik yok. Canlı EMSC (0/81 786) ve canlı USGS (0/17 015) kaynaklarında da boş derinlik yok.
- Düzeltme bugün **önleyici** niteliktedir: ileride boş derinlik gelirse 0 km'ye dönüşmesini engeller.

**B) Veri üretim düzeltmesi** (10,0/0,0 → `None`, ardından `eq_historical.json` yeniden üretimi; `data/` değişir):

| Etki | Üst sınır | Not |
|---|---|---|
| Derinliği "bilinmiyor" olacak ISC olayı | ≤ 1 245 / 7 404 (%16,8) | Gerçek sayı ISC ham verisiyle ölçülmeli |
| Site içi Ms → Mw dönüşümü atlanacak ISC Ms olayı | ≤ 26 / 482 Ms (ISC olaylarının ≤ %0,35'i) | Bunların Mw değeri dönüştürülmemiş Ms'ye döner; Mc/b'ye etkisi küçük olmalı, ama ölçülmedi |
| EMSC kısmı | **0 olay** | Ham veride boş derinlik yok |
| Reasenberg küme üyeliği | Ölçülmedi | Yeniden çalıştırma gerekir |
| Derinlik 2.0.0 | ISC 1965–1997 grubundaki 10 km kararı (şu an olası sabit, F = 5,04) değişebilir | Doldurulmuş olaylar "eksik" sınıfına geçer |

Yeniden üretim yapılmadığı için B'deki değerler üst sınırdır, gerçek fark değildir.

## 5. Önerilen düzeltme ve olası yan etkiler (onay gerekir)

**PR-1: Tarayıcı tutarlılığı** (yalnız `index.html`; `data/` değişmez; bugünkü sonuçlar değişmez)
1. Yedi ayrıştırıcıda derinlik `Number.isFinite(x) ? x : null` olarak alınır. Gerçek 0 korunur; `NaN` ve boş değer `null` olur.
2. Bütün `e.dep.toFixed` gösterimleri `null` için "bilinmiyor" yazan tek bir yardımcıdan geçer. Aksi hâlde `TypeError` çıkar.
3. Derinlik süzgecinde `null` davranışı tek kurala bağlanır. **Karar gerekir:**
   - (a) ana haritadaki gibi "bilinmiyor = dahil";
   - (b) süzgeç etkinken hariç tutup sayısını durum satırında göstermek.
   Bugün ana harita (a)'yı, bölge tarihsel süzgeci (b)'yi uyguluyor.
4. Ms → Mw koşulu değişmez. `null` derinlikli Ms olayının dönüştürülmemesi bilinçli bir sınırlamadır ve belgelenir.
5. Test: mevcut fikstürlerle b(t), M–t, istatistik, Benioff değerlerinin birebir aynı kaldığı ve yapay boş derinlikli olaylarda hata çıkmadığı gösterilir.

**PR-2: Veri üretimi** (ayrı onay; betikler ve `data/` yeniden üretimi)
1. `fetch_combined_catalog.py`, `fetch_historical.py`, `eq_fetch_turkey.py` ve tahmin betiklerinde boş derinlik `None` olarak yazılır.
2. `build_hazard_grid.py`'de `or 10.0` yerine `is None` kontrolü kullanılır; gerçek 0 km korunur.
3. `decluster_reasenberg.py`'de `None` derinlik için açık bir kural belirlenir: ya 2B uzaklık ya da olayın kümelemeden dışlanması. Bilimsel karar gerekir.
4. Yeniden üretimden önce ISC ham verisiyle gerçek boş derinlik sayısı ölçülür. Ardından Mc/b, Reasenberg ve derinlik 2.0.0 sonuçları önce/sonra karşılaştırılır.

**Olası yan etkiler:**
- PR-1: `null` göstermeyen bir kod yolu atlanırsa çalışma zamanı hatası çıkabilir; test kapsamı bunu yakalamalı.
- PR-2: `eq_historical.json` değişir; bu dosyaya bağlı türetilmiş veriler (b ızgaraları, Reasenberg, tahmin testleri) yeniden üretilmelidir. Sonuçlar küçük ama ölçülebilir biçimde kayabilir; bu yüzden önce/sonra raporu gereklidir.

**Sınırlılıklar:**
- ISC ham verisi ölçülemedi; 1 245 bir üst sınırdır.
- EMSC WebSocket ve AFAD canlı API'sinde boş derinlik sıklığı ayrıca ölçülmedi. Bu kaynaklardan üretilen veri dosyalarında `null` yok, ama üretim betiği 0,0 yazdığı için ham durum bu dosyalardan anlaşılamaz.
