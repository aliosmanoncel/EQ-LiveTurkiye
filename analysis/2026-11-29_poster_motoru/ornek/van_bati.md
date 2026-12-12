# Örnek poster metni — Van-batı

Motor: `poster-motoru/2.0.0 (2026-11-29)` · Olgular: `olgular/van_bati.json` (scripts/fixtures/gk74_ctx_van_bati_catalog.json; kaynak SHA-256 `dfe2c9cc6270…`)

## Türkçe

**Başlık:** Van-batı: b-Değerinin Zamansal Değişimi ve Frekans–Büyüklük Dağılımı (1935–2026)  
**Alt satır:** Bölgesel, betimleyici ve geriye dönük analiz

**Giriş:** **Soru:** Van-batı bölgesinde b-değeri 1935–2026 döneminde nasıl değişti ve bu değişimin ne kadarı katalog özelliklerinden (tamlık, büyüklük türü, kümelenme) kaynaklanıyor olabilir? **Amaç:** b-değerinin zaman içindeki değişimini belirsizlikleriyle birlikte betimlemek. Analiz geriye dönüktür; nedensellik ya da öngörü iddiası taşımaz.

**Ana mesaj:** Van-batı: b = 0,96 [0,92–1,00]; b(t) 1935–2026 için betimleyici olarak sunulmuştur.

**Sonuçlar** (poster sırası):

- `K7-C-tasma` **Zamansal pencere:** Ortalama zaman damgasıyla gösterilen bazı pencereler sonraki depremleri içermektedir (10 pencere bölgenin en büyük olayını (M7,4, 23 Ekim 2011) içerip ondan önceye çizildi; en erkeni 218 gün önce). Bu sonuçlar öncül deprem göstergesi olarak yorumlanmamalıdır.
- `S-sinirliliklar` **Sınırlılıklar:** Tek ve sabit Mc kullanıldı; tamlık zamanla değişirse b(t) yanlı olabilir. Katalog karışık büyüklük türleri içerir (ml %67, md %24, mb %7, mw %1, diğer); ölçek farkları b(t)'de basamak üretebilir. 1935–1997 arasında yalnız 115 seyrek kayıt (ISC) var; ilk b(t) pencereleri bu kayıtları içerir (ilk pencere 1935–1997). Analiz dönemini yoğun kayıt dönemiyle (1998–2026) sınırlamak için zaman penceresi daraltılabilir. 335 olayın büyüklüğü Mw'ye dönüştürülmüştür; dönüşüm belirsizliği b'ye yansır. Kümesizleştirme uygulanmadı; artçı dizileri ve kısa süreli artçı eksikliği (STAI) b(t)'yi etkiler.

**Veri ve yöntem özeti** (posterin Veri ve Yöntem kutusunda zaten var):

- `K2-donem` **Veri:** Tarihsel Katalog (ISC+EMSC, statik); katalog dönemi 1 Mayıs 1935 – 14 Temmuz 2026; analiz dönemi (M ≥ 3,2) 1935–2026; Şekil 3 ekseni 1935–2026; 4.468 olay, M 3,0–7,3; kaynaklar: EMSC 1998–2026 (4.353), ISC 1935–1997 (115); büyüklük türleri: ml %67, md %24, mb %7, mw %1, diğer; kümesizleştirme uygulanmadı (artçılar dahil).
- `K3-mc-b` **Mc ve b:** Mc = 3,2 (maksimum eğrilik + 0,2); b = 0,96 [0,92–1,00] (Aki–Utsu, N(≥Mc) = 2.745). b(t): 100 olaylık kayan pencere, adım 10, 265 pencere.

**Büyük depremler (M ≥ 6):** 19 Ağustos 1966 M6,8 · 24 Kasım 1976 M7,0 · 23 Ekim 2011 M7,4 (Ms 7,3)

**Tetiklenen kurallar:** `K0-baslik`, `K1-giris`, `K2-donem`, `K3-mc-b`, `K4-buyuk`, `K7-C-tasma`, `S1-tamlik`, `S2-tur`, `S5-erken`, `S3-donusum`, `S4-kume`, `S-sinirliliklar` · **Yasaklı iddia denetimi:** temiz

## English

**Başlık:** Van-batı: Temporal Variation of the b-Value and the Frequency–Magnitude Distribution (1935–2026)  
**Alt satır:** Regional, descriptive and retrospective analysis

**Giriş:** **Question:** How did the b-value in the Van-batı region change during 1935–2026, and how much of this change may arise from catalogue properties (completeness, magnitude type, clustering)? **Aim:** to describe the temporal variation of the b-value with its uncertainties. The analysis is retrospective and makes no causal or forecasting claim.

**Ana mesaj:** Van-batı: b = 0.96 [0.92–1.00]; b(t) is presented descriptively for 1935–2026.

**Sonuçlar** (poster sırası):

- `K7-C-tasma` **Temporal window:** some windows plotted at their mean time contain later earthquakes (10 windows contain the region's largest event (M7.4, 23 October 2011) but are plotted before it; the earliest 218 days before). These results should not be interpreted as an earthquake precursor.
- `S-sinirliliklar` **Limitations:** A single, fixed Mc was used; b(t) may be biased if completeness changes over time. The catalogue mixes magnitude types (ml 67%, md 24%, mb 7%, mw 1%, other); scale differences can produce steps in b(t). Only 115 sparse records (ISC) exist for 1935–1997; the first b(t) windows include them (first window 1935–1997). The time window can be narrowed to the dense-recording period (1998–2026). 335 magnitudes were converted to Mw; conversion uncertainty propagates into b. No declustering was applied; aftershock sequences and short-term aftershock incompleteness (STAI) affect b(t).

**Veri ve yöntem özeti** (posterin Veri ve Yöntem kutusunda zaten var):

- `K2-donem` **Data:** Historical catalogue (ISC+EMSC, static); catalogue period 1 May 1935 – 14 July 2026; analysis period (M ≥ 3.2) 1935–2026; Fig. 3 axis 1935–2026; 4,468 events, M 3.0–7.3; sources: EMSC 1998–2026 (4,353), ISC 1935–1997 (115); magnitude types: ml 67%, md 24%, mb 7%, mw 1%, other; not declustered (aftershocks included).
- `K3-mc-b` **Mc and b:** Mc = 3.2 (maximum curvature + 0.2); b = 0.96 [0.92–1.00] (Aki–Utsu, N(≥Mc) = 2,745). b(t): 100-event moving windows, step 10, 265 windows.

**Büyük depremler (M ≥ 6):** 19 August 1966 M6.8 · 24 November 1976 M7.0 · 23 October 2011 M7.4 (Ms 7.3)

**Tetiklenen kurallar:** `K0-baslik`, `K1-giris`, `K2-donem`, `K3-mc-b`, `K4-buyuk`, `K7-C-tasma`, `S1-tamlik`, `S2-tur`, `S5-erken`, `S3-donusum`, `S4-kume`, `S-sinirliliklar` · **Yasaklı iddia denetimi:** temiz

