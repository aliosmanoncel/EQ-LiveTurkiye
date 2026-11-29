# EQ-Live akademik poster — profil tabanlı, içerik duyarlı yerleşim PROTOTİPİ

Tarih: 2026-11-29 · Dal: `poster-yerlesim-prototip` (taban `main`) · **Siteye bağlı değil:** `index.html`, `data/`, GK74 ve hesaplar değişmedi. Entegrasyon onay gerektirir.

## İlke ve kararlar (kullanıcı, 2026-11-29 09:51–09:55)

- **Posterin boyutu içeriğe uyar; içerik posterin boyutuna zorla uydurulmaz.**
  - Yazı otomatik küçültülmez.
  - İçerik silinmez, kısaltılmaz; uyarı metni eklenmez.
- **Üç ayrı kavram:**
  - kutu toleransı %10 (aşımı raporlanır, kutu yine büyür);
  - tuval rezervi %5;
  - konferans sınırında taşma %0.
- **Standartlar:** SSA, AGU, SSA + AGU (iki ayrı çıktı), Özel Boyut.
  - SSA ve AGU görsel tema değil; ayrı **yerleşim profilleri**dir: fiziksel ölçü, kenar, tipografi, sütun ve panel ataması.
  - Ölçüler toplantı yılına göre ayrı kayıtlardır. **Eski yılın ölçüsü yeni yıla otomatik uygulanmaz:** AGU 2026'nın ölçüsü girilmediği için profil reddedilir.
- **İçerik:** bütün profillerde aynıdır; bilimsel ifadeler farklılaştırılmaz.

## Bileşenler

| Dosya | Görev |
|---|---|
| `lab/poster-yerlesim/yerlesim.mjs` | Saf yerleşim motoru. Kutular ihtiyaca göre büyür, küçülmez; taşınabilir paneller en uzun sütunu kısaltıyorsa en kısa sütuna taşınır. Tuval %5 rezerv içinde uzar. Konferans sınırı aşılırsa yerleşim yapılmaz ve alternatif önerilir. `dogrula()`: çakışma yok, tuval içinde, hiçbir kutu küçültülmemiş. |
| `lab/poster-yerlesim/profiller.json` | **SSA 2025:** 91 × 44,75 in, 4 sütun, gövde 30 pt. **AGU 2023:** 72 × 48 in, 1 in kenar, 3 sütun, gövde 28 pt. **AGU 2026:** ölçü yok, reddedilir. **Kompakt tipografi:** < 50 in özel ölçüler için 24 pt gövde (okunabilirlik alt sınırında, otomatik küçültme değil). Okunabilirlik alt sınırları: gövde 24, altyazı 20, kaynakça 18 pt. |
| `lab/poster-yerlesim/poster.html` | Profil ya da özel boyut (`?profil=OZEL&g=&y=&birim=cm\|mm\|in&yon=yatay\|dikey&kenar=`). Metin profil puntosunda ölçülür, motor yerleştirir. `@page` fiziksel ölçüdedir ve PDF tek sayfa çıkar. Şekiller sütun genişliğine en-boy oranıyla ölçeklenir. Okunabilirlik, taşma ve poster dışı denetimleri `window.__rapor`'a yazılır. |
| `lab/poster-yerlesim/ornek/` | İçerik: Aşama 3.1 yorum motoru çıktısı (Adıyaman, ana şok seçili, TR/EN; bütünlük ve yasaklı iddia denetimi temiz). Şekiller: sitenin poster çıktısından kırpılmış **raster yer tutucular**; entegrasyonda SVG'den vektör gelir. |

## Testler

- **Birim testleri** (`scripts/poster_yerlesim_tests/yerlesim.test.mjs`): **11/11**.
  - kutu büyümesi ve altındakilerin kayması;
  - kutu toleransı aşımının raporlanması;
  - panel taşıma;
  - tuval rezervi;
  - rezerv yetmezse alternatif önerilmesi;
  - dinamik mod;
  - SSA sınırı;
  - AGU 2023 yükseklik ve genişlik sınırı (%0 taşma);
  - kutunun küçülmemesi.
- **Tarayıcı ve PDF testi** (`scripts/tarayici/poster_profil.js`; headless Chromium, `pdfinfo`, `pdftoppm`, `pdftotext`):

| Çıktı | PDF boyutu | Sütun | Gövde pt | Taşma / çakışma / poster dışı | Sonuç |
|---|---|---|---|---|---|
| SSA 2025 TR / EN | 6552 × 3222 pt (91 × 44,75 in), 1 sayfa | 4 | 30 | yok | ✓ |
| AGU 2023 TR / EN | 5184 × 3456 pt (72 × 48 in), 1 sayfa | 3 | 28 | yok | ✓ |
| AGU 2026 | — | — | — | — | ölçü girilmemiş → **reddedildi** |
| Özel 120 × 90 cm yatay | 3402 × 2551 pt, 1 sayfa | 3 | 24 | yok | ✓ |
| Özel A0 dikey (84,1 × 118,9 cm) | 2384 × 3370 pt (A0), 1 sayfa | 2 | 24 | yok | ✓ |
| Özel 48 × 36 in EN | 3456 × 2592 pt, 1 sayfa | 3 | 24 | yok | ✓ |
| Özel 90 × 60 cm | — | 2 | — | — | **sığmıyor:** yazı küçültülmedi, içerik silinmedi; alternatifler: daha büyük ölçü ya da dinamik mod, paneli ayrı sayfaya taşıma |

- **SSA + AGU içerik eşitliği:**
  - TR ve EN'de iki profilin içerik özeti birebir aynı.
  - PDF metninden (`pdftotext`) beş ana sonuç ifadesi iki PDF'te de bulundu: sonuç başlığı, 1,58 (%95 GA: 1,30–1,93), b = 0,43, b = 0,95 ve tartışma cümlesi.
- **Çıktılar** (`cikti/`): PDF'ler, 14 dpi önizlemeler, 150 dpi kesitler (baskı okunabilirliği için), ret ekranları, `profil_rapor.json`.

## Sınırlar ve sonraki adım (entegrasyon için onay)

1. Şekiller prototipte raster kırpıntı; entegrasyonda sitenin SVG'leri vektör olarak gömülmeli. Bu, yüksek çözünürlüklü baskı için gereklidir.
2. Konferans ölçüleri kullanıcının ilettiği yönergelerden alındı; bu oturumda bağımsız doğrulanmadı. Her toplantı yılı için güncel yönergeden girilmeli.
3. Yüksek çözünürlüklü PNG şu an PDF'ten `pdftoppm` ile üretiliyor; tarayıcı içi PNG dışa aktarımı entegrasyon aşamasında.
4. Panel ataması profillerde sabit bir tablo; özel boyutta sıra ile dengeleniyor. Daha iyi bir dengeleme (en kısa sütun ilk) sonraki iyileştirme.
5. Bazı yerleşimlerde sütun altlarında boşluk kalıyor. Boşluğu şekil ölçeğiyle doldurma (yazıya dokunmadan) sonraki iyileştirme.
