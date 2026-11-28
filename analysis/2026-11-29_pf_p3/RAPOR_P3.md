# P3 — Gerçek kataloglarda kayan pencere ↔ parçacık süzgeci karşılaştırması

Tarih: 2026-11-29 · Dal: `pf-p3` (taban `pf-p2`, #38) · **Siteye bağlı değil; mevcut b(t) hesabı ve canlı site değişmedi.**

## Kurulum

- **Kataloglar** (tek kaynak, EMSC):

| Ad | Kaynak | M ≥ Mc olay | Mc | En büyük olay |
|---|---|---:|---:|---|
| İzmit-doğu | `scripts/fixtures/gk74_ctx_izmit_dogu_catalog.json` (yalnız EMSC; 1998–2026) | 1.074 | 3,2 | 1999-08-17, EMSC'de **mb 6,3** (İzmit ana şoku Mw 7,6: büyüklük doygunluğu) |
| Adıyaman | `scripts/fixtures/gk74_ctx_adiyaman_catalog.json` (yalnız EMSC; 1998–2026) | 2.588 | 3,2 | 2023-02-06 M7,8 (Kahramanmaraş) |
| **Marmara (canlı)** | EMSC FDSN, 40,3–41,2 K, 26,8–29,6 D, 2013-01-01 → 2026-11-28; indirme 2026-11-28T22:04Z, SHA-256 `34858c5f…0e1cc`; 5.478 olay (ml 5.426, mw 26, mb 17, m 9) | 2.340 | 2,2 | 2025-04-23 M6,2 |

- **Kod:** `p3_core.mjs` (saf modül), Node'da (`p3_calistir.mjs`) ve canlı veri için kullanıcının Chrome'unda **aynı kodla** çalıştı. Marmara çıktısı tarayıcıda 4 anlamlı basamağa yuvarlandı; şekil de tarayıcıda çizildi.
- **Mc:** maksimum eğrilik + 0,2 (EQ-Live kuralı). Analiz M ≥ Mc olaylarla yapıldı.
- **Kestiriciler:**
  - pencere N = 100, adım 1, Aki–Utsu; zaman damgası **ortalama zaman** (EQ-Live varsayılanı) ya da **nedensel** ("Son");
  - PF Model 1, σ ∈ {0,002; 0,005; 0,01}, N = 2.000. σ = 0,005 için 3 tohum.

## 1. Uyum, kararlılık ve belirsizlik

**Uyum** (nedensel pencere ↔ PF ortancası, aynı olayda):

| Katalog | σ = 0,002: ort. fark / RMS / r | σ = 0,005 | σ = 0,01 |
|---|---|---|---|
| İzmit-doğu | −0,138 / 0,265 / 0,71 | −0,036 / 0,140 / 0,91 | +0,010 / 0,123 / 0,92 |
| Adıyaman | −0,048 / 0,198 / 0,83 | −0,019 / 0,091 / 0,97 | +0,003 / 0,089 / 0,96 |
| Marmara | −0,017 / 0,116 / 0,80 | −0,009 / 0,065 / 0,95 | +0,003 / 0,060 / 0,94 |

**Kararlılık** (100 olay ölçeğinde dalgalanma: std(b_j − b_{j−100})):

| Katalog | Pencere | PF 0,002 | PF 0,005 | PF 0,01 |
|---|---:|---:|---:|---:|
| İzmit-doğu | 0,43 | 0,13 | 0,25 | 0,37 |
| Adıyaman | 0,28 | 0,10 | 0,19 | 0,27 |
| Marmara | 0,20 | 0,07 | 0,13 | 0,19 |

**Belirsizlik genişliği** (ortanca):

| Katalog | Pencere %95 güven | PF 0,005 orta %50 sonsal | PF 0,005 orta %95 sonsal |
|---|---:|---:|---:|
| İzmit-doğu | 0,52 | 0,17 | 0,51 |
| Adıyaman | 0,42 | 0,15 | 0,44 |
| Marmara | 0,33 | 0,12 | 0,35 |

**Monte Carlo yayılımı** (σ = 0,005, 3 tohum): İzmit 0,014 · Adıyaman 0,006 · Marmara 0,004.

**Yorum:**
- σ = 0,005–0,01, nedensel pencereyle güçlü biçimde uyumlu (r 0,91–0,97). σ = 0,002 daha düzgün ama gecikmeli: farkı negatif, r'si düşük.
- PF σ = 0,005, 100 olay ölçeğinde pencereden %35–40 daha az dalgalanıyor.
- PF'nin orta %95 sonsal genişliği pencerenin %95 güven genişliğine yakın, ama **anlamları farklı** (P1: sonsal kapsama frekansçı değil). %50 bandı ile %95 bandı yan yana karşılaştırılmamalı.

## 2. Ana şok çevresi — değişim zamanı ve geleceğe taşma (asıl bulgu)

| Ölçüt | Adıyaman (2023-02-06 M7,8) | Marmara (2025-04-23 M6,2) |
|---|---:|---:|
| Ana şoku ve sonrasını İÇERİP ana şoktan ÖNCEYE atanan ortalama zaman damgalı pencere sayısı | **98** | **97** |
| Bunların en erkeninin ana şoka uzaklığı | **466 gün önce** | **171 gün önce** |
| Ana şoktan önceki son 50 değerin ortalaması: **pencere, ortalama zaman** | **0,49** | **0,52** |
| — pencere, nedensel | 0,91 | 1,04 |
| — PF σ = 0,002 / 0,005 / 0,01 | 0,98 / 0,91 / 0,96 | 0,87 / 0,97 / 1,07 |
| Kalıcı düşüşün başladığı an (art arda 50 nokta < taban %10'u): pencere, ortalama zaman | **−365 gün** | **−92 gün** |
| — pencere, nedensel | 0 (ana şokta) | 0 (ana şokta) |
| — PF σ = 0,002 / 0,005 / 0,01 | −338 / −338 / −108 gün | yok / yok / 0 (ana şokta) |

**Bulgular:**

1. **Ortalama zaman damgası gerçek veride sahte bir öncül b düşüşü üretiyor.** İki ana şokta da, ana şoku ve artçılarını içeren ~100 pencere ana şoktan aylar önceye atanıyor. Bu pencereler "ana şoktan önce b ≈ 0,5" gösteriyor; aynı dönemde nedensel kestiriciler 0,9–1,0 veriyor.
   - Nedeni: ana şok öncesi seyrek dönemde 100 olaylık pencere uzun bir zaman aralığına yayılıyor. Ortalama zamanı, içerdiği artçı kümesine rağmen hâlâ ana şoktan öncedir.
   - Etkinin büyüklüğü P1'deki sentetik basamaktakinden (0,85) çok daha fazla, çünkü gerçek artçı dizisi yoğun kümeleniyor.
2. **Nedensel kestiriciler** (nedensel pencere ve PF σ = 0,01) Marmara'da düşüşü yalnızca ana şok anında gösteriyor.
3. **Adıyaman'da PF σ = 0,002/0,005'in "−338 gün" sonucu bir öncül kanıtı değildir.**
   - Bu, 2012–2023 boyunca bütün kestiricilerde görülen uzun süreli b azalmasının (taban ortancası 1,27 → depremden önce yaklaşık 0,9) eşiğin altında kalmasından kaynaklanıyor. Düzgün PF eşiğin altında "kalıcı" görünüyor; gürültülü pencere görünmüyor. Yani bu ölçüt kestiricinin gürültü düzeyine bağlıdır.
   - Uzun süreli azalmanın kendisi fiziksel de olabilir, katalog kaynaklı da: EMSC'de büyüklük türü ve ağ değişimi (MD → ML geçişi sitede uyarı olarak görünüyor) ve tamlık değişimi. Bu çalışma bu ayrımı yapmıyor.
4. **Ana şoktan hemen sonraki ani b düşüşü bütün kestiricilerde var.** Bunun önemli bir kısmı kısa süreli artçı eksikliğinden (STAI) beklenir (#33). Fiziksel olarak yorumlanmamalı.

**İzmit-doğu:** EMSC kataloğu 1998 başında başladığı için 1999-08-17'den önce M ≥ Mc olay sayısı 150'nin altında; ana şok analizi yapılmadı. Ayrıca EMSC bu olayı mb 6,3 olarak veriyor; büyüklük doygunluğu Mc ve b'yi de etkiler.

## Bu raporun vardığı ve VARMADIĞI sonuçlar (2026-11-29, kullanıcı kararı)

- **Varılmayan sonuç 1:** Parçacık süzgecinin kayan pencereden üstün olduğu sonucuna varılmadı. İki yöntemin zaman ölçeği (σ ↔ N) ve belirsizlik tanımı (sonsal ↔ frekansçı) farklıdır. "Daha kararlı" bulgusu, seçilen σ'nın daha düzgün bir kestirici olmasının sonucudur; doğruluk üstünlüğü göstermez. Gerçek katalogda doğru b(t) bilinmediğinden doğruluk karşılaştırması yapılamaz.
- **Varılmayan sonuç 2:** Hiçbir kestiricinin ana şok öncesi b davranışı bir öncül deprem göstergesi olarak yorumlanmadı. İki ana şok bir istatistik testi için yetersizdir. Uzun dönemli değişimler katalog kaynaklı olabilir.
- **Varılan sonuç:** Ortalama zaman damgası, ana şoku içeren pencereleri ana şoktan önceye çizerek **yöntem kaynaklı** sahte bir öncül düşüş görüntüsü üretir. Bu, fiziksel bir sonuç değil, gösterim sonucudur. Kullanıcıya bu sınırlılığın gösterilmesi amacıyla #40 (Zamansal Pencere Uyarısı) açıldı. Varsayılan damga değiştirilmedi; bu ayrı bir bilimsel değerlendirme gerektirir.
- **Parçacık süzgeci:** P4 (arayüz) başlatılmadı. P1–P3 araştırma altyapısı olarak korunuyor.

## Ana sınırlılıklar (yorumdan önce okunmalı)

1. **Katalog tamlığı:** Tek ve sabit Mc (maksimum eğrilik + 0,2) kullanıldı. Mc zamanla değişiyor (ağ gelişimi, 1998–2026). Pencere b'si, Mc'nin yerel olarak kullanılan değerin üstünde olduğu dönemlerde aşağı yanlıdır. Zamana bağlı Mc ve tamlık basamakları uygulanmadı (#33).
2. **Büyüklük türü değişimleri:** EMSC kataloğu karışık büyüklük türleri içerir (MD, ML, mb, Mw; Marmara'da 5.478 olayın 5.426'sı ml). Türler arası geçişler ve ölçek farkları b(t)'de basamak üretebilir. Adıyaman'daki 2012–2023 uzun dönemli b azalmasının (1,27 → yaklaşık 0,9) fiziksel mi yoksa tür ve ağ değişimi kaynaklı mı olduğu ayrılmadı. Büyük olaylarda büyüklük doygunluğu var (İzmit: EMSC mb 6,3, gerçekte Mw 7,6).
3. **Ana şok sonrası artçı eksikliği (STAI):** Ana şoktan sonraki ilk saatler ve günlerde küçük artçılar kayıp olduğundan Mc geçici olarak yükselir. Bu, ana şoktan hemen sonraki b düşüşünün bütün kestiricilerde görülmesinin önemli bir nedenidir; fiziksel olarak yorumlanmamalıdır.
4. **Örnek:** Üç katalog, iki ana şok; tek pencere boyu (N = 100) ve üç σ değeri. "Kalıcı düşüş" ölçütü eşik ve K seçimine duyarlı.

## 3. Sonuç ve öneriler

- **PF (σ = 0,005–0,01), gerçek kataloglarda nedensel pencereyle tutarlı;** 100 olay ölçeğinde daha az dalgalı (bu bir üstünlük sonucu değildir; bkz. yukarı). Belirsizliği sonsal olarak verir ve frekansçı güven aralığıyla karıştırılmamalıdır. σ = 0,002 aşırı düzgündür; değişimleri bastırır ve geciktirir.
- **En önemli sonuç PF'den bağımsız:** EQ-Live'ın b(t) varsayılanı olan ortalama zaman damgası, büyük olayların öncesinde sistematik olarak sahte b düşüşü gösteriyor (iki ana şokta 0,49 ve 0,52, nedensel kestiricilerde 0,9–1,0). Öneriler:
  1. b(t) panelinde "Zamansal Pencere Uyarısı" **ayrı bir PR** olarak eklensin (**#40 açıldı**). Büyük bir olayın önceki pencerelerine taşan pencereler işaretlensin; sayı ve en erken tarih verilsin.
  2. Öncül analizlerde nedensel damga ("Son") önerisi uyarı metnine eklensin.
  3. Varsayılan damganın değiştirilip değiştirilmeyeceği ayrı bir bilimsel karar olarak tartışılsın (Öncel & Wilson 2007 yöntem tanımıyla uyum).
- **PF entegrasyonu (P4) — ERTELENDİ (kullanıcı kararı 2026-11-29):** "📊 Hareketli pencere" ve "🔬 Parçacık süzgeci" iki ayrı seçenek; PF varsayılanı σ = 0,005, N = 2.000, σ duyarlılığı 0,002–0,01. Bant "orta %50 sonsal" diye etiketlenir. P4 başlamadan önce kullanıcı onayı alınır.

## Sınırlar

- Üç katalog ve iki ana şok. Sonuçlar EMSC'nin büyüklük ve tamlık özelliklerine koşullu: karışık büyüklük türü (MD/ML/mb), büyük olayda doygunluk, zamanla değişen Mc.
- Tek Mc kullanıldı. Kısa süreli artçı eksikliği ve tamlık basamakları uygulanmadı (#33).
- "Kalıcı düşüş" ölçütü eşik ve K seçimine bağlı. Asıl karşılaştırma, ana şoktan önceki ortalama değerler ve geleceğe taşan pencere sayımıdır.
- Marmara anlık görüntüsü depoya kaydedilmedi (veri araç çıktısı sınırı nedeniyle aktarılamadı). Yeniden üretim için aynı sorgu ve SHA-256 verildi. EMSC kataloğu güncellenirse sonuç biraz değişebilir.
- İzmit ve Adıyaman şekillerindeki alt panel seyreltilmiş (her 10. olay).
