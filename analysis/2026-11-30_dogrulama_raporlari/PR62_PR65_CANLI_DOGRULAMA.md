# PR #62, #63, #64, #65: birleştirme ve canlı doğrulama

Tarih: 2026-11-30 (İstanbul ~00:41–01:30). Kullanıcı onayı: "onay verdım" (00:41). Onaylanan sıra: #64 → #63 → #65 → #62.

## Birleştirme

| Adım | Güncel main ile test | CI | Birleştirme |
|---|---|---|---|
| #64 (Türkçe FE adı, ikinci poster) | — (taban main) | 8/8 | `0a38f48` |
| #63 (metin–bağlam, "Bağımsız Katalog") | 9/9 (yerel test sunucusu kapanmıştı; yeniden başlatılıp tekrarlandı, kod hatası değil) | 8/8 | `c1f859f` |
| #65 (baskı ölçüsü) | baskı denetimi hata 0; metin–bağlam 8/8; Türkçe ad 8/8 | 8/8 | `028d5a7` |
| #62 (derinlik paneli plasma) | 10/10 | 8/8 | `8465556` |

**#65 çakışması:**
- **Neden:** #63 ve #65 aynı noktaya bağımsız işlevler ekliyordu. Çözümde ikisi de korundu.
- **İlk birleştirmedeki hata:** Çakışma sınırında `pngPhysEkle`'nin kapanış parantezi ortak bölümde kalmıştı. Sözdizimi denetimi bunu yakaladı; düzeltme push'tan önce yapıldı.
- **Sonuç:** Birleşik fark (main'e göre) #65'in özgün farkıyla aynı (+50/−5). Üç test birleşik kodda yeniden geçti.

**GitHub Pages:** Yayın başarılı.

## Canlı doğrulama (https://aliosmanoncel.github.io/EQ-LiveTurkiye/, kullanıcının Chrome'u)

Doğrulama salt okuma ile yapıldı. Poster üretilmedi: üretim, kullanıcının kayıtlı metinlerini kenara alırdı ve bir dosya indirirdi. Bellekte değiştirilen seçimler geri alındı; kayıtlı ayarlar değişmedi.

- **Yüklü kod:** `posterBaglamDenetle`, `posterEskiGeriYukle`, `posterBaskiOlcu`, `pngPhysEkle`, `DT_PALET` (`#b52f8c` … `#f0f921`).
- **#64:** Gerçek USGS verisi (Güney Kaliforniya, 2010–2026, M ≥ 1,5, N = 1 453) ile denendi; `pbFeYukle` üç kez çağrıldı.
  - Türkçe başlık birinci ve ikinci posterde "Güney Kaliforniya".
  - İngilizce başlık "Southern California".
  - Türkçe tablo 757 adla kalıyor.
- **#63:**
  - Reasenberg bağımsız başlık eki ", Bağımsız Katalog" / ", Independent Catalogue".
  - Bu tarayıcıda kayıtlı dolu analiz metni yok. Kullanıcının Orta Atlantik metinleri büyük olasılıkla başka bir tarayıcı ya da cihazdadır; orada ilk posterde kenara alınacaktır.
- **#65:**
  - SSA 202,1 × 113,7 cm, AGU 180,0 × 101,3 cm.
  - Arayüz notu: "baskı 180,0 × 101,3 cm … Baskı 8K ≈ 108 dpi … en küçük yazı ≈ 32 pt" (`goruntu/pr65_canli_baski_olcusu_agu.png`).
  - `pngPhysEkle`: Gerçek tarayıcı PNG'sinde pHYs parçası IHDR'den sonra yazıldı ve PNG açılıyor.
- **#62:** Gerçek EMSC verisi (Adıyaman–Malatya 2023, M ≥ 3) ile denendi.
  - N = 1 092, Mc = 3,2, b = 0,832; önceki canlı doğrulamalarla aynı.
  - Panel plasma ölçeği ve tek gradyanlı renk çubuğuyla çiziliyor (`goruntu/pr62_canli_derinlik_plasma.png`).

**Sonuç:** Doğrulama başarısızlığı yok.

## SHA-256

| Dosya | SHA-256 |
|---|---|
| `index.html` (main `8465556`) | `32e55e515b8878fa8af1f7b1fc4d3dd54d69c71d8c2edf8ac38be947c3844943` |
| `goruntu/pr62_canli_derinlik_plasma.png` | `9dc67dabc9780194beff64e26428a804a52053982a96c912c1d512bb20f457c8` |
| `goruntu/pr65_canli_baski_olcusu_agu.png` | `a4101441a775eecd7640436a3a0f2b1b74be8d595dfea87949b8828cbae3df79` |
