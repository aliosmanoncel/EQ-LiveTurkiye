# Örnek poster metni — Saimbeyli

Motor: `poster-motoru/2.0.0 (2026-11-29)` · Olgular: `olgular/saimbeyli_anasok.json` (scripts/fixtures/gk74_ctx_saimbeyli_catalog.json; kaynak SHA-256 `dfe2c9cc6270…`)

## Türkçe

**Başlık:** Saimbeyli: b-Değerinin Zamansal Değişimi ve Frekans–Büyüklük Dağılımı (1928–2026)  
**Alt satır:** Kullanıcının seçtiği ana şok: M7,8, 6 Şubat 2023 · betimleyici, geriye dönük analiz

**Giriş:** **Soru:** Saimbeyli bölgesinde b-değeri 1928–2026 döneminde nasıl değişti ve bu değişimin ne kadarı katalog özelliklerinden (tamlık, büyüklük türü, kümelenme) kaynaklanıyor olabilir? Seçilen M7,8 depreminin (6 Şubat 2023) öncesi ve sonrası ayrı raporlanır. **Amaç:** b-değerinin zaman içindeki değişimini belirsizlikleriyle birlikte betimlemek. Analiz geriye dönüktür; nedensellik ya da öngörü iddiası taşımaz.

**Ana mesaj:** M7,8 öncesi dönemde uzun süreli b-değeri azalması gözlenmiştir (öncül deprem göstergesi olarak yorumlanmamalıdır).

**Sonuçlar** (poster sırası):

- `K5-A-azalma` **Ana şok öncesi b(t):** İncelenen dönemde (2003–2019, 15,4 yıl) b-değerinde uzun süreli azalma gözlenmiştir (1,62 [1,33–1,98] → 0,99 [0,81–1,21]; fark %95 aralıklarının birleşiminden büyük). Bu değişimin fiziksel kökeni, katalog tamlığı ve büyüklük türü değişimleri açısından ayrıca değerlendirilmelidir.
- `K7-C-tasma` **Zamansal pencere:** Ortalama zaman damgasıyla gösterilen bazı pencereler sonraki depremleri içermektedir (10 pencere M7,8 ana şokunu içerip ondan önceye çizildi; en erkeni 597 gün önce). Bu sonuçlar öncül deprem göstergesi olarak yorumlanmamalıdır.
- `K6-B-artci` **Ana şok sonrası:** Ana şok sonrasında b-değerinde değişim gözlenmiştir (0,99 → 0,53; fark %95 aralıklarının birleşiminden büyük). Artçı deprem kümelenmesi ve küçük olayların eksik kaydedilmesi sonuçları etkileyebilir.
- `S-sinirliliklar` **Sınırlılıklar:** Tek ve sabit Mc kullanıldı; tamlık zamanla değişirse b(t) yanlı olabilir. Katalog karışık büyüklük türleri içerir (ml %61, md %30, mb %6, m %2, diğer); ölçek farkları b(t)'de basamak üretebilir. 1928–1997 arasında yalnız 90 seyrek kayıt (ISC) var; ilk b(t) pencereleri bu kayıtları içerir (ilk pencere 1928–1998). Analiz dönemini yoğun kayıt dönemiyle (1998–2026) sınırlamak için zaman penceresi daraltılabilir. 287 olayın büyüklüğü Mw'ye dönüştürülmüştür; dönüşüm belirsizliği b'ye yansır. Kümesizleştirme uygulanmadı; artçı dizileri ve kısa süreli artçı eksikliği (STAI) b(t)'yi etkiler.

**Veri ve yöntem özeti** (posterin Veri ve Yöntem kutusunda zaten var):

- `K2-donem` **Veri:** Tarihsel Katalog (ISC+EMSC, statik); katalog dönemi 23 Ağustos 1928 – 11 Eylül 2026; analiz dönemi (M ≥ 3,2) 1928–2026; Şekil 3 ekseni 1928–2026; 4.509 olay, M 3,0–7,8; kaynaklar: EMSC 1998–2026 (4.419), ISC 1928–1997 (90); büyüklük türleri: ml %61, md %30, mb %6, m %2, diğer; kümesizleştirme uygulanmadı (artçılar dahil).
- `K3-mc-b` **Mc ve b:** Mc = 3,2 (maksimum eğrilik + 0,2); b = 0,93 [0,90–0,97] (Aki–Utsu, N(≥Mc) = 2.867). b(t): 100 olaylık kayan pencere, adım 10, 277 pencere.

**Büyük depremler (M ≥ 6):** 6 Şubat 2023 M7,8 · 6 Şubat 2023 M6,7 · 6 Şubat 2023 M7,5 · 6 Şubat 2023 M6,1 (mb 6,0)

**Tetiklenen kurallar:** `K0-baslik`, `K1-giris`, `K2-donem`, `K3-mc-b`, `K4-buyuk`, `K5-A-azalma`, `K6-B-artci`, `K7-C-tasma`, `S1-tamlik`, `S2-tur`, `S5-erken`, `S3-donusum`, `S4-kume`, `S-sinirliliklar` · **Yasaklı iddia denetimi:** temiz

## English

**Başlık:** Saimbeyli: Temporal Variation of the b-Value and the Frequency–Magnitude Distribution (1928–2026)  
**Alt satır:** User-selected mainshock: M7.8, 6 February 2023 · descriptive, retrospective analysis

**Giriş:** **Question:** How did the b-value in the Saimbeyli region change during 1928–2026, and how much of this change may arise from catalogue properties (completeness, magnitude type, clustering)? Windows before and after the selected M7.8 earthquake (6 February 2023) are reported separately. **Aim:** to describe the temporal variation of the b-value with its uncertainties. The analysis is retrospective and makes no causal or forecasting claim.

**Ana mesaj:** In the period before the M7.8 mainshock, a long-term b-value decrease was observed (not to be interpreted as an earthquake precursor).

**Sonuçlar** (poster sırası):

- `K5-A-azalma` **b(t) before the mainshock:** A long-term decrease in the b-value was observed during the study period (2003–2019, 15.4 yr; 1.62 [1.33–1.98] → 0.99 [0.81–1.21]; difference exceeds the combined 95% CIs). Its physical origin should be assessed separately against catalogue completeness and magnitude-type changes.
- `K7-C-tasma` **Temporal window:** some windows plotted at their mean time contain later earthquakes (10 windows contain the M7.8 mainshock but are plotted before it; the earliest 597 days before). These results should not be interpreted as an earthquake precursor.
- `K6-B-artci` **After the mainshock:** a change in the b-value was observed after the mainshock (0.99 → 0.53; difference exceeds the combined 95% CIs). Aftershock clustering and the incomplete recording of small events may affect the results.
- `S-sinirliliklar` **Limitations:** A single, fixed Mc was used; b(t) may be biased if completeness changes over time. The catalogue mixes magnitude types (ml 61%, md 30%, mb 6%, m 2%, other); scale differences can produce steps in b(t). Only 90 sparse records (ISC) exist for 1928–1997; the first b(t) windows include them (first window 1928–1998). The time window can be narrowed to the dense-recording period (1998–2026). 287 magnitudes were converted to Mw; conversion uncertainty propagates into b. No declustering was applied; aftershock sequences and short-term aftershock incompleteness (STAI) affect b(t).

**Veri ve yöntem özeti** (posterin Veri ve Yöntem kutusunda zaten var):

- `K2-donem` **Data:** Historical catalogue (ISC+EMSC, static); catalogue period 23 August 1928 – 11 September 2026; analysis period (M ≥ 3.2) 1928–2026; Fig. 3 axis 1928–2026; 4,509 events, M 3.0–7.8; sources: EMSC 1998–2026 (4,419), ISC 1928–1997 (90); magnitude types: ml 61%, md 30%, mb 6%, m 2%, other; not declustered (aftershocks included).
- `K3-mc-b` **Mc and b:** Mc = 3.2 (maximum curvature + 0.2); b = 0.93 [0.90–0.97] (Aki–Utsu, N(≥Mc) = 2,867). b(t): 100-event moving windows, step 10, 277 windows.

**Büyük depremler (M ≥ 6):** 6 February 2023 M7.8 · 6 February 2023 M6.7 · 6 February 2023 M7.5 · 6 February 2023 M6.1 (mb 6.0)

**Tetiklenen kurallar:** `K0-baslik`, `K1-giris`, `K2-donem`, `K3-mc-b`, `K4-buyuk`, `K5-A-azalma`, `K6-B-artci`, `K7-C-tasma`, `S1-tamlik`, `S2-tur`, `S5-erken`, `S3-donusum`, `S4-kume`, `S-sinirliliklar` · **Yasaklı iddia denetimi:** temiz

