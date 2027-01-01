# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2027-01-01T11:21:38Z · Ortak dönem: **2026-12-05 – 2026-12-31** (27 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 3498 | 3463 | 3288 | 210 | 175 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 2055, AFAD 1302, THE 69, KOERI 20, GSD 11, NOA 4, GSRAS 1, NSSP 1. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 3288 | -0.073 | 0.0 | 1.344 | 0.16 | -1.3 | 1.28 | sn |
| Episantr uzaklığı | 3288 | 2.381 | 0.004 | 7.363 | 0.001 | 0.0 | 16.419 | km |
| Kuzey bileşeni | 3288 | 0.348 | 0.0 | 5.703 | 0.003 | -2.788 | 5.482 | km |
| Doğu bileşeni | 3288 | 0.286 | 0.0 | 5.212 | 0.003 | -3.281 | 4.458 | km |
| Δderinlik | 3288 | -0.764 | 0.0 | 5.534 | 0.02 | -6.97 | 1.66 | km |
| Δbüyüklük ML↔ML | 3257 | -0.043 | 0.0 | 0.142 | 0.0 | -0.3 | 0.1 | birim |
| Δbüyüklük MW↔MW | 11 | 0.018 | 0.0 | 0.083 | 0.0 | -0.1 | 0.2 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (4), ML↔MB (3), MW↔MB (9), MW↔ML (4)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 308 | 292 | 0.948 |
| 1.0–1.5 | 1456 | 1375 | 0.944 |
| 1.5–2.0 | 970 | 900 | 0.928 |
| 2.0–2.5 | 470 | 436 | 0.928 |
| 2.5–3.0 | 184 | 180 | 0.978 |
| 3.0–3.5 | 67 | 63 | 0.94 |
| 3.5–4.0 | 21 | 20 | 0.952 |
| 4.0–4.5 | 11 | 11 | 1.0 |
| 4.5–5.0 | 6 | 6 | 1.0 |
| 5.0–5.5 | 2 | 2 | 1.0 |
| 5.5–6.0 | 1 | 1 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 3275 |
| 60 | 100 | 3288 |
| 120 | 150 | 3292 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.298 · EMSC 0.494

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %79; konum ve büyüklüğü birebir aynı olan pay: %52. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
