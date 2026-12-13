# GK74 metodoloji notu: tablo, uydurma formül ve EQ-Live uygulaması

**Tarih:** 2026-12-13.
- **Kapsam:** yalnız belge.
- **GK74 kodu değişmedi:** `gk74Window`, `gk74Decluster`, `decluster_gk74.py`. Sürüm `gk74-ctx-frozen-2026-10-06`.

> **Bu notun niteliği:** Bu belge, EQ-Live'daki GK74 uygulamasının **betimlemesi ve literatürdeki tabloyla karşılaştırmasıdır**. Algoritmanın **bağımsız bilimsel doğrulaması değildir**. Bağımsız doğrulama için ayrı bir test gerekir: başka bir yazılımla ya da yayımlanmış bir ayıklama sonucuyla aynı katalog üzerinde karşılaştırma (Faz 1 doğrulama vakaları). Python–JS parite testi yalnız iki uygulamanın birbiriyle tutarlılığını gösterir.

## 1. EQ-Live ne kullanıyor?
EQ-Live, GK74 Tablo 1'in kendisini değil, yaygın üstel uydurmasını (van Stiphout vd. 2012) kullanır:
- D(M) = 10^(0,1238M + 0,983) km.
- T(M) = 10^(0,032M + 2,7389) gün, M ≥ 6,5 ise.
- T(M) = 10^(0,5409M − 0,547) gün, diğer durumda.

JS (`index.html`) ve Python (`scripts/decluster_gk74.py`) aynı formülü kullanır. Eşitlik `scripts/validate_gk74_parity.py` ile denetlenir. Beklenen değerler, 2026-09-28 tarihli `eq_historical.json` için:
- 37,33°K 38,86°D, R = 70 km dairesi: 447 → 295;
- tüm katalog: 88 333 → 39 424.

## 2. Tablo ile formül karşılaştırması (`veri/gk74_tablo_formul.csv`)
Tablo değerleri, Gulia vd. (2024) yazar kodundaki GK74 Tablo 1 kopyasından alındı (#101 `GK74_TABLO`).

| M | Tablo (gün) | Formül (gün) | Fark | Tablo (km) | Formül (km) | Fark |
|---|---|---|---|---|---|---|
| 2,5 | 6,0 | 6,4 | +6,4% | 19,5 | 19,6 | +0,6% |
| 3,0 | 11,5 | 11,9 | +3,5% | 22,5 | 22,6 | +0,5% |
| 4,0 | 42 | 41,4 | −1,5% | 30,0 | 30,1 | +0,2% |
| 4,5 | 83 | 77,1 | −7,1% | 35,0 | 34,7 | −0,9% |
| 5,0 | 155 | 143,7 | −7,3% | 40,0 | 40,0 | 0,0% |
| 5,5 | 290 | 267,9 | −7,6% | 47,0 | 46,1 | −1,9% |
| 6,0 | 510 | 499,3 | −2,1% | 54,0 | 53,2 | −1,5% |
| 6,5 | 790 | 884,9 | **+12,0%** | 61,0 | 61,3 | +0,5% |
| 7,0 | 915 | 918,1 | +0,3% | 70,0 | 70,7 | +1,0% |
| 7,5 | 960 | 952,6 | −0,8% | 81,0 | 81,6 | +0,7% |
| 8,0 | 985 | 988,3 | +0,3% | 94,0 | 94,1 | +0,1% |

**Bulgular**
1. **Mesafe:** Fark tüm aralıkta %2'nin altında.
2. **Süre:** M 4,5–5,5 aralığında formül %7 kısa. M = 6,5'te %12 uzun.
3. **M = 6,5'te süreksizlik:** M 6,5'in hemen altında formül 930,7 gün, M = 6,5'te 884,9 gün veriyor. Yani pencere süresi bu noktada büyüklükle **azalıyor**; tabloda böyle bir azalma yok. Etki küçük (yaklaşık 46 gün, %5) ve yalnız M ≈ 6,4–6,5 ana şoklarını ilgilendiriyor.
4. **37 Türkiye GCMT olayında** (FTLS testi): medyan fark 0,5 km ve 12,4 gün; en büyük süre farkı 134,9 gün (2002-02-03, Mw 6,49). İki pencereyle de sonuç etiketleri aynı.

## 3. Değerlendirme
- Formül, literatürde yaygın ve belgelenmiş bir uygulamadır. Değiştirilmesi **önerilmez**; önceki sonuçlarla karşılaştırılabilirlik ve parite testleri buna bağlıdır.
- **Bilinen sınırlar arayüzde ve model kartında belirtilmeli:**
  - tablo yerine uydurma kullanılıyor;
  - M = 6,5'te süreksizlik var;
  - ayıklama sonucu yönteme duyarlıdır. Seçilen ayıklama yöntemi Poisson uygunluğunu ve oranları etkiler (Luen & Stark 2012; Teng & Baker 2019).
- **İleride (ayrı karar):** "tablo interpolasyonu" seçeneği yalnız karşılaştırma amacıyla eklenebilir. Varsayılan değişmez.

## 4. Doğrulama vakası önerisi (Faz 1)
`gk74Window(M)` için M = 2,5…8,0 noktalarında formül değerleri sabit tolerans 1e-9 ile test edilir. Tablo farkları belge değeri olarak kaydedilir.

## Kaynaklar
- Gardner, J.K. & Knopoff, L. (1974). *BSSA* 64(5), 1363–1367. doi:10.1785/BSSA0640051363
- van Stiphout, T., Zhuang, J. & Marsan, D. (2012). Seismicity declustering. CORSSA.
- Luen, B. & Stark, P.B. (2012). Poisson tests of declustered catalogues. *GJI*.
- Teng, G. & Baker, J.W. (2019). Seismicity declustering and hazard analysis of the Oklahoma–Kansas region. *BSSA*.
- Gulia, L. vd. (2024). *SRL* 95(6). doi:10.1785/0220240163 (GK74 Tablo 1 kopyası)
