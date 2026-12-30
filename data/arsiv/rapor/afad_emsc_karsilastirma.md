# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-30T10:54:37Z · Ortak dönem: **2026-12-05 – 2026-12-29** (25 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 3248 | 3202 | 3048 | 200 | 154 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 1894, AFAD 1209, THE 64, KOERI 19, GSD 11, NOA 3, GSRAS 1, NSSP 1. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 3048 | -0.082 | 0.0 | 1.35 | 0.16 | -1.29 | 1.21 | sn |
| Episantr uzaklığı | 3048 | 2.261 | 0.004 | 7.183 | 0.001 | 0.0 | 15.599 | km |
| Kuzey bileşeni | 3048 | 0.331 | 0.0 | 5.643 | 0.003 | -2.457 | 5.123 | km |
| Doğu bileşeni | 3048 | 0.208 | 0.0 | 4.971 | 0.003 | -3.154 | 3.847 | km |
| Δderinlik | 3048 | -0.748 | 0.0 | 5.538 | 0.02 | -6.9 | 1.66 | km |
| Δbüyüklük ML↔ML | 3019 | -0.04 | 0.0 | 0.14 | 0.0 | -0.2 | 0.1 | birim |
| Δbüyüklük MW↔MW | 10 | 0.01 | 0.0 | 0.083 | 0.0 | -0.1 | 0.2 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (4), ML↔MB (3), MW↔MB (8), MW↔ML (4)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 280 | 264 | 0.943 |
| 1.0–1.5 | 1349 | 1270 | 0.941 |
| 1.5–2.0 | 906 | 843 | 0.93 |
| 2.0–2.5 | 442 | 409 | 0.925 |
| 2.5–3.0 | 166 | 162 | 0.976 |
| 3.0–3.5 | 65 | 61 | 0.938 |
| 3.5–4.0 | 19 | 18 | 0.947 |
| 4.0–4.5 | 10 | 10 | 1.0 |
| 4.5–5.0 | 6 | 6 | 1.0 |
| 5.0–5.5 | 2 | 2 | 1.0 |
| 5.5–6.0 | 1 | 1 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 3037 |
| 60 | 100 | 3048 |
| 120 | 150 | 3052 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.296 · EMSC 0.489

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %80; konum ve büyüklüğü birebir aynı olan pay: %53. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
