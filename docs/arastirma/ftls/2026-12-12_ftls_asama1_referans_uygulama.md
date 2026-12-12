# FTLS Aşama 1: Bilimsel referans uygulaması (Python) ve testler

**Tarih:** 2026-12-12. **Karar dayanağı:** kullanıcı onayı (K1–K5 ve ek koşullar), 23:39 TSİ.

**Kapsam:**
- **Var:** Python referans uygulaması, yapay katalog testleri, Mindanao karşılaştırması.
- **Yok:** JavaScript, `index.html` değişikliği, EQ-Live entegrasyonu, Blogger değişikliği.
- **Dokunulmayanlar:** Omori–Utsu, p, c, K, b(t) ve Mc hesapları. Bu PR bunları içeren hiçbir dosyayı değiştirmiyor.

> Bu çalışma deneysel bir araştırma göstergesidir. Deprem tahmini veya resmî uyarı değildir.

## 1. Dosyalar

| Dosya | İçerik |
|---|---|
| `scripts/ftls/ftls_asama1.py` | Gulia vd. (2024) adım 1–7 ve K1–K5 |
| `scripts/ftls/sentetik.py` | Yapay katalog üreticisi |
| `scripts/ftls/test_ftls_asama1.py` | 33 test (pytest) |
| `scripts/ftls/ftls_asama0_ref.py` | Aşama 0 kodu; eski algoritmanın birebir kopyası dahil (sha256 `d1bea1ab…`) |
| `.github/workflows/ftls-referans.yml` | Yalnız `scripts/ftls/**` değişince çalışan CI |
| `docs/arastirma/ftls/` | Aşama 0 notu, yöntem karşılaştırma eki, bu not, `veri/*.csv` |

## 2. Kararların uygulanması

| Karar | Uygulama | Kaynak / durum |
|---|---|---|
| **K1** Referans | Kutu içinde, T0'dan ana şoka kadar. ≥150 olay varsa 150 olaylık kayan pencerelerde b-positive ve ortalaması; <150 ise hiposantra en yakın 150 olay. M6+ ve sonrası çıkarılıyor. | Gulia vd. 2024, adım 4. Birden çok M6+ varsa ilkinden kesiliyor (S2, belgelenmiş seçim). |
| **K2** Hacim | Wells & Coppersmith (1994) Tablo 2A'dan RLD ve RW; düzlem her yönde ve düzleme dik 3 km genişletiliyor. İlk saatte en çok artçı içeren düzlem seçiliyor; eşitlikte ikinci saat de sayılıyor. 560 km kullanılmıyor. | Katsayılar tam metinden doğrulandı. Kutu hiposantr merkezli (S1, seçim). Kayma türü WC94 kuralıyla belirleniyor; 2024'teki Frohlich eşikleri doğrulanamadığı için bu belgelenmiş bir sapma. |
| **K3** Tahminci | b-positive, δMc = Δm = 0.1, ayrık ML. İki dönemde aynı tahminci; geri düşme yok. Sonrası pencerelerinde MAXC + 0.2 ön-kesmesi, en az 50 pozitif fark, 300 olaylık pencere, ilk saat dışlanıyor. | van der Elst 2021 Ek A (δMc ≥ 2δ; A3 ≡ Tinti–Mulargia); seismostats 1.0.1 ile birebir aynı; Gulia vd. 2024 adım 5. |
| **K4** Sınıflama | Dört sınıf: ≥110 yeşil; 100–110 sarı; 90–100 turuncu; <90 kırmızı. Durum her 12 saatte, nihai durum 72. saatte. %95 aralığı gösteriliyor; aralık iki sınıfa yayılıyorsa `kesin=False`. | Gulia vd. 2024 adım 6–7. Aralık yaklaşık önyüklemeyle hesaplanıyor (S3) ve karara girmiyor. |
| **K5** Kapsam | M ≥ 6.0, derinlik ≤ 40 km, yerel katalog, belirlenmiş T0 ve Mc_overall, iki düğüm düzlemi. Biri eksikse `UYGULANAMAZ` ve nedenleri. | Türkiye için T0 ve Mc_overall varsayılan değer almıyor; kaynak araştırması bekliyor. |
| **Adım 7** Daha büyük ikinci olay | GK74 alanı (depodaki `decluster_gk74.gk_window`, değiştirilmeden) ve 3 ay içinde: 72 saatten önceyse o ana kadarki Δb; sonraysa "yeni analiz gerekir" notu. | Gulia vd. 2024. |

## 3. Testler (33/33 geçti)

- **Tahminci:** kapalı biçim; sapmasızlık (b = 0.7 / 1.0 / 1.3); seismostats ile 1e-9 göreli farkla eşitlik; sıfır farkların dışlanması.
- **Sınıf sınırları:** 89.99 / 90 / 99.99 / 100 / 109.99 / 110; kesinlik bayrağı.
- **Geometri:** WC94 katsayıları; kayma türü sınıflaması; kutu sınırı (2.9 km içeride, 3.1 km dışarıda).
- **K5:** M 5.9, 50 km derinlik, yerel olmayan katalog, eksik T0 / Mc / düzlem → `UYGULANAMAZ`. Mindanao → `UYGULANAMAZ`.
- **K1:** arka plandaki b = 1.5'lik M6.5 dizisi çıkarılıyor ve b_ref yaklaşık 1.0 kalıyor. Çıkarılmasaydı b_ref 0.15'ten fazla şişerdi. Yetersiz olayda en yakın 150 olaya geçiliyor.
- **Uçtan uca:** b_after = 1.25 → YEŞİL. Erken yeşil kuralı kapalıyken %20 düşüşte Δb ≈ 80 (kırmızı veya turuncu), %30 düşüşte KIRMIZI. İlk saat dışlanıyor, pencere 300 olay, en az 50 fark. Daha büyük ikinci olay ufku kesiyor.

## 4. Önemli bulgu: "tek Δb ≥ %110 → dur, yeşil" kuralı

Gulia vd. 2024'teki adım 6 harfiyen uygulandığında, örtüşen yüzlerce pencereden yalnız birinin %110'u aşması sonucu yeşile çeviriyor. Pencere başına yaklaşık 60–130 pozitif fark olduğundan tek pencere gürültüsü ±%15–20 düzeyinde.

**Tablo A1. Yapay dizilerde sınıf oranları** (40 tekrar; b_ref = 1.0; `veri/A1_sinif_oranlari.csv`)

| STAI | Gerçek b_after | Adım 6 harfiyen: K / T / S / Y | Erken yeşil kapalı: K / T / S / Y |
|---|---|---|---|
| var | 0.8 (−%20) | 0.78 / 0 / 0 / **0.23** | 0.95 / 0.05 / 0 / 0 |
| var | 1.0 (değişim yok) | 0.05 / 0.05 / 0 / **0.90** | 0.08 / 0.48 / 0.38 / 0.08 |
| var | 1.2 (+%20) | 0 / 0 / 0 / 1.00 | 0 / 0 / 0.15 / 0.85 |
| yok | 0.8 | 0.88 / 0 / 0 / 0.13 | 0.98 / 0.03 / 0 / 0 |
| yok | 1.0 | 0 / 0 / 0 / **1.00** | 0.03 / 0.50 / 0.45 / 0.03 |
| yok | 1.2 | 0 / 0 / 0 / 1.00 | 0 / 0 / 0.10 / 0.90 |

**Yorum:**
- Harfiyen uygulamada b değişmediğinde sonuç %90–100 YEŞİL. Gerçek %20 düşüşte %13–23 yanlış YEŞİL var.
- Yapay dizilerdeki pencere sayısı ve olay yoğunluğu gerçek yerel kataloglardan farklı olabilir. Bu yüzden oranlar sayısal olarak genellenemez, ama yönü açık.
- Makaledeki ifade belki farklı bir uygulamayı (örneğin 12 saatlik ortalamaya uygulanan bir eşik) kastediyor. Bu ancak özgün kodla doğrulanabilir (kod DOI'si 10.3929/ethz-b-000357449; incelenmedi).
- **Kod varsayılanı protokolün kendisi** (`erken_yesil=True`). Varyant yalnız karşılaştırma için.

## 5. Mindanao 2026 (M 7.8): karşılaştırmalı kayıt

| Değerlendirme | Sonuç | Not |
|---|---|---|
| Yayımlanan (seismo-report, 2026-06-12) | **KIRMIZI**, R = 0.844 | Eski algoritma; b_ref Mw 7.4 dizisiyle kirli; `limit=2000` |
| Aşama 0, eski kodla yeniden üretim | KIRMIZI, R = 0.834 | EMSC revizyonları nedeniyle sonrası 593 olay (yayımlanan 550) |
| Aşama 0, düzeltilmiş b-positive, kirli referans | R = 0.814 [0.717, 0.931] | Referans kirliliği giderilmedi |
| Aşama 0, 2024'ün M6+ kuralı (D1: Mw 7.4 öncesi) | R = 0.989 [0.833, 1.159]. Eski 3 sınıflı ölçekte SARI; 4 sınıflı ölçekte TURUNCU, **kesin değil** (aralık 90, 100 ve 110 eşiklerini kapsıyor) | Anlamlı b düşüşü gösterilemiyor |
| **Aşama 1 (K5)** | **UYGULANAMAZ** | Derinlik 50 km (> 40); yerel katalog yok (küresel EMSC); T0 ve Mc_overall belirlenmemiş |

**Sonuç:** Yayımlanan KIRMIZI sonuç desteklenmiyor. Aşama 1 kurallarıyla Mindanao bu yöntemin kapsamı dışında. Blogger yayını değiştirilmedi; değiştirilip değiştirilmeyeceği ayrı karar.

## 6. JavaScript'e geçmeden önce açık konular

1. Adım 6'daki erken yeşil kuralı (Bölüm 4): özgün kodla doğrulama ve uygulanacak biçime karar.
2. Frohlich (1992, 2001) sınıflama eşikleri. Şu an WC94 kayma açısı kuralı kullanılıyor.
3. Türkiye yerel kataloğu: kaynak, T0 ve Mc_overall. Bunlar araştırılmadan seçilmeyecek.
4. Kutu yerleşimi (S1) ve birden çok M6+ olayının ele alınışı (S2): özgün kodla doğrulama.
5. Gerçek bir Türkiye dizisinde pseudo-prospektif deneme; yalnız madde 3 tamamlandıktan sonra.

## 7. Kaynaklar

- Gulia, L., Wiemer, S., Biondini, E., Enescu, B., Vannucci, G. (2024). *SRL* 95(6), 3579–3592. doi:10.1785/0220240163 (tam metin, Zotero).
- Gulia, L., Wiemer, S. (2019). *Nature* 574, 193–199. doi:10.1038/s41586-019-1606-4 (tam metin, ETH).
- van der Elst, N. J. (2021). *JGR Solid Earth* 126(2), e2020JB021027. doi:10.1029/2020JB021027 (Ek A, Zotero).
- Wells, D. L., Coppersmith, K. J. (1994). *BSSA* 84(4), 974–1002 (Tablo 2A, tam metin).
- Tinti, S., Mulargia, F. (1987). *BSSA* 77(6). doi:10.1785/BSSA0770062125.
- Gardner, J. K., Knopoff, L. (1974). *BSSA* 64(5). doi:10.1785/BSSA0640051363. Depoda mevcut `gk_window` kullanıldı.
