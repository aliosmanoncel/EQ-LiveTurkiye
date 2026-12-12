# Örnek poster metni — İzmit-doğu

Motor: `poster-motoru/2.0.0 (2026-11-29)` · Olgular: `olgular/izmit_dogu_anasok.json` (scripts/fixtures/gk74_ctx_izmit_dogu_catalog.json; kaynak SHA-256 `dfe2c9cc6270…`)

## Türkçe

**Başlık:** İzmit-doğu: b-Değerinin Zamansal Değişimi ve Frekans–Büyüklük Dağılımı (1939–2026)  
**Alt satır:** Kullanıcının seçtiği ana şok: M7,4, 22 Temmuz 1967 (seyrek kayıt döneminde) · betimleyici, geriye dönük analiz

**Giriş:** **Soru:** İzmit-doğu bölgesinde b-değeri 1939–2026 döneminde nasıl değişti ve bu değişimin ne kadarı katalog özelliklerinden (tamlık, büyüklük türü, kümelenme) kaynaklanıyor olabilir? **Amaç:** b-değerinin zaman içindeki değişimini belirsizlikleriyle birlikte betimlemek. Analiz geriye dönüktür; nedensellik ya da öngörü iddiası taşımaz.

**Ana mesaj:** M7,4 öncesi dönem için katalog verisi yetersizdir; b(t) yalnızca betimleyicidir.

**Sonuçlar** (poster sırası):

- `K8-once-hesaplanamadi` **Ana şok öncesi:** Seçilen olay (M7,4, 22 Temmuz 1967) seyrek kayıt döneminde yer alır; M7,4 depreminden önce M ≥ 3,2 olay sayısı 7; en az 3 pencere gerektiğinden deprem öncesi b karşılaştırması yapılamadı.
- `S-sinirliliklar` **Sınırlılıklar:** Tek ve sabit Mc kullanıldı; tamlık zamanla değişirse b(t) yanlı olabilir. Katalog karışık büyüklük türleri içerir (md %78, ml %12, mb %8, mw %1, diğer); ölçek farkları b(t)'de basamak üretebilir. 1939–1997 arasında yalnız 90 seyrek kayıt (ISC) var; ilk b(t) pencereleri bu kayıtları içerir (ilk pencere 1939–1998). Analiz dönemini yoğun kayıt dönemiyle (1998–2026) sınırlamak için zaman penceresi daraltılabilir. 181 olayın büyüklüğü Mw'ye dönüştürülmüştür; dönüşüm belirsizliği b'ye yansır. Kümesizleştirme uygulanmadı; artçı dizileri ve kısa süreli artçı eksikliği (STAI) b(t)'yi etkiler.

**Veri ve yöntem özeti** (posterin Veri ve Yöntem kutusunda zaten var):

- `K2-donem` **Veri:** Tarihsel Katalog (ISC+EMSC, statik); katalog dönemi 15 Eylül 1939 – 10 Eylül 2026; analiz dönemi (M ≥ 3,2) 1939–2026; Şekil 3 ekseni 1939–2026; 2.266 olay, M 3,0–7,4; kaynaklar: EMSC 1998–2026 (2.176), ISC 1939–1997 (90); büyüklük türleri: md %78, ml %12, mb %8, mw %1, diğer; kümesizleştirme uygulanmadı (artçılar dahil).
- `K3-mc-b` **Mc ve b:** Mc = 3,2 (maksimum eğrilik + 0,2); b = 0,95 [0,90–1,01] (Aki–Utsu, N(≥Mc) = 1.162). b(t): 100 olaylık kayan pencere, adım 10, 107 pencere.

**Büyük depremler (M ≥ 6):** 20 Haziran 1943 M6,3 (MS 6,3) · 26 Mayıs 1957 M7,2 · 22 Temmuz 1967 M7,4 · 17 Ağustos 1999 M6,3 (mb 6,3) · 12 Kasım 1999 M6,1 (mb 6,0)

**Tetiklenen kurallar:** `K0-baslik`, `K1-giris`, `K2-donem`, `K3-mc-b`, `K4-buyuk`, `K8-once-hesaplanamadi`, `S1-tamlik`, `S2-tur`, `S5-erken`, `S3-donusum`, `S4-kume`, `S-sinirliliklar` · **Yasaklı iddia denetimi:** temiz

## English

**Başlık:** İzmit-doğu: Temporal Variation of the b-Value and the Frequency–Magnitude Distribution (1939–2026)  
**Alt satır:** User-selected mainshock: M7.4, 22 July 1967 (in the sparse-record era) · descriptive, retrospective analysis

**Giriş:** **Question:** How did the b-value in the İzmit-doğu region change during 1939–2026, and how much of this change may arise from catalogue properties (completeness, magnitude type, clustering)? **Aim:** to describe the temporal variation of the b-value with its uncertainties. The analysis is retrospective and makes no causal or forecasting claim.

**Ana mesaj:** Catalogue data before the M7.4 earthquake are insufficient; b(t) is descriptive only.

**Sonuçlar** (poster sırası):

- `K8-once-hesaplanamadi` **Before the mainshock:** the selected event (M7.4, 22 July 1967) lies in the sparse-record era; only 7 events with M ≥ 3.2 precede the M7.4 earthquake; at least 3 windows are needed, so no pre-earthquake b comparison was possible.
- `S-sinirliliklar` **Limitations:** A single, fixed Mc was used; b(t) may be biased if completeness changes over time. The catalogue mixes magnitude types (md 78%, ml 12%, mb 8%, mw 1%, other); scale differences can produce steps in b(t). Only 90 sparse records (ISC) exist for 1939–1997; the first b(t) windows include them (first window 1939–1998). The time window can be narrowed to the dense-recording period (1998–2026). 181 magnitudes were converted to Mw; conversion uncertainty propagates into b. No declustering was applied; aftershock sequences and short-term aftershock incompleteness (STAI) affect b(t).

**Veri ve yöntem özeti** (posterin Veri ve Yöntem kutusunda zaten var):

- `K2-donem` **Data:** Historical catalogue (ISC+EMSC, static); catalogue period 15 September 1939 – 10 September 2026; analysis period (M ≥ 3.2) 1939–2026; Fig. 3 axis 1939–2026; 2,266 events, M 3.0–7.4; sources: EMSC 1998–2026 (2,176), ISC 1939–1997 (90); magnitude types: md 78%, ml 12%, mb 8%, mw 1%, other; not declustered (aftershocks included).
- `K3-mc-b` **Mc and b:** Mc = 3.2 (maximum curvature + 0.2); b = 0.95 [0.90–1.01] (Aki–Utsu, N(≥Mc) = 1,162). b(t): 100-event moving windows, step 10, 107 windows.

**Büyük depremler (M ≥ 6):** 20 June 1943 M6.3 (MS 6.3) · 26 May 1957 M7.2 · 22 July 1967 M7.4 · 17 August 1999 M6.3 (mb 6.3) · 12 November 1999 M6.1 (mb 6.0)

**Tetiklenen kurallar:** `K0-baslik`, `K1-giris`, `K2-donem`, `K3-mc-b`, `K4-buyuk`, `K8-once-hesaplanamadi`, `S1-tamlik`, `S2-tur`, `S5-erken`, `S3-donusum`, `S4-kume`, `S-sinirliliklar` · **Yasaklı iddia denetimi:** temiz

