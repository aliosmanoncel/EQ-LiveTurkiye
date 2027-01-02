# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2027-01-02T10:33:46Z · Ortak dönem: **2026-12-05 – 2027-01-01** (28 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 3604 | 3572 | 3393 | 211 | 179 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 2115, AFAD 1350, THE 69, KOERI 21, GSD 11, NOA 4, GSRAS 1, NSSP 1. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 3393 | -0.078 | 0.0 | 1.36 | 0.16 | -1.29 | 1.25 | sn |
| Episantr uzaklığı | 3393 | 2.373 | 0.004 | 7.4 | 0.001 | 0.0 | 16.298 | km |
| Kuzey bileşeni | 3393 | 0.343 | 0.0 | 5.775 | 0.003 | -2.721 | 5.301 | km |
| Doğu bileşeni | 3393 | 0.283 | 0.0 | 5.18 | 0.003 | -3.216 | 4.382 | km |
| Δderinlik | 3393 | -0.734 | 0.0 | 5.443 | 0.02 | -6.84 | 1.66 | km |
| Δbüyüklük ML↔ML | 3362 | -0.043 | 0.0 | 0.142 | 0.0 | -0.3 | 0.1 | birim |
| Δbüyüklük MW↔MW | 11 | 0.018 | 0.0 | 0.083 | 0.0 | -0.1 | 0.2 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (4), ML↔MB (3), MW↔MB (9), MW↔ML (4)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 326 | 309 | 0.948 |
| 1.0–1.5 | 1509 | 1427 | 0.946 |
| 1.5–2.0 | 995 | 925 | 0.93 |
| 2.0–2.5 | 478 | 445 | 0.931 |
| 2.5–3.0 | 186 | 182 | 0.978 |
| 3.0–3.5 | 67 | 63 | 0.94 |
| 3.5–4.0 | 21 | 20 | 0.952 |
| 4.0–4.5 | 11 | 11 | 1.0 |
| 4.5–5.0 | 6 | 6 | 1.0 |
| 5.0–5.5 | 2 | 2 | 1.0 |
| 5.5–6.0 | 1 | 1 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 3379 |
| 60 | 100 | 3393 |
| 120 | 150 | 3397 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.299 · EMSC 0.493

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %80; konum ve büyüklüğü birebir aynı olan pay: %53. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
