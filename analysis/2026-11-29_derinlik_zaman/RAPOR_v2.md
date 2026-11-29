# Derinlik kalite sınıflandırması 2.0.0-prototip: 1.0.0 ile karşılaştırma

Tarih: 2026-11-29. Durum: kontrollü prototip; commit, push ve PR yok.

1.0.0 (`derinlik_kalite.mjs`) değişmedi. SHA-256 değeri `c04b5a91…0d27e`, testte denetleniyor.

## 1. Değişiklikler (#48 Ö1–Ö6)

| Öneri | 2.0.0'daki uygulama |
|---|---|
| Ö1 | Grup = kaynak × raporlama rejimi. Rejim, yıllık ondalık payından histerezisle belirlenir: giriş ≥ %15, çıkış < %5, ilk yıl %10. Bölgesel alt kümede rejim, `segmentler` seçeneğiyle tam kaynak kataloğundan verilebilir. |
| Ö2 | Üçlü karar: olası sabit / belirlenemez / ölçüm. Ondalıklı rejimde birincil kanıt ondalık fazlalık sınamasıdır: tek yönlü z, Bonferroni α = 0,001/60, F ≥ 1,5, pay ≥ %1. Tamsayı rejiminde şekil tepesi → belirlenemez (çözünürlük yetersiz). |
| Ö3 | Komşu ortancası, öteki adaylar çıkarılarak hesaplanır. |
| Ö4 | Grup alt sınırı 500. Daha küçük gruplarda adaylar → belirlenemez (küçük grup). |
| Ö5 | `dep_q = A` → ölçüm (katalog kalitesi önceliklidir). |
| Ö6 | `bagimsizUyum()` yalnız rapor üretir (Wilson %95 GA); sınıfı etkilemez. |

Değişmeyen sınıflar: eksik, sifir_belirsiz, dusuk_kalite (dep_q = C). Hiçbir derinlik değeri değiştirilmez.

## 2. Benzetim (100 tekrar; sabit tohum)

**Yanlış pozitif oranı (sabitleme yokken "olası sabit" çıkma oranı):**

| Dağılım | v1 | v2 olası sabit | v2 belirlenemez |
|---|---|---|---|
| σ = 0,7 / 1,0 km, her N | %97–100 | %0 | %100 |
| N = 100, geniş tek ya da iki tepeli dağılım | %6–34 | %0 | %100 (küçük grup) |
| N ≥ 1000, σ ≥ 1,5 km | %0–2 | %0 | %0–2 |

**Duyarlılık (geniş arka plan, 5 km'de q oranında ek kütle, ondalık payı p = 0,25):**

| q | N | v1 | v2 olası sabit | v2 belirlenemez |
|---|---|---|---|---|
| %5 | 10 000 | %0 | %60 | %0 |
| %10 | 1 000 | %14 | %5 | %65 |
| %10 | 10 000 | %0 | %100 | %0 |
| %20 | 1 000 | %100 | %71 | %29 |
| %20 | 10 000 | %100 | %100 | %0 |

- Tamsayı rejiminde (p = 0) v2 hiçbir durumda "olası sabit" demez; tepe varsa "belirlenemez" der. Bu tasarım gereğidir: ondalık kanıt yoktur.
- v2 büyük N'de daha duyarlıdır. N = 1000'de Bonferroni düzeltmesi nedeniyle daha muhafazakârdır; kaçırılan adaylar "belirlenemez" sınıfına düşer.

## 3. Gerçek veri

| Küme | v1 olası sabit | v2 olası sabit | v2 belirlenemez |
|---|---|---|---|
| EMSC + ISC Türkiye (88 333) | 36 558 | 4 051 | 37 262 |
| EMSC Marmara (25 206) | 3 805 | 3 784 | 5 607 |
| AFAD Marmara örneklemi (2 000) | 216 | 179 | 0 |
| USGS yıllık (2 000) | 1 152 | 1 150 | 0 |
| ISC-GEM küresel (74 159) | 24 559 | 15 784 | 5 621 |
| Adıyaman fikstürü (4 231) | 1 899 | 0 | 2 373 |

**Pozitif kontrol.** USGS 10 km (belgelenmiş varsayılan) iki sürümde de olası sabit. v2'de F = 35,1, z = 18,1.

**ISC-GEM.** dep_q = A olup olası sabit sayılan olay sayısı v1'de 5 676, v2'de 0 (Ö5).

**Rejim segmentleri (EMSC + ISC Türkiye, histerezisle):**
- EMSC tamsayı 1998–2023, EMSC ondalıklı 2024–2026
- ISC tamsayı 1905–1964, ISC ondalıklı 1965–1997

**EMSC 5 km:**
- 1998–2023 (tamsayı rejimi): belirlenemez.
- 2024–2026 (ondalıklı rejim): Türkiye genelinde olası sabit (pay %6,3; F = 2,8; z = 11,6). Marmara 2023–2025'te belirlenemez (F = 1,14; z = 1,0).

**Adıyaman.** Sonuç, rejimler tam Türkiye kataloğundan alındığında da aynı:
- 5 km, 1998–2023'te belirlenemez (pay %33,1, tamsayı rejimi).
- 5 km, 2024–2026'da belirlenemez (n = 390, küçük grup).

**EMSC Marmara kataloğu farklı rejim veriyor.** Ondalıklı 2007–2011, tamsayı 2012–2022, ondalıklı 2023–2025. Bu dosya ayrı bir EMSC ürünüdür (ML ≥ 2,0 metin dosyası); rejimler kaynak ürüne göre değişiyor.

**Bağımsız uyum (Ö6, EMSC–AFAD Marmara, ±1 km):**

| v2 sınıfı | Uyum | %95 GA |
|---|---|---|
| ölçüm | 25/101 (%24,8) | 17,4–34,0 |
| belirlenemez | 4/24 (%16,7) | 6,7–35,9 |
| olası sabit | 2/5 (%40,0) | 11,8–76,9 |

Güven aralıkları çakışıyor; bu sınama ayırt edici değil.

## 4. Karar bekleyen sınır durumlar

1. Büyük N'de küçük fazlalıklar anlamlı çıkıyor. F 1,5–3 aralığındaki "olası sabit" kararları sınır durumudur:
   - ISC-GEM 20/25/30 km (pay %1,7–3,1; F = 1,9–2,8)
   - AFAD 7 km (F = 1,59)
   - EMSC 2024+ 7 ve 10 km (F = 2,3 ve 1,8)

   `fEnAz` değerinin 1,5'te kalması ya da 2 veya 3'e çıkarılması bilimsel bir tercihtir.
2. Rejim eşikleri (%10 / %15 / %5) ve grup alt sınırı (500) duyarlılık analizine açıktır.
3. Bölgesel analizde rejim kaynağı: bölgenin kendisi mi, tam kaynak kataloğu mu? Adıyaman'da sonuç değişmedi; genel kural için karar gerekir.

## 5. Sınırlılıklar

- Ondalık fazlalık modeli, ondalık raporlama olasılığının derinlik değerinden bağımsız olduğunu varsayar. EMSC'nin ajans karışımı bunu ihlal edebilir; örneğin Marmara 2007–2011'de 7 km için F = 0,31.
- Fiziksel yorum yapılmamıştır.
- ISC-GEM A/B/C tanımı kaynağından doğrulanmadı.

Dosyalar:
- `lab/derinlik-zaman/derinlik_kalite_v2.mjs`
- `scripts/derinlik_tests/derinlik_kalite_v2.test.mjs` (10/10)
- Karşılaştırma betiği ve çıktısı: `karsilastir.mjs`, `karsilastirma.json` (depo dışında, /home/claude/analiz48)
