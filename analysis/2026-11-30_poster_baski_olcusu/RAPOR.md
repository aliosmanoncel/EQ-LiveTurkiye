# Poster baskı ölçüsü: SSA / AGU / kendi ölçüm

Tarih: 2026-11-30. Taban: origin/main `9869da8` (site kodu `65ed391`).

**Kullanıcı kararı:** "Baskı ölçüsü seçimi". Düzen 16:9 kalır; seçilen panoya sığan baskı ölçüsü hesaplanır ve PNG'ye fiziksel ölçü yazılır. Bu karar, 18 Ekim'deki "poster boyutunu değiştirmeyelim; 16:9 iki panoya da sığıyor" kararıyla uyumludur.

## Pano ölçüleri (kaynak)

| Seçenek | Ölçü | Kaynak |
|---|---|---|
| SSA | pano kullanılabilir alanı 91″ G × 44,75″ Y = 231,1 × 113,7 cm | SSA Annual Meeting 2026 (ve 2023–2025) "Presenter Information" |
| AGU | en büyük poster 1,8 m G × 1,2 m Y (6′ × 4′), 1 inç kenar payı önerilir | AGU Fall Meeting 2019 sunucu yönergesi (bulunabilen en güncel resmî sayfa; AGU25 sayfasına erişilemedi) |
| Kendi ölçüm | kullanıcının girdiği G × Y cm (20–500 cm) | — |

## Davranış

- **Seçim:** Arayüzdeki dışa aktarma satırının altına "🖨 baskı ölçüsü" seçimi eklendi. Varsayılan "yalnız piksel" (önceki davranış); seçim tarayıcıda saklanır.
- **Sığdırma:** 16:9 poster seçilen alana en büyük hâliyle sığdırılır:
  - SSA: 202,1 × 113,7 cm (yanlarda toplam 29,1 cm boş);
  - AGU: 180,0 × 101,3 cm (üstte ve altta toplam 18,8 cm boş).
- **Not satırı:** Baskı ölçüsü, boşluk, iki çıktının dpi değerleri ve en küçük yazının punto karşılığı gösterilir. Örnek (AGU): Baskı 8K ≈ 108 dpi, Poster 4K ≈ 54 dpi, en küçük yazı (12 px) ≈ 32 pt.
- **PNG'ye yazılan ölçü:** PNG'ye `pHYs` parçası yazılır (piksel/metre; IHDR'den hemen sonra, IDAT'tan önce). Matbaa ve görüntü programları bu ölçüyü okur.
- **Değişmeyenler:** Görüntü verisine dokunulmaz.
- **Dosya adı:** Seçime göre ek alır, ör. "…-AGU-180x101cm-….png".
- **Geçersiz özel ölçü:** Uyarı gösterilir; PNG'ye ölçü yazılmaz.

## Regresyon

Test betiği `scripts/tarayici/poster_baski_olcusu_regresyon.js`, denetim betiği `scripts/tarayici/poster_baski_olcusu_denetim.py`. Gerçek posterler indirildi; her poster ayrı sayfada üretildi. **Hata sayısı 0.**

| Çıktı | dpi (pHYs) | Fiziksel ölçü | Beklenen | Piksel verisi |
|---|---|---|---|---|
| main 1× | — | — | — | (referans) |
| yalnız piksel 1× | — | pHYs yok | pHYs yok | main ile birebir |
| SSA 1× | 24,1 | 202,11 × 113,68 cm | 202,07 × 113,67 | aynı |
| AGU 1× | 27,1 | 179,94 × 101,22 cm | 180 × 101,25 | aynı |
| Özel 150 × 100 | 32,5 | 150,00 × 84,38 cm | 150 × 84,375 | aynı |
| Özel 100 × 150 (dikey pano) | 48,8 | 100,00 × 56,25 cm | 100 × 56,25 | aynı |
| Özel 5 × 100 (geçersiz) | — | pHYs yok + uyarı | pHYs yok | aynı |
| AGU 8K | 108,4 | 179,99 × 101,24 cm | 180 × 101,25 | (8K) |

- **PNG denetimi:** Bütün PNG'lerin CRC'si geçerli; pHYs IDAT'tan önce.
- **Sayfa hatası:** 0 (main ve bu dal).
- **Yuvarlama:** pHYs tamsayı piksel/metre olduğu için 1× çıktıda yaklaşık 0,05 cm yuvarlama olur; 8K'da 0,01 cm.

## Sınırlılıklar

- **Düzen:** 16:9 korunduğundan pano tam dolmaz (kullanıcı kararı). Oranına göre yeniden yerleşim ayrı ve büyük bir iştir.
- **Çözünürlük:** Baskı için "Baskı 8K" çıktısı önerilir (≈ 97–108 dpi). 1× ve 4K çıktılara da ölçü yazılır, ancak dpi'leri düşüktür.

## SHA-256

| Dosya | SHA-256 |
|---|---|
| `index.html` (önce, origin/main) | `39834bea46bdb1f831a8dce28a9a8cb5fcbc2e903f6e56ea446d987357632b80` |
| `index.html` (sonra) | `7cfc92e6b7b52c5c639d1d8b9bff2579d9e99cca682c7022217f45d324598bd9` |
| `scripts/tarayici/poster_baski_olcusu_regresyon.js` | `5d091625eaf01682103262ab98f0662fd4501ab6722026348e36f4b91e6c4490` |
| `scripts/tarayici/poster_baski_olcusu_denetim.py` | `abf224173e27904a0dab765cf186c0dfd767064a74e3834b0585c5d3704a4f6c` |
| `poster_baski_rapor.json` | `e2f3a64098c347a41daf0d7a9451dab782ff00fb0074176e026ceffa53468441` |
| `poster_baski_denetim.json` | `cc4980d3277d738ba36ae44b1603f316e73a22424fb7b54e19f3055d54d46837` |
