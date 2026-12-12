# FTLS Aşama 0: Araştırma notu

**Tarih:** 2026-12-12  **Kapsam:** Yalnızca Aşama 0. Kod değişikliği, EQ-Live entegrasyonu veya JavaScript geliştirmesi yapılmadı. `seismo-report/scripts/ftls_background.py` dokunulmadan duruyor; eski fonksiyonlar karşılaştırma amacıyla `ftls_ref.py` içine birebir kopyalandı.
**Uyarı:** Bu not bir yöntem değerlendirmesidir. Deprem tahmini değildir, resmî uyarı niteliği taşımaz.

## 1. Özet

1. Eski `b_positive` fonksiyonunda δMc eşiği ve ayrıklaştırma düzeltmesi yok. Bu yüzden b'yi sistematik olarak düşük tahmin ediyor: yapay kataloglarda b = 0.7 / 1.0 / 1.3 için sapma %−7 / %−11 / %−13 (Tablo 1). Düzeltilmiş tahminci sapmasız. Sonuçları seismostats 1.0.1 ile virgülden sonra dördüncü haneye kadar aynı.
2. Sapma iki pencerede aynı yönde olduğu için oran üzerindeki etkisi küçük. Mindanao'da oran eski yöntemle 0.834, düzeltilmiş yöntemle 0.814.
3. **Asıl sorun referans penceresi.** Ana şok öncesi 100 günlük kare kutuya 2026-04-01 22:48 UTC'deki ayrı Mw 7.4 depremi (1.20°K, 126.23°D; ana şoka 515 km) ve onun artçı dizisi giriyor. Öncesi penceredeki 3211 olayın 2844'ü bu depremden sonra. Yayımlanan analiz `limit=2000` nedeniyle yalnız 2026-04-13 20:36'ya kadarki olayları kullanmış, yani b_ref büyük ölçüde Mw 7.4 artçılarından hesaplanmış.
4. Yayımlanan “KIRMIZI” sonuç eski kodla yeniden üretildi (R = 0.834; yayımlanan 0.844). Mw 7.4 dizisi referanstan çıkarıldığında sınıf iki yöntemle de **SARI**. Düzeltilmiş yöntemde R = 0.96–1.02; %95 aralıkları 1'i kapsıyor (Tablo 3).
5. Nokta tahmine dayalı sınıflama gürültülü. b değişmediği durumda 2000/550 olaylık pencerelerle yanlış kırmızı oranı %5–9 (Tablo 2). Belirsizlik karar zincirinde yer almalı.

## 2. Eski uygulamada saptanan sorunlar

| # | Sorun | Kanıt | Etki |
|---|---|---|---|
| S1 | `b_positive`: pozitif farkların ortalaması doğrudan kullanılıyor, `b = log10(e)/ortalama`. δMc çıkarılmıyor, ayrık düzeltme yok. | `ftls_background.py` 148–167 | b'de %7–14 düşük sapma (T1) |
| S2 | Tahminci karışması: `b_ref = b_ref_pos or b_ref_mle` ve aynısı b_after için. Bir tarafta b-positive sınırlar dışına düşerse oran iki farklı tahminciden hesaplanıyor. | 772–773 | Mindanao'da gerçekleşmedi; yapay testlerde de 0/2400. Risk yapısal olarak duruyor. |
| S3 | Belirsizlik karara girmiyor. Sınıf, nokta oranından eşiklerle belirleniyor. | 177–186 | Tablo 2 |
| S4 | `limit=2000`: iki pencere de kesiliyor (öncesi 3211, 100 günlük sonrası 2606 olay). | EMSC sorgusu | Öncesi pencere 13 Nisan'da kesiliyor |
| S5 | Referans penceresi ayrı büyük dizileri dışlamıyor. 560 km'lik kare kutu Mw 7.4 dizisini içeriyor. | Bölüm 4 | Sınıf değişiyor |
| S6 | Mekânsal seçim: kodda “GK74 yarıçapı 560 km” yazıyor, ama kare kutu kullanılıyor. GW19 ise faylanma boyutundan türetilen dikdörtgen bir hacim kullanıyor. 560 km değerinin kaynağı doğrulanamadı. | 36, 76–89 | Hacim, yöntemin özgün tanımından farklı |
| S7 | Büyüklük heterojenliği: olayların %94'ü (öncesi) ve %88'i (sonrası) EMSC genel tipi “m”. Bunlar dönüştürülmüyor. mb'ler Scordilis ile dönüştürülüyor ve 0.1 ızgarasının dışına düşüyor (öncesi 169 olay). Eski `b_positive` bu değerleri yuvarlamadan farkta kullanıyor. | Katalog sayımı | b-positive karışık tipli farklarda yanlı olabilir. Bu nicelendirilmedi. |

## 3. Düzeltilmiş referans tahminci

- **b-positive** (van der Elst 2021): zaman sırasındaki ardışık olaylar için d = mᵢ − mᵢ₋₁ hesaplanıyor ve yalnız d ≥ δMc olan farklar tutuluyor. Varsayılan δMc = Δm = 0.1 (seismostats varsayılanı).
- **Ayrık ML:** β = ln(1 + Δm / (d̄ − δMc)) / Δm, b = β / ln 10 (Tinti & Mulargia 1987). Büyüklükler fark alınmadan önce 0.1 ızgarasına yuvarlanıyor.
- **Aynı tahminci iki tarafta:** geri düşme (fallback) yok.
- **Belirsizlik:** pozitif farkların önyüklemesi (2000 tekrar, bağımsızlık varsayımıyla). Oran için %95 aralığı ve P(KIRMIZI), P(SARI), P(YEŞİL) veriliyor.
- **Karşılaştırma tahmincisi:** b-more-positive (Lippiello & Petrillo 2024). Yalnız karşılaştırma için kullanıldı, ana tahminci değil.
- **Bağımsız sınama:** seismostats 1.0.1 `BPositiveBValueEstimator` ve `ClassicBValueEstimator` ile b = 0.7 / 1.0 / 1.3 için sonuçlar birebir aynı (0.7028, 1.0114, 1.3068).

## 4. Yapay katalog testleri

**Tablo 1. Durağan GR kataloğunda tahminci sapması** (500 tekrar, Mc = 2.5, Δm = 0.1; `T1_yanlilik.csv`)

| Gerçek b | N | Eski b-positive | Düzeltilmiş b-positive | Aki–Utsu (MAXC+0.2) | Eski MLE (MAXC) |
|---|---|---|---|---|---|
| 0.7 | 2000 | 0.646 (%−7.7) | 0.699 (%−0.1) | 0.701 | 0.699 |
| 1.0 | 2000 | 0.893 (%−10.7) | 0.999 (%−0.1) | 0.999 | 0.995 |
| 1.3 | 2000 | 1.122 (%−13.7) | 1.298 (%−0.1) | 1.298 | 1.290 |
| 1.0 | 550 | 0.897 (%−10.3) | 1.005 (%+0.5) | 1.006 | 1.001 |

**Tablo 2. Sınıflama sıklıkları** (öncesi N = 2000, sonrası N = 550, 400 tekrar; `T2_siniflandirma.csv`)

| b_ref | Gerçek oran | Eski K / S / Y | Düzeltilmiş K / S / Y | Düzeltilmiş, “üst %95 < 0.90” kuralıyla K |
|---|---|---|---|---|
| 1.0 | 1.0 | 0.05 / 0.90 / 0.06 | 0.07 / 0.85 / 0.08 | 0.00 |
| 1.0 | 0.8 | 0.93 / 0.07 / 0.00 | 0.94 / 0.06 / 0.00 | 0.36 |
| 1.0 | 1.2 | 0.00 / 0.13 / 0.87 | 0.00 / 0.10 / 0.90 | — |
| 0.7 | 1.0 | 0.07 / 0.86 / 0.07 | 0.09 / 0.83 / 0.08 | 0.00 |

Durağan katalogda oran üzerinde eski ve yeni yöntem benzer davranıyor, çünkü yanlılık oranda büyük ölçüde sadeleşiyor. İki yöntemde de nokta kuralıyla yanlış kırmızı oranı %5–9. Aralığa dayalı kural yanlış kırmızıyı sıfırlıyor, ama gerçek %20 düşüşü yalnız yaklaşık üçte bir olasılıkla yakalıyor. Bu, eşik ile belirsizlik arasında açık bir karar gerektiriyor.

**Tablo 3a. Kısa süreli eksiklik (STAI) altında sapma.** M 7.8 artçı dizisi; Omori–Utsu p = 1.1, c = 0.01 gün; gerçek b = 1.0; Mc(t) = max(2.5, M − 4.5 − 0.75 log t); 200 tekrar; `T3_stai.csv`.

| Pencere | Eski b-positive | Düzeltilmiş b-positive | b-more-positive | Aki–Utsu (MAXC+0.2) | Eski MLE (MAXC) |
|---|---|---|---|---|---|
| 5.5 gün | %−10.5 | %+0.2 | %+0.5 | %−28.9 | %−33.9 |
| 100 gün | %−10.7 | %−0.04 | %+0.01 | %−29.2 | %−32.8 |

Düzeltilmiş b-positive STAI'ye karşı dayanıklı. Klasik Mc + MLE ise belirgin biçimde yanlı. Not: STAI parametreleri bu test için seçilmiş bir senaryodur, Mindanao için kalibre edilmemiştir.

## 5. Mindanao 2026 (M 7.8, 2026-06-07 01:44:55 UTC)

**Veri:** EMSC FDSN; kare kutu ±560/111.32° (eski kodla aynı); M ≥ 2.5. Öncesi pencere 2026-02-27T01:44:55 – 2026-06-07T01:44:54 (3211 olay), sonrası pencere 2026-06-07T01:44:56 – 2026-09-15T01:44:55 (2606 olay). Sayfalama yapılmış, kesme yok. 5.5 günlük pencere yayımlanan analiz zamanında (2026-06-12 12:55 UTC) bitiyor ve 593 olay içeriyor; yayımlanan sayı 550. Aradaki fark büyük olasılıkla EMSC katalog revizyonlarından kaynaklanıyor.

**Tablo 3b. Eski ve düzeltilmiş yöntem.** Düzeltilmiş sütunlarda %95 önyükleme aralıkları köşeli parantez içinde; n = pozitif fark sayısı.

| Senaryo | Olay (öncesi/sonrası) | Eski: b_ref / b_after → R, sınıf | Düzeltilmiş b_ref | Düzeltilmiş b_after | Düzeltilmiş R | P(K/S/Y) |
|---|---|---|---|---|---|---|
| Yayımlanan değerler | 2000 / 550 | 0.731 / 0.624 → 0.844 KIRMIZI | — | — | — | — |
| A. Yayımlananın kopyası (öncesi ilk 2000, sonrası 5.5 g) | 2000 / 593 | 0.730 / 0.609 → 0.834 KIRMIZI | 0.800 [0.750, 0.853] n919 | 0.651 [0.584, 0.729] n285 | 0.814 [0.717, 0.931] | 0.93 / 0.07 / 0.00 |
| B. Öncesi tam, sonrası 5.5 g | 3211 / 593 | 0.728 / 0.609 → 0.837 KIRMIZI | 0.797 [0.759, 0.841] n1491 | 0.651 | 0.817 [0.723, 0.920] | 0.94 / 0.06 / 0.00 |
| C. Öncesi tam, sonrası 100 g | 3211 / 2606 | 0.728 / 0.623 → 0.856 KIRMIZI | 0.797 | 0.671 [0.637, 0.708] n1243 | 0.841 [0.783, 0.904] | 0.97 / 0.04 / 0.00 |
| D1. Öncesi yalnız Mw 7.4'ten önce, sonrası 5.5 g | 367 / 593 | 0.611* / 0.609 → 0.997 SARI | 0.659 [0.585, 0.758] n170 | 0.651 | 0.989 [0.833, 1.159] | 0.15 / 0.76 / 0.09 |
| D1. Aynı, sonrası 100 g | 367 / 2606 | → 1.020 SARI | 0.659 | 0.671 | 1.018 [0.880, 1.159] | 0.05 / 0.84 / 0.12 |
| D2. Mw 7.4'ün 100 km çevresi (sonrası) çıkarılmış, sonrası 5.5 g | 1022 / 593 | 0.628* / 0.609 → 0.970 SARI | 0.678 [0.629, 0.737] n474 | 0.651 | 0.960 [0.840, 1.098] | 0.19 / 0.79 / 0.02 |
| D2. Aynı, sonrası 100 g | 1022 / 2606 | → 0.992 SARI | 0.678 | 0.671 | 0.989 [0.895, 1.088] | 0.04 / 0.96 / 0.01 |
| E. 560 km daire, sonrası 5.5 g | 2959 / 584 | 0.733 / 0.605 → 0.825 KIRMIZI | 0.803 [0.760, 0.850] | 0.648 | 0.806 [0.710, 0.917] | 0.96 / 0.04 / 0.00 |
| E. 300 km daire, sonrası 5.5 g | 324 / 518 | 0.683 / 0.607 → 0.889 KIRMIZI | 0.742 [0.633, 0.878] n144 | 0.649 | 0.875 [0.710, 1.063] | 0.60 / 0.39 / 0.01 |
| E. 150 km daire, sonrası 5.5 g | 56 / 476 | 0.556 / 0.598 → 1.076 SARI | 0.595 [0.405, 0.994] n27 | 0.638 | 1.073 [0.631, 1.59] | belirsiz |
| E. 100 km daire | 20 / 401 | HESAPLANAMADI | n = 8 | — | anlamsız | — |

\* D1 ve D2'de eski yöntemin b-positive değeri 0.3–2.5 aralığında. Yine de b_ref ile b-positive (0.611 / 0.628) ve MLE (0.726 / 0.724) farklı değerler veriyor.

**b-more-positive:** öncesi tam 0.792, D1 0.705, D2 0.696, sonrası 5.5 g 0.728, sonrası 100 g 0.709. Yön b-positive ile aynı. Mw 7.4 dizisi dahil edildiğinde referans yükseliyor.

**Yorum:**
- Mw 7.4 dizisi referansa girdiğinde b_ref şişiyor. Bu, FTLS'in kendi hipoteziyle de tutarlı: artçı dizilerinin b değeri genellikle arka plandan yüksek. Bu durumda oran yapay olarak düşüyor.
- Temiz bir referansla oran 1'e yakın ve aralık iki eşiği de kapsıyor. Mevcut veriyle Mindanao için **anlamlı bir b düşüşü gösterilemiyor**.
- Daha dar yarıçaplarda referans için yeterli olay kalmıyor (150 km'de 27 pozitif fark). Küresel EMSC kataloğunun eşiği (Mc ≈ 3.0–3.5) bu açık deniz ve orta derinlikteki olay için yöntemin çözünürlüğünü sınırlıyor.

## 6. Belirsizlik değerlendirmesi

- **İstatistiksel:** önyükleme aralıkları referans için ±%5–15, 5.5 günlük sonrası pencere için yaklaşık ±%11. Oran aralığının genişliği 0.15–0.33.
- **Önyüklemede dikkate alınmayanlar:** olaylar arası bağımlılık (kümelenme), katalog revizyonları (550 → 593), büyüklük tipi karışımı (S7), δMc seçimi.
- **Yapısal (baskın):** referans penceresinin ve hacmin tanımı. Sınıfı değiştiren etken istatistiksel gürültü değil, bu seçim (Tablo 3b, A–C ile D satırları).
- **Ölçülmedi:** δMc > Δm duyarlılığı, mb–Mw dönüşümünün etkisi, GW19 dikdörtgen hacmi. Bunlar Aşama 1'de ele alınmalı.

## 7. Aşama 1 için karar gerektiren noktalar

1. **Referans tanımı:** ayrı büyük dizilerin dışlanması (zaman kesmesi veya uzay–zaman maskesi) ve referans için en az kaç pozitif fark gerektiği.
2. **Hacim:** GW19/Gulia 2024'teki fay boyutuna dayalı dikdörtgen hacme geçiş mi, yoksa açıkça belgelenmiş bir yarıçap mı? 560 km'nin kaynağı belgelenemedi.
3. **Sınıflama kuralı:** nokta oranı ya da aralığa dayalı kural; aralık eşikleri kapsıyorsa “belirsiz” durumu. Tablo 2'deki yanlış alarm / güç dengesi göz önünde tutulmalı.
4. **Veri:** `limit=2000` yerine sayfalama; büyüklük tipi politikası; küresel katalogda sonucun “deneysel” etiketiyle sunulması.
5. **Yayımlanmış Mindanao “KIRMIZI” sonucu:** bu not mevcut yayına dokunmuyor. Güncelleme yapılıp yapılmayacağı ayrı bir karardır; Blogger'a yayın açık onay gerektirir.

## 8. Yeniden üretilebilirlik

- **Kod:** `ftls_ref.py`, sha256 `d1bea1abc8f2810c07c9176abe216a2c05c293972b18649a7e075755b3ca1bc9`.
- **Yapay testler:** Claude Science Python ortamı (numpy, seismostats 1.0.1); tohum 20261212.
- **Mindanao hesapları:** aynı dosya (sha256 eşleşmesi doğrulandı) tarayıcıda Pyodide 0.27.2 / numpy 2.0.2 ile çalıştırıldı. Çalışma ortamının ağı EMSC'ye erişemediği için EMSC verisi tarayıcıda işlendi. Ham katalog bu nota eklenmedi. EMSC sorgusu yeniden çalıştırıldığında katalog revizyonları nedeniyle küçük farklar beklenir.
- **Tablolar:** `T1_yanlilik.csv`, `T2_siniflandirma.csv`, `T3_stai.csv`.

## 9. Kaynakça (DOI'ler Crossref ile doğrulandı; geri çekme kaydı yok)

- [Gulia & Wiemer 2019](https://doi.org/10.1038/s41586-019-1606-4) (tam okunmadı). *Nature* 574, 193–199.
- [van der Elst 2021](https://doi.org/10.1029/2020JB021027) (tam okunmadı). *JGR Solid Earth* 126(2), e2020JB021027.
- [Gulia vd. 2024](https://doi.org/10.1785/0220240163) (tam okunmadı). *SRL* 95(6), 3579–3592.
- [Gulia, Wiemer & Vannucci 2020](https://doi.org/10.1785/0220190307) (tam okunmadı). *SRL* 91(5), 2828–2842.
- [Dascher-Cousineau, Lay & Brodsky 2020](https://doi.org/10.1785/0220200082) (tam okunmadı). *SRL* 91, 2843–2850.
- [Gulia & Wiemer 2021](https://doi.org/10.1785/0220200428) (tam okunmadı). Yorum, *SRL* 92(5), 3251–3258.
- [Dascher-Cousineau, Lay & Brodsky 2021](https://doi.org/10.1785/0220210059) (tam okunmadı). Yanıt, *SRL*.
- [Lippiello & Petrillo 2024](https://doi.org/10.1029/2023JB027849) (tam okunmadı). *JGR Solid Earth*.
- [Tinti & Mulargia 1987](https://doi.org/10.1785/BSSA0770062125) (tam okunmadı). *BSSA* 77(6).
- [Shi & Bolt 1982](https://doi.org/10.1785/BSSA0720051677) (tam okunmadı). *BSSA* 72(5).
- [Wiemer & Wyss 2000](https://doi.org/10.1785/0119990114) (tam okunmadı). *BSSA* 90(4).
- [Helmstetter, Kagan & Jackson 2006](https://doi.org/10.1785/0120050067) (tam okunmadı). *BSSA* 96(1).
- [Gardner & Knopoff 1974](https://doi.org/10.1785/BSSA0640051363) (tam okunmadı). *BSSA* 64(5).
- [Scordilis 2006](https://doi.org/10.1007/s10950-006-9012-4) (tam okunmadı). *J. Seismol.* 10.
- Aki, K. (1965). *Bull. Earthq. Res. Inst.* 43, 237–239 (DOI yok).
- seismostats 1.0.1 (Python paketi, PyPI).

“Tam okunmadı” işaretli kaynaklarda yöntem tanımları özetlerden ve seismostats belgelerinden alındı. GW19 ve Gulia 2024'ün yöntem bölümleri Aşama 1 kararlarından önce tam metinden doğrulanmalıdır.
