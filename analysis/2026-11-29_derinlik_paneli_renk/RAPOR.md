# Derinlik–zaman paneli: renk ölçeği ve nokta görünürlüğü

Tarih: 2026-11-29. Taban: origin/main `9869da8` (site kodu `65ed391` ile aynı).

**Kullanıcı bildirimi (22:08):** "derinlik haritası belli olmuyor… çok şansız renkler değil mi".

**Kullanıcı kararı:** B seçeneği. Plasma, alt ucu kırpılmış; saydamlık 0,85; r 1,9. M ≥ 5 noktalarındaki ince açık kenar korunur.

## Ölçülen neden (canlı site, gerçek EMSC verisi: Adıyaman–Malatya 2023, N = 1 092)

- **Zemin rengi:** Panel zemini `#111111`.
- **Eski ölçeğin alt ucu:** viridis `#440154`; zeminle kontrastı **1,24:1**. Grafik öğeleri için alt sınır 3:1.
- **Büyüklük dağılımı:**
  - Büyüklük medyanı M 3,4. Bu, 3,0–6,0 ölçeğinin en koyu %13'üne düşüyor; yani olayların çoğu en koyu renklerle çiziliyordu.
  - Saydamlık 0,58 ve r 1,5 görünürlüğü daha da azaltıyordu.

## Değişiklik (yalnız görünüm)

| | Önce | Sonra |
|---|---|---|
| Renk ölçeği | viridis (tam) | plasma, u = 0,35–1,0 (`#b52f8c` → `#f0f921`) |
| En küçük M kontrastı (zemin #111) | 1,24:1 | 3,37:1 |
| En büyük M kontrastı | 14,96:1 | 16,43:1 |
| Nokta saydamlığı (M < 5) | 0,58 | 0,85 |
| Nokta yarıçapı (M < 5) | 1,5 | 1,9 |
| M ≥ 5 işaretçisi | r 2,6, açık kenar | değişmedi |

- **Ölçek özellikleri:** Doğrusal büyüklük–renk eşlemesi, ölçek aralığı (listedeki en küçük–en büyük M), renk çubuğu ve not metni aynı mantıkla korunur; not metni "plasma (alt ucu kırpılmış)" olarak güncellendi.
- **Plasma'nın niteliği:** Viridis ailesindendir; algısal olarak düzgün ve renk körlüğüne uygundur.
- **Değişkenin adı:** `DT_VIRIDIS` → `DT_PALET`.

## Regresyon (`scripts/tarayici/derinlik_zaman_regresyon.js`; origin/main ile bu dal)

**Sonuç: 10/10.** 5 senaryo × masaüstü/mobil (Marmara, Adıyaman, İzmit-doğu, Adıyaman-eksik derinlik, canlı EMSC).
- **Hesaplar:** b(t), G-R, Benioff, M–t SVG ve harita örneklemi; panel kapalıyken de açıkken de main ile birebir aynı.
- **Hizalama ve çizim:** M–t ile hiza farkı 0 px; M ≥ 5 eksiği 0; etiket çakışması ve taşma 0; sayfa hatası 0.
- **Renk uçları:** `#b52f8c` / `#f0f921` (beklenen).

## Görüntüler

- `goruntu/canli_veri_renk_karsilastirma.png`: Canlı sitede gerçek EMSC verisiyle mevcut, A ve B seçenekleri. Yalnız tarayıcı sekmesinde denendi; site değişmedi.
- `goruntu/sonra_adiyaman_masaustu.png` ve `goruntu/sonra_adiyaman_mobil.png`: Bu dalın çizimi.

## Ek ince ayar: renk çubuğu (kullanıcı önerisi, 22:16)

**Öneri:** "7.8" etiketinin sağ kenar boşluğu artırılsın.

**Ölçüm:** Etiket taşmıyor. Çubuğun sağ ucu x = 597; panel genişliği 660 (\`PAD_R\` 14). Görülen bulanıklığın nedenleri:
- etiketlerin soluk (\`#888\`) ve küçük (8 px) olması;
- çubuğun 40 ayrı dikdörtgenden oluşması ve aralarında dikiş çizgileri görünmesi.

**Değişiklik:**
- Çubuk tek doğrusal gradyan oldu (\`dtCbarGrad\`). Duraklar \`DT_PALET\` ile aynı; renk ara değerlemesi \`dtRenk\` ile aynı (doğrusal RGB).
- Ölçek etiketleri \`#b8c4d0\` rengine ve 9 px boyutuna getirildi.

**Konum:** Etiketlerin konumu değişmedi; aşağı kaydırılsaydı 0 km'deki M ≥ 5 işaretçileriyle çakışabilirdi.

**Görüntüler:** \`goruntu/renk_cubugu_once.png\`, \`goruntu/renk_cubugu_sonra.png\` (4× büyütme). Regresyon yeniden çalıştırıldı: 10/10.

## SHA-256

| Dosya | SHA-256 |
|---|---|
| `index.html` (önce, origin/main) | `39834bea46bdb1f831a8dce28a9a8cb5fcbc2e903f6e56ea446d987357632b80` |
| `index.html` (sonra) | `ebaf363c3dd82bd60f5969e0a5481268f328a337e3b2442c6f7a2b6dff724f21` |
| `scripts/tarayici/derinlik_zaman_regresyon.js` | `556c0da33bdc42f5f2a3c4a203c75b3d16c21bd8a49b4ee08f529c3a8c2bd61d` |
| `derinlik_zaman_rapor.json` | `40712fc64ea5cbd926c039c6c1c24c5502a204387486130a47d2adaa7c36d555` |
| `goruntu/canli_veri_renk_karsilastirma.png` | `23c7432369c2728498bf15aa8147d89970c41fcb5e98661d056698ff19d38b80` |
| `goruntu/sonra_adiyaman_masaustu.png` | `b1b3af9cf3bcf429d5f6f418c15964ebc7701fa10315afa5c3a202da10b1a127` |
| `goruntu/sonra_adiyaman_mobil.png` | `3331df2cc6b2fd0e5cf5ec88bb05ba7f149bdffeba740195d1339b52208afbd8` |
| `goruntu/renk_cubugu_once.png` | `70143b4cb0d03aa20258c7aaad8061336c2eb13b92948de9e8780fb44284819b` |
| `goruntu/renk_cubugu_sonra.png` | `4397b494b97e60d2b252c53ba2908b2a3158cebbfc00f112e0543b322cafe25d` |
