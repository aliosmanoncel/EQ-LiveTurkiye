# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-25T10:45:17Z · Ortak dönem: **2026-12-05 – 2026-12-24** (20 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 2644 | 2537 | 2481 | 163 | 56 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 1505, AFAD 988, KOERI 17, THE 12, GSD 11, NOA 3, GSRAS 1. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 2481 | -0.13 | 0.0 | 1.315 | 0.15 | -1.24 | 0.93 | sn |
| Episantr uzaklığı | 2481 | 1.636 | 0.004 | 5.655 | 0.001 | 0.0 | 10.068 | km |
| Kuzey bileşeni | 2481 | 0.105 | 0.0 | 4.452 | 0.003 | -1.89 | 3.217 | km |
| Doğu bileşeni | 2481 | -0.058 | 0.0 | 3.849 | 0.003 | -2.389 | 2.011 | km |
| Δderinlik | 2481 | -0.729 | 0.0 | 5.253 | 0.02 | -6.7 | 0.63 | km |
| Δbüyüklük ML↔ML | 2462 | -0.03 | 0.0 | 0.123 | 0.0 | -0.2 | 0.1 | birim |
| Δbüyüklük MW↔MW | 8 | 0.025 | 0.0 | 0.083 | 0.0 | -0.1 | 0.2 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (2), ML↔MB (2), MW↔MB (3), MW↔ML (4)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 231 | 219 | 0.948 |
| 1.0–1.5 | 1125 | 1058 | 0.94 |
| 1.5–2.0 | 752 | 698 | 0.928 |
| 2.0–2.5 | 348 | 324 | 0.931 |
| 2.5–3.0 | 111 | 110 | 0.991 |
| 3.0–3.5 | 48 | 44 | 0.917 |
| 3.5–4.0 | 15 | 14 | 0.933 |
| 4.0–4.5 | 9 | 9 | 1.0 |
| 4.5–5.0 | 1 | 1 | 1.0 |
| 5.0–5.5 | 1 | 1 | 1.0 |
| 5.5–6.0 | 1 | 1 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 2473 |
| 60 | 100 | 2481 |
| 120 | 150 | 2482 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.3 · EMSC 0.46

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %82; konum ve büyüklüğü birebir aynı olan pay: %53. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
