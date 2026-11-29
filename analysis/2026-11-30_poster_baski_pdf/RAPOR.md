# Görüntü tabanlı baskı PDF'i (SSA / AGU / kendi ölçüm)

Tarih: 2026-11-30. Taban: origin/main `e2a3019`.

**Kullanıcı kararı (01:19):** Görüntü tabanlı PDF şimdi geliştirilecek. Koşullar:
- SSA ve AGU fiziksel pano ölçüleri kullanılacak;
- 8K poster görüntüsü PDF'e yerleştirilecek;
- sayfa ölçüsü doğru olacak;
- PNG ve 16:9 tasarım korunacak;
- baskıya uygunluk kontrol edilecek.

**Kapsam dışı (sonraki aşamalar):** Gerçek ölçülü PPTX ve düzenlenebilir vektörel PPTX.

## Davranış

- **Düğme:** Dışa aktarma satırına "📄 Baskı PDF'i" eklendi. 8K (7680 × 4320) poster çizilir ve tek sayfalık bir PDF'e yerleştirilir.
- **Sayfa ölçüsü:** "🖨 baskı ölçüsü" seçimiyle belirlenir (#65): SSA 202,07 × 113,67 cm; AGU 180,00 × 101,25 cm; kendi ölçüm (16:9'a sığdırılmış).
- **Seçim yoksa:** Uyarı verilir ve PDF üretilmez.
- **Kayıpsız gömme:** Görüntü RGB 8 bit olarak FlateDecode ile gömülür; JPEG kullanılmaz.
  - Sıkıştırma tarayıcının yerleşik `CompressionStream('deflate')` akışıyla, 256 satırlık şeritler hâlinde yapılır; 8K'da bellek tepesi düşük kalır.
  - Dış kütüphane yoktur.
- **PDF yapısı:** PDF 1.4.
  - MediaBox ve TrimBox sayfa ölçüsüdür. Sayfa en çok 500 cm'dir (≈ 197 inç); PDF'in 200 inçlik sayfa sınırının içinde kalır.
  - Bilgi alanında başlık, baskı ölçüsü, piksel boyutu ve dpi yazılıdır.
- **Değişmeyenler:** PNG yolu, 16:9 tasarım, hesaplar, baskı ölçüsü seçenekleri ve derinlik renkleri. 8K PNG main ile piksel düzeyinde aynıdır.

## Doğrulama

Test betiği `scripts/tarayici/poster_pdf_regresyon.js`, denetim betiği `scripts/tarayici/poster_pdf_denetim.py`. Gerçek dosyalar indirildi. **Hata sayısı 0.**

| Çıktı | qpdf --check | Sayfa (pdfinfo) | Görüntü (pdfimages) | ppi | PDF görüntüsü = 8K PNG |
|---|---|---|---|---|---|
| AGU | hatasız | 180,00 × 101,25 cm, 1 sayfa, PDF 1.4 | 7680 × 4320 RGB 8 bit, Flate | 108 | evet (piksel düzeyinde) |
| SSA | hatasız | 202,07 × 113,67 cm | aynı | 97 | evet |
| Özel 150 × 100 | hatasız | 150,00 × 84,37 cm | aynı | 130 | evet |
| Ölçü seçilmemiş | — | dosya üretilmedi; uyarı gösterildi | — | — | — |

- **Ek denetimler:**
  - 8K PNG main ile piksel düzeyinde aynı; sayfa hatası 0.
  - PDF boyutu ≈ 2,6 MB. 8K PNG'den (4,4 MB) küçük olması daha güçlü sıkıştırmadandır; görüntü kayıpsızdır (pdfimages ile çıkarılan görüntü 8K PNG ile aynı).
  - Bir üretim yaklaşık 1–1,6 saniye sürdü (başsız Chromium).
- **Önizleme:** `goruntu/pdf_onizleme_ssa_pdftoppm.png` (pdftoppm, 10 dpi).

## Baskıya uygunluk ve sınırlılıklar

- **Ölçü, çözünürlük ve gömme:** Sayfa ölçüsü pano ölçüsüne eşittir. Çözünürlük ≈ 97–108 ppi'dir; büyük format posterlerde 1–2 m okuma mesafesi için yaygın kabul edilen aralıktadır. Görüntü kayıpsızdır, yazı tipi gerektirmez.
- **Renk uzayı:** RGB'dir (sRGB tuval). Bazı matbaalar CMYK ya da PDF/X ister; bu PDF, PDF/X uyumlu olarak **belgelenmemiştir**. Matbaa genellikle dönüştürür; isterse ayrıca ele alınır.
- **Metin ve grafikler:** Bu bir görüntü PDF'idir; metin seçilemez ve düzenlenemez. Vektör PDF ve PPTX sonraki aşamalardır.
- **Tarayıcı desteği:** `CompressionStream` gerekir: güncel Chrome, Edge, Firefox ya da Safari. Yoksa açık bir hata iletisi verilir.

## SHA-256

| Dosya | SHA-256 |
|---|---|
| `index.html` (önce, origin/main) | `667ba2534c24086c30421b182eddb39dbd8e7c0869a0a91c00d8c73cef273b86` |
| `index.html` (sonra) | `7efac939a43c1e7c2cb503cda464890bca33ef4a3645f663a778111217237a10` |
| `scripts/tarayici/poster_pdf_regresyon.js` | `fb45eaa8f9f2459d598e4102eda75ed44e7eb6625e6c95a07c595b50bb3e70dd` |
| `scripts/tarayici/poster_pdf_denetim.py` | `babd4cb6b4f1e8377e58cd26718b341b874a294fe28607b65471589ed8ecb176` |
| `poster_pdf_rapor.json` | `8ac4a3b3028fa1d8c895d5ff7549f531e50f114d10034454959d74c51e820488` |
| `poster_pdf_denetim.json` | `5ac6c0d9be552d8221c8832e8f7d62115efb9d8473ccbd1464ba6b45fff5620e` |
| `goruntu/pdf_onizleme_ssa_pdftoppm.png` | `86abdebfa24c5f836db41d9a7da990f28b07792ab4bc5d3ae51b5fe7e76a76fd` |
| test PDF'i (AGU; depoda değil) | `3436ecf424f78344ddf02dbd63e0ecfc27bbb020b4d4bb82c19736d44881d947` |
