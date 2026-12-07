# Derinlik–Zaman prototipi: tasarım, testler ve üç bölge karşılaştırması

Tarih: 2026-11-29 · Dal: `derinlik-zaman-prototip` (taban `main`)
- **Siteye bağlı değil:** `index.html`, `data/` (salt okunur), GK74, Mc, b-değeri, Poisson ve ISC-GEM hesapları değişmedi.
- **Entegrasyon:** ayrı onay gerektirir.
- **`|| 0` ayrıştırıcı sorunu:** bu prototipten bağımsız; ayrı PR ve önce etki analizi.

## Bileşenler

| Dosya | Görev |
|---|---|
| `lab/derinlik-zaman/derinlik_kalite.mjs` | Saf sınıflandırma; hiçbir derinlik değerini değiştirmez. |
| `lab/derinlik-zaman/derinlik_panel.mjs` | Panel. Sitenin penceresine çalışma anında bağlanır; M–t'yi yalnızca okur. |
| `lab/derinlik-zaman/prototip.html` | Siteyi bir çerçevede açar; Time-Mag açılınca paneli ekler, M–t yeniden çizilirse yeniler. |
| `scripts/derinlik_tests/derinlik_kalite.test.mjs` | Birim testleri (10). |
| `scripts/tarayici/derinlik_prototip.js` | Üç bölge × (referans, masaüstü, tam ekran, mobil) tarayıcı testi ve ekran görüntüleri. |

**Sınıflandırma** (kullanıcı kararları; değerlendirme katalog kaynağı ve dönem bazındadır):

| Sınıf | Koşul | Gösterim |
|---|---|---|
| ölçülmüş | diğer bütün durumlar | dolu nokta |
| olası sabit | tamsayı değer, kaynak + dönem içinde pay ≥ %5, **yerel maksimum** ve ±3 km komşularının ortanca sayısının ≥ 3 katı | içi boş nokta |
| düşük kalite | ISC-GEM `dep_q = C`; **sabit sayılmaz** | kesikli dış çizgi |
| 0 km (belirsiz) | tam 0 km; ayrıştırıcıların eksik değeri 0'a çevirmesiyle karışabilir | ◇ |
| eksik | derinlik yok; **asla 0 km'ye çizilmez** | alt şerit |

- **Sık tekrar tek başına yeterli değil:** tamsayıya yuvarlanmış düzgün bir dağılımda en sık değer (%13) işaretlenmiyor (test 3).
- **Bilinen varsayılanlar ayrı metadata'dır** (`BILINEN_VARSAYILANLAR`) ve yalnızca gerekçe olarak eklenir:
  - `bilinen_varsayilan`: yaygın bilinen uygulamalar (USGS 10 km, ISC 33 km);
  - `onceden_gozlenen_kume`: yalnızca bu depodaki verilerde gözlenmiş kümeler (örn. AFAD 7 km).

**Panel:**
- **Ortak olaylar ve eksen:** M–t ile aynı olaylar (aynı liste, aynı deterministik örnekleme) ve aynı zaman ekseni (M–t noktalarından doğrusal eşleme).
- **Ortak seçim:** iki yönlü; sitenin `tmSelectPoint` işlevi sarılıyor, özgün davranış korunuyor.
- **Görünüm:** ters derinlik ekseni; katalog kaynak ve dönem şeridi.
- **Histogram:** 0–5, 5–10, 10–15, 15–20, 20–30, 30–50 ve 50+ km aralıkları; ölçülmüş, olası sabit ve düşük kalite ayrı renkte.
- **Özet:** tek paydalı (M–t listesinin tamamı).
- **Yorum sınırı:** grafiğin altında yazılı.

## Testler

| Test | Sonuç |
|---|---|
| Birim (kalite modülü) | **10/10.** Eksik ≠ 0; 0 km ayrı sınıf; girdi değişmiyor; tepe ↔ düzgün dağılım ayrımı; dep_q = C düşük kalite; dönem bazlılık; küçük grup; gerçek veri (EMSC 2010–2019 2 km; USGS 10 km bilinen varsayılan; AFAD 2020+ 7 km gözlenen küme); metadata. |
| **M–t değişmezliği** (3 bölge) | Prototip içindeki M–t SVG'si, nokta sayısı, istatistik metni (Mc, b) ve olay sayısı, prototipsiz açılan siteyle **birebir aynı**. Seçimden sonra da aynı. Tam ekran ve mobilde nokta ve olay sayıları aynı. |
| Aynı olaylar | 3/3 bölge: derinlik panelindeki olay zamanları M–t noktalarıyla sırası dahil aynı. |
| Seçim | Derinlik noktası → sitenin seçim satırı güncelleniyor; M–t noktası → derinlik panelinde halka. |
| Payda tutarlılığı | Sınıf toplamı = olay sayısı (4.231 / 2.267 / 25.206). Histogram toplamı = derinliği olan olay sayısı. |
| Sayfa hatası | masaüstü, tam ekran ve mobilde yok |

## Üç bölge karşılaştırması (sınıflar M–t listesinin tamamı üzerinden)

| Bölge | Olay | Çizilen | Ölçülmüş | Olası sabit | 0 km | Eksik | Olası sabit değerler (kaynak, dönem, pay) |
|---|---:|---:|---:|---:|---:|---:|---|
| Adıyaman | 4.231 | 3.000 | 2.321 (%54,9) | 1.899 (%44,9) | 11 | 0 | EMSC 1998–2009: 2 km (%26), 5 km (%21), 10 km (%14); EMSC 2010–2019: 2 km (%19), 10 km (%9); EMSC 2020+: 5 km (%42); ISC 1964–1997: 10 km (%31) |
| İzmit-doğu | 2.267 | 2.267 | 906 (%40,0) | 1.357 (%59,9) | 4 | 0 | EMSC 1998–2009: 2 km (%11), 5 km (%19), 10 km (%34); EMSC 2010–2019: 2 km (%21), 5 km (%24); EMSC 2020+: 2 km (%7), 5 km (%18), 7 km (%16); ISC 1964–1997: 11 km (%30) |
| Marmara (EMSC ML ≥ 2,0) | 25.206 | 3.000 | 21.378 (%84,8) | 3.805 (%15,1) | 23 | 0 | EMSC 1998–2009: 2 km (%6), 10 km (%20); EMSC 2010–2019: 2 km (%5); EMSC 2020+: 7 km (%21) |

**Gözlemler** (betimleyici; fiziksel yorum değildir):
1. **Olası sabit pay bölgeye ve kataloğa göre çok farklı:** İzmit-doğu %60, Adıyaman %45, Marmara %15. Marmara kataloğu (EMSC ML ≥ 2,0) daha fazla ölçülmüş derinlik içeriyor; tarihsel katalog alt kümeleri ise küçük ve orta olaylarda sabit değerlere yoğunlaşıyor.
2. **Sabit değerler döneme göre değişiyor:** EMSC'de 1998–2009'da 10 km ve 2 km, 2010–2019'da 2 km ve 5 km, 2020 sonrasında 5 km (Adıyaman, %42) ya da 7 km (Marmara %21, İzmit %16). Bu, derinlik–zaman grafiğinde katalog kaynaklı **görünür derinlik değişimleri** üretir. Örneğin 2020 sonrasında 5 ya da 7 km'ye yığılma, gerçek bir derinlik göçü gibi görünebilir.
3. **0 km kayıtları az** (11 / 4 / 23); eksik derinlik bu kataloglarda yok. Canlı akıştaki (`eq_month.json`) %7,2'lik 0 km payı ayrıştırıcıların `|| 0` davranışıyla ilgili olabilir; ayrı PR'da incelenecek.
4. **Yorum sınırı:** Derinlik–zaman dağılımı katalog kaynağına, ağ geometrisine ve konumlama yöntemine bağlıdır. Grafik tek başına deprem göçünü, kırılma ilerlemesini ya da fiziksel bir mekanizmayı göstermez.

## Sınırlar ve açık noktalar

- **Histogramın konumu:** Time-Mag paneli, mevcut yerleşimde (tam ekran dahil) M–t grafiğinden geniş olmadığı için histogram sağa sığmıyor ve grafiğin altında gösteriliyor. Derinlik grafiğini daraltmak M–t ile zaman ekseni hizasını bozacağı için tercih edilmedi.
- **Literatür ve eşikler:** Konstantinou (2022) künyesi henüz doğrulanmadı. "Olası sabit" eşikleri (%5, 3 kat, ±3 km) başlangıç kuralıdır; katalog belgeleriyle sınanmalı.
- **Önerilen sonraki adım (onay gerektirir):** zamana bağlı medyan derinlik ile %25 ve %75 yüzdelikleri (6 ay ya da 1 yıllık pencere, olay sayısıyla), kaynak ve dönem değişimleri işaretlenerek.
