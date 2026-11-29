# Eksik derinlik (`|| 0`) — etki analizi ve veri hattı düzeltmesi

Tarih: 2026-11-29. Taban: origin/main `70ddcf5`.

Kapsam: site (`index.html`, PR #51 sonrası denetim) ve veri hattı (`scripts/eq_fetch_turkey.py`).

İlke: `depth = 0` geçerli bir bildirimdir; `null` ise bilinmeyen derinliktir. İkisi aynı kabul edilmez.

## 1. Eksik derinlikli olayların sayısı ve oranı

| Kaynak | n | Eksik (null) | Tam 0 km | Not |
|---|---|---|---|---|
| `data/eq_historical.json` (EMSC + ISC) | 88 333 | 0 | 482 (%0,55) | |
| `data/eq_marmara_catalog.json` | 25 206 | 0 | 23 (%0,09) | |
| `data/iscgem_global.json` | 74 159 | 0 | 10 (%0,01) | |
| `data/eq_month.json` (EMSC akışı) | 1 034 | 0 | 76 (%7,35) | |
| `data/eq_week.json`, `eq_daily.json`, `eq_recent.json` | 138–800 | 0 | %4,4–4,6 | |
| AFAD ve USGS akış dosyaları | 2–2 000 | 0 | %0–0,6 | |
| `data/eshm20_turkey_historical.json` | 12 053 | 1 102 (%9,1; 1003–2014) | 0 | Sitede kullanılmıyor; büyüklükler Mw |
| **Ham EMSC akışı, son 30 gün (M ≥ 2,5)** | 1 019 | **0** | 77 (%7,6) | 2026-11-29 canlı ölçüm |
| **Ham EMSC akışı, son 7 gün (M ≥ 1,5)** | 795 | **0** | 37 (%4,7) | 2026-11-29 canlı ölçüm |

**Akış dosyalarındaki tam 0 km kayıtları:**
- Bunlar eksik derinliğin dönüştürülmesinden gelmiyor; EMSC ham yanıtında açıkça `0.0` olarak bildiriliyor.
- 30 günlük örnekte katkı veren ajanslar: KIS 39, EMSC 16, IGN 6, THE 5, PDA 4 ve diğerleri.
- Bu değerler korunur. Derinlik kalitesi 2.0.0, tam 0 km'yi ayrı bir sınıf olarak (`sifir_belirsiz`) gösterir.

**AFAD API'si:** Tarayıcıdan erişilemedi (CORS). Depodaki AFAD dosyalarında eksik derinlik yok.

## 2. `|| 0` kullanılan yerler

**Site (`index.html`):** #51 (adf5b6a) ile bütün açık `|| 0` derinlik dönüşümleri kaldırıldı:
- `depNum`, `depTxt` ve `depSuzgec` eklendi.
- EMSC metin, GeoJSON, KOERI/WS, AFAD, SCEDC, tarihsel ve HK ayrıştırıcıları güncellendi.

`70ddcf5` üzerindeki denetimde açık bir `|| 0` derinlik dönüşümü kalmadı. Korumasız `e.dep.toFixed` çağrısı da yok (2293–2294. satırlar `e.dep==null` ile korunuyor).

**Veri hattı (bu PR'dan önce):** `scripts/eq_fetch_turkey.py`, `eq-update` iş akışında her saat çalışır ve `eq_hour`/`daily`/`week`/`month`/`annual` (EMSC, AFAD, USGS) dosyalarını üretir.
- **105. satır:** `'dep': float(c[4]) if c[4] else 0.0`. Boş derinlik 0.0 yazılıyordu. Boşluk, `nan` veya `inf` değerinde `float` hata verip olay atılıyordu.
- **143. satır:** `'dep': float(e.get('depth', 0))`. AFAD `depth: null` gönderirse `TypeError` oluşuyor ve olay **sessizce atılıyordu**.

**Diğer betikler:**
- `build_marmara_test.py` ve `build_forecast_test.py`: `e.get('dep', 0)`. Yalnızca anahtar hiç yoksa 0 yazıyor. Girdi dosyalarında anahtar her zaman var; değiştirilmedi.

## 3. Etkilenen grafik ve istatistikler

**Site, #51 sonrası:**
- **Derinlik süzgeci:** Süzgeç etkinse bilinmeyen derinlik hariç tutulur ve sayısı durum satırında gösterilir. Kapalıysa hiçbir olay derinlik nedeniyle elenmez.
- **Gösterim:** Açılır pencerelerde, olay listesinde ve CSV'de bilinmeyen derinlik "bilinmiyor" ya da boş görünür.
- **Derinliğe göre renklendirme:** Bilinmeyen derinlik nötr gri.
- **Ms → Mw dönüşümü:** Yalnızca derinliği bilinen sığ olaylara uygulanıyor (`Number.isFinite(dep)`, h < 70 km ya da ≤ 60 km). Eskiden eksik derinlik 0 olduğu için bu olaylar dönüştürülüyordu; şimdi dönüştürülmüyor. **Bugünkü verilerde etkilenen olay sayısı 0'dır:** sitede kullanılan hiçbir veri dosyasında eksik derinlik yok ve ham EMSC akışında da yok. Teorik risk olarak kayda geçirildi.
- **Kagan (dizi) süzgeci:** Bilinmeyen derinlik "derin" sayılmıyor, eskiden olduğu gibi tutuluyor. Sonuç değişmez.
- **Etkilenmeyenler:** Mc, b(t), G-R ve Benioff derinlik kullanmaz.

**Veri hattı:**
- `build_hazard_grid.py` derinliği `e.get('dep', 10.0) or 10.0` ile okur. Hem `None` hem 0 burada 10 km'ye düşer; düzeltme sonrası ızgara çıktısı **aynı** kalır.

## 4. Mevcut ve düzeltilmiş sonuçların karşılaştırması

| Girdi | Eski | Yeni |
|---|---|---|
| EMSC/USGS/KOERI boş derinlik `''` | 0.0 | null (olay korunur) |
| Boşluk, `nan`, `inf` | **olay atılır** | null (olay korunur) |
| `'0.0'` (gerçek bildirim) | 0.0 | 0.0 |
| `'10.5'` | 10.5 | 10.5 |
| AFAD `depth` yok | 0.0 | null |
| AFAD `depth: null` veya `''` | **olay atılır** | null (olay korunur) |
| `mw` alanı | değişmez | değişmez (yalnızca doğal Mw türleri) |

**Bugünkü veride:** Ham akışta eksik derinlik olmadığı için üretilen dosyaların içeriği değişmez. Düzeltme, gelecekteki eksik derinlik kayıtlarının yanlış olarak 0 km yazılmasını ya da kaybolmasını önler.

**Test:** `scripts/derinlik_tests/test_eq_fetch_derinlik.py` (ağ kullanmaz).
- Yeni kod: 18/18.
- Eski kod: 8 test başarısız (boş, boşluk, nan, inf, AFAD eksik/null/boş, JSON null). Bu, hataların gerçek olduğunu gösterir.

## 5. Önerilen düzeltme ve olası yan etkiler

**Düzeltme:** `dep_num(v)` eklendi; sitedeki `depNum` ile aynı kural. Sonlu sayı → float; boş, None, NaN veya ±inf → None. FDSN ve AFAD ayrıştırıcıları bunu kullanıyor.

**Yan etkiler:**
- **(a)** JSON çıktısında `dep: null` görülebilir. Site bunu #51'den beri `depNum` ile null olarak işliyor; `build_hazard_grid.py` 10 km'ye düşürüyor. Başka Python tüketicisi yok.
- **(b)** Daha önce atılan bozuk derinlikli olaylar artık dosyaya girer, derinlikleri null olur. Bu, olay sayısını artırabilir. Bugünkü ham akışta böyle bir olay yok.
- **(c)** `mw` hesabı değişmez.

## SHA-256

| Dosya | SHA-256 |
|---|---|
| `scripts/eq_fetch_turkey.py` (önce, origin/main) | `084a11fbf92bda8b9df41f715cc343b8d7bceb210fa84485e10388a613bb5a0a` |
| `scripts/eq_fetch_turkey.py` (sonra) | `be91e785b964b7f9a7d1b1e0632560cd776176f53a9c73a6e7ac494df60b9a5c` |
| `scripts/derinlik_tests/test_eq_fetch_derinlik.py` | `2f086143fbc0c4ca1f152dabc05a13cfd30345bb85cf6fd87ec34edf7bc7b777` |
