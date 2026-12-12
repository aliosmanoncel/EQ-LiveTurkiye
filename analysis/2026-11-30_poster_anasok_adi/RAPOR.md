# Poster başlığı: ana şokun yer adı (Türkçe posterde Türkçe, İngilizce posterde İngilizce)

Tarih: 2026-11-30. Taban: origin/main `81f188b` (site kodu `73b9ff0`).

**Kullanıcı kararı (01:58):** Ayrı bir PR. Türkçe posterde bölge adları Türkçe, İngilizce posterde İngilizce olacak. Hesaplar, kataloglar ve 16:9 tasarım değişmeyecek.

**Yazım tercihi:** Kullanıcının örneği "M7,8 ORTA TÜRKİYE DEPREMİ" idi. Başlığın geri kalanı büyük–küçük harfle yazıldığından ("… Depremi (6 Şubat 2023) Öncesi Sismisite …"), aynı biçim uygulandı: "M7,8 Orta Türkiye Depremi". Tümü büyük harf istenirse tek satırlık bir değişikliktir.

## Sorun

Kümede M ≥ 6 bir ana şok (ya da AMR ana şoku) varsa poster başlığı olay odaklıdır. Ana şokun yer adı katalogdaki `place` alanının virgülden sonraki son parçasıydı. Bu iki hataya yol açıyordu:
- **EMSC:** Flinn–Engdahl adı Türkçe posterde de İngilizce ve büyük harfle kalıyordu: "M7,8 CENTRAL TURKEY Depremi". Aynı ad Giriş metnine de giriyordu.
- **USGS:** Göreli tariften yalnız eyalet kısaltması kalıyordu: "5 km SW of Manhattan Beach, CA" → "CA".

## Düzeltme (`posterAnaSokAdi`)

1. **Büyük harfli yer adı (Flinn–Engdahl biçimi):**
   - Türkçe posterde `pbFeTr` ile çevrilir: önce elle yazılmış 11 Türkiye çevresi adı (`PB_FE_TR`), sonra 757 adlık tablo (#60).
   - İngilizce posterde baş harfler büyük yazılır.
   - Tabloda olmayan ad baş harfleri büyük İngilizce kalır.
2. **USGS göreli tarifi** ("N km YÖN of Yer"): "of"tan sonraki yer adı alınır ("Manhattan Beach, CA").
3. **Diğer adlar** (AFAD "Malatya (Pütürge)" vb.): Davranış değişmez.

Bölge adı tablosu artık "Bölge adı" alanı elle doldurulmuşken de yüklenir; ana şok adının Türkçesi için gereklidir. Tablo önbelleklidir ve bir kez yüklenir. Bölge adı zincirinin sonucu değişmez.

Test ve doğrulama için son poster başlığı `window.__posterBaslik` değişkenine yazılır; yalnız okunur.

## Regresyon (`scripts/tarayici/poster_anasok_adi_regresyon.js`)

**Birim durumları:**

| place | TR | EN |
|---|---|---|
| CENTRAL TURKEY | Orta Türkiye | Central Turkey |
| SOUTHERN GREECE | Güney Yunanistan | Southern Greece |
| EASTERN TURKEY | Doğu Türkiye | Eastern Turkey |
| 5 km SW of Manhattan Beach, CA | Manhattan Beach, CA | Manhattan Beach, CA |
| 12.3 km NNE of Ridgecrest, CA | Ridgecrest, CA | Ridgecrest, CA |
| Malatya (Pütürge) | Malatya (Pütürge) (önceki gibi) | aynı |
| Pazarcık, Kahramanmaraş | Kahramanmaraş (önceki gibi) | aynı |
| SOME UNLISTED REGION | Some Unlisted Region | Some Unlisted Region |

**Gerçek katalog:** Depodaki Adıyaman–Malatya katalogu (ISC+EMSC, N = 4.231; ana şok M7,8, 2023-02-06, place "CENTRAL TURKEY").

| Poster | main | bu dal |
|---|---|---|
| TR | M7,8 CENTRAL TURKEY Depremi (6 Şubat 2023) Öncesi Sismisite ve b-Değeri Değişimi | **M7,8 Orta Türkiye Depremi** (6 Şubat 2023) Öncesi Sismisite ve b-Değeri Değişimi |
| EN | … before the M7.8 CENTRAL TURKEY Earthquake (6 February 2023) | … before the M7.8 **Central Turkey** Earthquake (6 February 2023) |
| TR, "Bölge adı" elle girilmiş | (CENTRAL TURKEY) | M7,8 Orta Türkiye Depremi … |

- **Hesaplar:** b(t), G-R, Benioff ve M–t her durumda main ile birebir aynı. Sayfa hatası 0.
- **Piksel farkları:** Yalnız başlık ve Giriş bölgesinde (y ≤ 316). Görüntüler: `goruntu/baslik_tr_once_sonra.png`, `goruntu/baslik_en_once_sonra.png`.
- **Türkçe ad testi** (`fe_turkce_ad_regresyon.js`, bu dalda): 8/8. Bölge adı zinciri ve ikinci poster main ile aynı.

## SHA-256

| Dosya | SHA-256 |
|---|---|
| `index.html` (önce, origin/main) | `7efac939a43c1e7c2cb503cda464890bca33ef4a3645f663a778111217237a10` |
| `index.html` (sonra) | `88984679575a2aeb483c5c8827daf270a5ed07ecdea6954335ad7920cc06cfe3` |
| `scripts/tarayici/poster_anasok_adi_regresyon.js` | `237e8e61cb6cd74f135805e0daf0af7a9756f7d0837b095e68cad755a4226406` |
| `poster_anasok_adi_rapor.json` | `94e00c6ba55e530fa713c9eef70070fab3c7907bfcb25822c67cc8b76819b796` |
| `goruntu/baslik_tr_once_sonra.png` | `01963b29dab7efa5c9d0d125230742cf75d50e8ad998e39066fa45100a11c3f0` |
| `goruntu/baslik_en_once_sonra.png` | `adf1650f738d003db55ef043a6737b6c093a4871461f9c14b42563fd37d25770` |
