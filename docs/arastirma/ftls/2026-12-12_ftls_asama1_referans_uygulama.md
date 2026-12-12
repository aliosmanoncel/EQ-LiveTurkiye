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
| `scripts/ftls/test_ftls_asama1.py` | 37 test (pytest) |
| `scripts/ftls/ftls_asama0_ref.py` | Aşama 0 kodu; eski algoritmanın birebir kopyası dahil (sha256 `d1bea1ab…`) |
| `.github/workflows/ftls-referans.yml` | Yalnız `scripts/ftls/**` değişince çalışan CI |
| `docs/arastirma/ftls/` | Aşama 0 notu, yöntem karşılaştırma eki, bu not, `veri/*.csv` |

## 2. Yazarların özgün koduyla doğrulama (2026-12-13)

Gulia vd. (2024) "Data and Resources" bölümü güncel akışın Python kodunu `https://ftls-analysis.netlify.app` adresinde veriyor (`FTLS_analysis.zip`, 905 MB, ön sürüm; lisans belirtilmemiş). Kod çalıştırılmadı; yalnız kaynak dosyaları okundu. MATLAB sürümü (doi:10.3929/ethz-b-000357449) incelenmedi: ETH kaydına erişilemedi ve 2024 akışını Python kodu temsil ediyor.

| Konu | Makale metni | Yazarların kodu (dosya) | Bu uygulama |
|---|---|---|---|
| **Erken yeşil kuralı** | "tek bir Δb ≥ %110 → dur, yeşil" | 12 saatlik Δb **ortalamalarının en büyüğü** ≥ %110 → YEŞİL; değilse 12 sa ortalamalarının ortalaması → sarı / turuncu / kırmızı (`new_plots.py`) | **Kod kuralı varsayılan** (`yesil_kurali='kod2024'`). Harfiyen okuma (`'tek_pencere'`) ve kuralsız hâl (`'yok'`) karşılaştırma için korunuyor. |
| **b-positive** | van der Elst 2021 | dm = 0.1; farklar ≥ dm; β = k₁·artanh(1/k₂) (`abwithtime_post_vde.calc_b_vde_post`) | Cebirsel olarak aynı: β = 10·ln(m̄/(m̄−0.1)); seismostats ile de aynı |
| **Tektonik stil** | Frohlich üçgeni | P/T/B dalımı ≥ 60° → NR / TH / SS; aksi hâlde genel (`vannucci.py`) | Kod kuralı varsayılan. Frohlich (1992) seçenek olarak eklendi; WC94 kayma açısı kuralı ikinci seçenek. |
| **WC94 katsayıları** | Tablo 2A | Aynı değerler (`vannucci.boxdime`) | Aynı |
| **Kutu geometrisi** | Düzlem her yönde 3 km genişletilir | Hiposantr merkezli ±L/2, ±W/2 dikdörtgen; düzleme ≤ 3 km ve izdüşüm dikdörtgen içinde, ya da kenarlara < 3 km (`vannucci.boxd3dv`, `abwithtime_vde_dist.is_near_plane`) | Aynı (yuvarlak köşeli). Köşeli kutu seçenek olarak duruyor. |
| **Referans** | N_pre = 150, ortalama | Pencere 150; pencere başına ≥ 50 fark; b_ref = nanmean (`abwithtime_vde_dist`) | Aynı |
| **Arka plan M6+** | "M6+ ve sonrası çıkarılır" | Ana şoka **GK74 mesafesi ve GK74 süresi içindeki** en erken M ≥ 6 olay referansı keser (`get_previous_bigger_event`) | Aynı. Önceki "ilk M6+" seçimi (S2) kaldırıldı. |
| **Yetersiz kutu verisi** | En yakın 150 olay | Kutuda < 150 olay ya da b hesaplanamazsa en yakın 150 olay; bu yedek kümeye M6+ kesimi **uygulanmıyor** | Aynı (fark belgelendi) |
| **GK74** | Tablo 1 | Tablonun doğrusal interpolasyonu (`utils._gk_params`; M 7.0 → 915 gün, 70 km) | Aynı. Depodaki `decluster_gk74` (uydurma formül, 918 gün / 70.7 km) kullanılmıyor ve değiştirilmedi. |
| **Analiz süresi** | 72 saat | `experiment_expire_date = ana şok + 3 gün` (`runner.py`) | Aynı |

**Frohlich (1992) ile kod arasındaki fark:** Frohlich (1992, PEPI 75, s. 196; Frohlich & Apperson 1992'ye atıfla) ters faylanma için T dalımı > 50°, doğrultu atımlı için B > 60°, normal için P > 60° veriyor. Kod ters faylanma için de 60° kullanıyor. Bu yalnız T dalımı 50–60° arasındaki ters mekanizmaları etkiliyor: kodda "genel" (WC94 All katsayıları), Frohlich'te "ters" sayılıyorlar.

**Koddaki küçük kusur:** 12 saatlik ortalama tam 90.0 olduğunda hiçbir sınıfa düşmüyor (`> 90 and < 100`). Bu uygulamada sınırlar makaledeki gibi (90 ≤ turuncu < 100).

## 3. Kararların uygulanması

| Karar | Uygulama |
|---|---|
| K1 Referans | Bölüm 2'deki kod kuralları |
| K2 Hacim | WC94 + 3 km, yuvarlak köşeli hiposantr merkezli kutu; 560 km yok |
| K3 Tahminci | Düzeltilmiş b-positive (δMc = 0.1, ayrık ML), iki dönemde aynı |
| K4 Sınıflama | Dört sınıf; %95 aralık gösteriliyor; aralık sınıf sınırını aşıyorsa `kesin=False` |
| K5 Kapsam | M ≥ 6, derinlik ≤ 40 km, yerel katalog, belirlenmiş T0 / Mc_overall, iki düğüm düzlemi |

## 4. Testler

37/37 geçti. Eklenen testler:
- P/T/B dalımları (saf ters, normal ve doğrultu atımlı);
- Frohlich (1992) ile kod2024 arasındaki 50–60° farkı;
- GK74 interpolasyonu;
- yuvarlak ve köşeli kutu farkı;
- GK74 penceresi içindeki M6+ referansı kesiyor, pencere dışındaki kesmiyor.

## 5. Yeşil kuralları: yapay katalog karşılaştırması

**Tablo A1** (40 tekrar, b_ref = 1.0; `veri/A1_sinif_oranlari.csv`). Kısaltmalar: K = kırmızı, T = turuncu, S = sarı, Y = yeşil.

| STAI | Gerçek b_after | Kod2024 K / T / S / Y | Tek pencere K / T / S / Y | Kuralsız K / T / S / Y |
|---|---|---|---|---|
| var | 0.8 (−%20) | **0.95** / 0.05 / 0 / **0** | 0.78 / 0 / 0 / 0.23 | 0.95 / 0.05 / 0 / 0 |
| var | 1.0 (değişim yok) | 0.08 / 0.38 / 0.08 / **0.48** | 0.05 / 0.03 / 0 / 0.93 | 0.08 / 0.48 / 0.38 / 0.08 |
| var | 1.2 (+%20) | 0 / 0 / 0 / 1.00 | 0 / 0 / 0 / 1.00 | 0 / 0 / 0.15 / 0.85 |
| yok | 0.8 | **0.98** / 0.03 / 0 / **0** | 0.88 / 0 / 0 / 0.13 | 0.98 / 0.03 / 0 / 0 |
| yok | 1.0 | 0.03 / 0.50 / 0.10 / **0.38** | 0 / 0 / 0 / 1.00 | 0.03 / 0.50 / 0.45 / 0.03 |
| yok | 1.2 | 0 / 0 / 0 / 1.00 | 0 / 0 / 0 / 1.00 | 0 / 0 / 0.08 / 0.93 |

**Yorum:**
- Önceki notta "tek pencere" kuralıyla bulunan yüksek yanlış YEŞİL oranı (%90–100) makale metninin harfiyen okunuşundan kaynaklanıyordu. Kodun gerçek kuralında, %20 düşüşte yanlış YEŞİL yok ve kırmızı %95–98.
- Kod kuralında b değişmediğinde YEŞİL %38–48 çıkıyor. Altı 12 saatlik ortalamanın en büyüğü seçildiği için kural yeşile yanlı. Sonuç olarak "yeşil" sınıfı tek başına "artçı dizisi" diye yorumlanmamalı; güven aralığı ve `kesin` bayrağı birlikte okunmalı.
- Bu oranlar yapay dizilere özgü. Gerçek yerel kataloglarda pencere sayısı ve gürültü farklı olabilir.

## 6. Kutu geometrisi duyarlılığı

**Tablo A2** (`veri/A2_kutu_geometri.csv`; M 7.0, L = 58.9 km, W = 13.5 km; 20 000 artçı):

| Artçı bulutunun hiposantrdan kayması | Yuvarlak köşe (kod) | Köşeli |
|---|---|---|
| 0 (çift yönlü kırılma) | %100 | %100 |
| L/4 | %79.2 | %79.6 |
| L/2 (tam tek yönlü) | %54.5 | %54.9 |

Köşe biçiminin etkisi %0.4'ün altında. Tek yönlü kırılmada hiposantr merkezli kutu artçıların %21–45'ini dışarıda bırakıyor; bu, olay sayısını ve ilk tahminin zamanlamasını etkiler. b değeri mekânsal olarak homojense Δb'yi sistematik olarak kaydırmaz (yapay katalogda b homojen).

Yazarların kodu da hiposantr merkezli kutu kullanıyor; bu uygulama onunla aynı.

## 7. Mindanao 2026: doğrulama çalışması (yöntem doğrulaması değildir)

Aşağıdaki satırlar farklı soruları yanıtlıyor ve birbirinin yerine konmamalı:

| # | Soru | Sonuç |
|---|---|---|
| 1 | Yayımlanmış sonuç | **KIRMIZI** (R = 0.844) |
| 2 | Yayımlanmış sonuç eski kodla yeniden üretilebiliyor mu? | Evet: KIRMIZI, R = 0.834 |
| 3 | Referans penceresi kirli mi? | Evet: öncesi penceredeki 3211 olayın 2844'ü 2026-04-01 Mw 7.4'ten sonra |
| 4 | Referans 2024'teki M6+ kuralıyla temizlenince ne çıkıyor? (alternatif hesap) | R = 0.989 [0.833, 1.159]: TURUNCU, **kesin değil** |
| 5 | **Aşama 1 kapsam koşulları sağlanıyor mu?** | **Hayır → UYGULANAMAZ** (derinlik 50 km > 40; yerel katalog yok) |

**Değerlendirme:**
- Belirleyici satır 5. Yöntemin kapsam koşulları sağlanmadığı için Mindanao için yöntem kapsamında geçerli bir renk üretilemez.
- Satır 4'teki TURUNCU sonuç kapsam dışı veriyle yapılmış alternatif bir hesap. Yayımlanmış sonucu "geçersiz kılmaz"; bunun yerine yayımlanmış sonucun referans seçimine duyarlı olduğunu ve kapsam dışı veriyle üretildiğini gösterir.
- Yayımlanmış sonucu desteklemeyen bu bulgular burada açıkça kayda geçirildi. Blogger yayını değiştirilmedi; değiştirilip değiştirilmeyeceği ayrı karar.

## 8. JavaScript öncesi kalan açık konular

1. Kod2024 yeşil kuralının yeşile yanlılığı (Bölüm 5): nasıl iletileceğine karar (ör. "kesin değil" ile birlikte gösterim).
2. Türkiye yerel kataloğu: kaynak, T0, Mc_overall (araştırılmadan seçilmeyecek).
3. Yazarların kodu ön sürüm ve lisansı belirtilmemiş: kodu yeniden dağıtmıyoruz, yalnız kural ve parametreleri kaynak göstererek uyguluyoruz.

## 9. Kaynaklar

- Gulia, L., Wiemer, S., Biondini, E., Enescu, B., Vannucci, G. (2024). *SRL* 95(6), 3579–3592. doi:10.1785/0220240163 (tam metin, Zotero).
- Gulia, L., Wiemer, S. (2019). *Nature* 574, 193–199. doi:10.1038/s41586-019-1606-4 (tam metin, ETH).
- van der Elst, N. J. (2021). *JGR Solid Earth* 126(2), e2020JB021027. doi:10.1029/2020JB021027 (Ek A, Zotero).
- Wells, D. L., Coppersmith, K. J. (1994). *BSSA* 84(4), 974–1002 (Tablo 2A, tam metin).
- Tinti, S., Mulargia, F. (1987). *BSSA* 77(6). doi:10.1785/BSSA0770062125.
- Gardner, J. K., Knopoff, L. (1974). *BSSA* 64(5). doi:10.1785/BSSA0640051363 (tablo değerleri yazarların kodundan).
- Frohlich, C. (1992). Triangle diagrams. *PEPI* 75, 193–198. doi:10.1016/0031-9201(92)90130-N (tam metin, Zotero).
- Gulia vd. (2024) yazar kodu: FTLS_analysis.zip, https://ftls-analysis.netlify.app (ön sürüm, 2024-08-24; okundu, çalıştırılmadı).
