# PR #67 (poster yerleşimi) ve #68 (baskı PDF'i): birleştirme ve canlı doğrulama

Tarih: 2026-11-30 (İstanbul ~01:20–01:40). Onaylar: #67 "Onaylıyorum" (01:19); #68 "Onaylıyorum" (01:29).

## Birleştirme öncesi koşullar

| | #67 | #68 |
|---|---|---|
| CI | 8/8 | 8/8 |
| Dal güncel main'i içeriyor | evet | evet (main `e2a3019`) |
| Test edilen kod = PR kodu | evet | evet (`cmp`) |
| Koşula özgü kontrol | Veri ve Yöntem eksiksiz (4/4 madde, main ile aynı); Şekil 1–3 görsel kontrol; baskı ölçüsü 8/8; derinlik paneli 10/10 | SSA, AGU ve özel ölçü PDF'leri geçti; sayfa ölçüleri doğru; PDF görüntüsü = 8K PNG (piksel); PNG = main (piksel) |
| Birleştirme | `e2a3019` | `73b9ff0` |
| GitHub Pages | başarılı | başarılı |

## Canlı doğrulama (https://aliosmanoncel.github.io/EQ-LiveTurkiye/, kullanıcının Chrome'u)

**Koşullar:**
- **Veri:** Gerçek USGS verisi; Güney Kaliforniya, 2010–2026, M ≥ 1,5, N = 1 453.
- **İndirme yok:** Poster ve PDF'ler indirilmeden sekme içinde yakalandı.
- **Ayarlar korundu:** Kullanıcının poster ayarları (`eqlivePoster`, `eqlivePosterBaglam`, `eqlivePosterEski`) önceden kopyalandı ve sonunda geri yazıldı. Üçü de "özgün hâlinde" doğrulandı.

### #67 (yerleşim)

- **Tam düzen** ("akademik" ön ayar; Veri ve Yöntem açık):
  - Veri ve Yöntem metni eksiksiz.
  - Şekil 3 şerit başlığı yıl etiketleriyle çakışmıyor.
  - Lejant çerçeveli ve tam; atıf satırı zeminli ve alt çerçeveden uzak.
  - Şekil 1 altyazısının son 2 sözcüğü 12 px'te "…" ile kısaltıldı (1. sütunda yer yok) ve poster notu bunu bildiriyor.
- **Veri ve Yöntem kapalı (kullanıcının poster düzeni):** Şekil 1 15 px'te tam, Şekil 2 ve 4 16 px'te tam; uyarı yalnız "Şekil 1 altyazısı 15 px'e küçültülerek sığdırıldı".
- **Görüntüler:**
  - `goruntu/pr67_canli_poster_tam_duzen.jpg`
  - `goruntu/pr67_canli_poster_yontemsiz.jpg`
  - `goruntu/pr67_canli_sekil3_serit.png`
  - `goruntu/pr67_canli_sekil1_harita.png`

### #68 (baskı PDF'i)

- **"📄 Baskı PDF" düğmesi:** Mevcut.
- **Üretilen dosyalar:**
  - 8K PNG (AGU, 5,07 MB);
  - AGU PDF (2,78 MB);
  - SSA PDF (2,78 MB).
- **PDF'lerin tarayıcı içinde denetimi:**

| | AGU | SSA |
|---|---|---|
| Başlık / %%EOF | %PDF-1.4 / var | %PDF-1.4 / var |
| startxref → xref; nesne konumları | doğru; doğru | doğru; doğru |
| Sayfa ölçüsü (MediaBox) | 180,00 × 101,25 cm | 202,07 × 113,67 cm |
| Gömülü görüntü | 7680 × 4320 RGB, Flate | 7680 × 4320 RGB, Flate |
| Açılan bayt sayısı = 7680·4320·3 | evet | evet |
| Görüntü SHA-256 = 8K PNG'nin RGB SHA-256'sı | **evet** (kayıpsız) | **evet** |
| ppi | 108 | 97 |

- **8K PNG:** pHYs 179,99 cm, 108 dpi (#65 davranışı korunuyor).
- **Chrome PDF görüntüleyicisi:** PDF'i tek sayfa olarak açtı; belge başlığı "Guney Kaliforniya - EQ-Live poster" (`goruntu/pr68_canli_pdf_ssa_chrome.jpg`).

**Sonuç:** Doğrulama başarısızlığı yok.

## Kullanıcının teknik notu (açık iş)

- **Şekil içi küçük etiketler:** 97–108 ppi'de, gerçek baskı ölçüsünde ayrıca ölçülmeli. Gövde metninin en küçüğü (12 px) baskıda ≈ 32–36 pt'dir; şekil içi etiketler ölçülmedi.
- **Renk uzayı:** CMYK / PDF-X gereksinimi matbaanın teknik şartnamesine göre belirlenecek.

## SHA-256

| Dosya | SHA-256 |
|---|---|
| `index.html` (main `73b9ff0`) | `7efac939a43c1e7c2cb503cda464890bca33ef4a3645f663a778111217237a10` |
| `goruntu/pr67_canli_poster_tam_duzen.jpg` | `f79df98c9d98ea95285a6016ef0db8829b80e53532056d2f8cecacd1b707838d` |
| `goruntu/pr67_canli_poster_yontemsiz.jpg` | `0f13335c803038f3fd4359adc8360f27cffaf194d69dd842add33acb4540f582` |
| `goruntu/pr67_canli_sekil1_harita.png` | `856c57607646e5efeba34f2d4146224a80ce25fa8b08cd04131ae28a2f41efde` |
| `goruntu/pr67_canli_sekil3_serit.png` | `bdc68d1f37b36a3dc5d8c4d72e8938612c1ed1a58a2d153ecd83b4336bb4909f` |
| `goruntu/pr68_canli_pdf_ssa_chrome.jpg` | `a9afdd5ce9484f2a89f906a197e6caccade6e1bc727b879309aa3ff8b7adf794` |
