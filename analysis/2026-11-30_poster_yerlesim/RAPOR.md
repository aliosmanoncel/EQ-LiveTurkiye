# Poster yerleşim düzeltmeleri: altyazı taşması, Şekil 3 şerit başlığı, Şekil 1 lejantı ve atıf satırı

Tarih: 2026-11-30. Taban: origin/main `ab64a10` (site kodu `8465556`). Kullanıcı isteği (01:00), üç düzeltme. Koşullar:
- 16:9 düzen bütünlüğü korunur.
- Baskı ölçüsü seçenekleri ve derinlik renkleri etkilenmez.
- Hesaplar değişmez.

## 1. Uzun şekil altyazıları

**Sorun:** Altyazı payları sabitti: Şekil 1 için 46 px, Şekil 2 için 50 px, yani 16 px'te 2–2,5 satır. Taşan satırlar sessizce kesiliyordu. Bu yalnız elle girilen altyazıda değil, otomatik Şekil 1 altyazısında da oluyordu ("… en büyük olay (M4,8," diye kesiliyordu).

**Düzeltme (sırayla):**
1. **Sığan altyazı:** 16 px'te sığıyorsa hiçbir şey değişmez; pay ve çizim eskisiyle aynıdır.
2. **Payı büyütme:** Pay 14 px'lik metne yetecek kadar büyütülür (en çok 130 px). Yer yalnız haritanın küçültülebilir payından alınır:
   - Veri ve Yöntem'in puntosu ve taşması eski hesaptan kötü olamaz;
   - harita en çok min(eski yükseklik, 120 px)'e iner.

   Bu koşul sağlanmazsa pay %75 / %50 / %25 denenir, sonra eski paya dönülür. Bunun için 1. sütun hesabı işleve dönüştürüldü (`yerlesim(c1, c2)`); c1 = 46, c2 = 50 eski hesapla birebir aynıdır.
3. **Küçültme:** Altyazı 16 → 12 px kademeli küçültülür ve "Şekil N altyazısı X px'e küçültülerek sığdırıldı" uyarısı verilir.
4. **Kısaltma:** 12 px'te de sığmazsa son sözcükler "…" ile kısaltılır ve uyarı verilir. Kesme artık sessiz değildir.

## 2. Şekil 3: olay sayısı şeridinin başlığı

**Neden:** Poster, ekran SVG'lerindeki eksen etiketlerini büyütür (`svgBoostAxisText`; b(t) için 19 birim). Şeritte yıl etiketleri ile başlık arasında 10 birim vardı; ikisi de büyüyünce üst üste bindiler.

**Düzeltme:**
- Başlık `data-rol="serit-baslik"` ile işaretlendi.
- Yalnız poster kopyasında en çok 12 birime büyütülür ve 1,5 birim aşağı alınır. Yıl etiketleri yalnız rakamdır, alt uzantıları yoktur.
- Ekrandaki grafik değişmez (hedef 0 iken öğe aynen döner).

## 3. Şekil 1: lejant, kuzey oku, atıf satırı

- **Lejant:** Zemin 0,85 → 0,9 opak, ince çerçeve eklendi. Lejant konum ekinden sonra çizilir; küçük haritada ek artık lejantı örtmez (önceden "M<3 3–4 4–5" kayboluyordu).
- **Atıf satırı:** Yarı saydam zemin üzerine yazılır; alt çerçeveden uzaklığı ≈ 2 px'ten ≈ 6 px'e çıktı. Ölçek kutusu 8 px yukarı alındı.
- **Kuzey oku:** Yarı saydam zemin eklendi; harita 130 px'ten kısaysa (ölçek kutusuyla çakışmasın diye) zemin çizilmez.

## Regresyon

Test betiği `scripts/tarayici/poster_yerlesim_regresyon.js`, denetim betiği `scripts/tarayici/poster_yerlesim_denetim.py`. Main ile karşılaştırıldı; gerçek poster PNG'leri indirildi; harita karoları yerel PNG ile taklit edildi.

| Senaryo | Şekil 1 | Şekil 2 | Şekil 4 | Hesaplar | Veri ve Yöntem uyarıları |
|---|---|---|---|---|---|
| kısa (otomatik altyazılar; tam düzen) | 12 px, tam (main'de kesik) | 16 px | 16 px | aynı | main ile aynı |
| uzun Şekil 2 (tam düzen; sütun zaten dolu) | 12 px, tam | 12 px, "…" + uyarı (yer yok) | 16 px | aynı | main ile aynı |
| çok uzun Şekil 1 (40 cümle) | "…" + uyarı | 16 px | 16 px | aynı | main ile aynı |
| uzun Şekil 2, Veri ve Yöntem yok (kullanıcının poster düzeni) | 15 px, tam | 13 px, tam | 16 px | aynı | — |

**Piksel farklarının yeri:** Farklar yalnız 1. sütunda (harita kutusu ve altyazılar) ve Şekil 3 şeridinde. Başlıkta, 3. sütunda (G-R, Sonuçlar) ve alt şeritte (Kaynaklar) fark yok. Ayrıntı: `poster_yerlesim_denetim.json`.

**Diğer testler (bu dalda):**
- **Baskı ölçüsü** (`poster_baski_olcusu_regresyon.js`): 8/8 ölçü doğru. "Yalnız piksel" ile SSA/AGU/özel çıktılar piksel düzeyinde aynı. Main ile piksel farkı bu PR'ın yerleşim değişikliğinden kaynaklanır (beklenen).
- **Derinlik paneli** (`derinlik_zaman_regresyon.js`): 10/10. Plasma renk uçları `#b52f8c` / `#f0f921`; hesaplar main ile aynı.
- **Sayfa hatası:** Bütün testlerde 0.

**Görüntüler** (`goruntu/`, önce/sonra):
- `kesit_sutun1_uzun_yontemsiz.png`
- `kesit_sutun1_uzun.png`
- `kesit_sekil3_serit.png`
- `kesit_harita_kisa.png`

## Sınırlılıklar

- **Dolu sütun:** 1. sütun zaten dolu olduğunda (Giriş + harita + Şekil 2 + Veri ve Yöntem) uzun altyazıya yer açılamaz. Bu durumda altyazı küçültülür ve gerekirse kısaltılır; poster notu bir bileşeni çıkarmayı önerir.
- **Küçük harita:** Harita çok küçükken (75 px) konum eki lejantın altında kalır; lejant okunur, ekin kırmızı çerçevesi kısmen örtülebilir.

## SHA-256

| Dosya | SHA-256 |
|---|---|
| `index.html` (önce, origin/main) | `32e55e515b8878fa8af1f7b1fc4d3dd54d69c71d8c2edf8ac38be947c3844943` |
| `index.html` (sonra) | `667ba2534c24086c30421b182eddb39dbd8e7c0869a0a91c00d8c73cef273b86` |
| `scripts/tarayici/poster_yerlesim_regresyon.js` | `621f83a7afe126c1eed1281a3c02ab25eb75cd3d4fd2b19d07683a2b02397441` |
| `scripts/tarayici/poster_yerlesim_denetim.py` | `c1ae1fef854be6cacfc95bcd4e147eb3500894444154aafaed2d512337ba28b2` |
| `poster_yerlesim_rapor.json` | `be3f1a6db1b991b4f3f1aa247d9f2cc6a61235114d8cba618f625dbc394d7f48` |
| `poster_yerlesim_denetim.json` | `11412ce5d1f904037470383030f52ee0f7f65271ed6b3273692f08980f769cc7` |
| `goruntu/kesit_harita_kisa.png` | `b8dc9f614361aaf39d46e82ecccafc0123bcf6021208357c07831ff95921574c` |
| `goruntu/kesit_sekil3_serit.png` | `f605aec20bf5575f849fc7475e61aa48c9a7e48eb49ec1ad53c270e6a56e6bf4` |
| `goruntu/kesit_sutun1_uzun.png` | `325830007b2ec42e0c07f109cdfb17e1e366a07be6182a1d26a5d1c9bc34d0b3` |
| `goruntu/kesit_sutun1_uzun_yontemsiz.png` | `a98becbfcf66865412ca9c4bc40b30608e79b3635e10e6efa46315bd721651f0` |
