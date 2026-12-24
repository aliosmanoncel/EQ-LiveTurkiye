# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-24T10:37:06Z · Ortak dönem: **2026-12-05 – 2026-12-23** (19 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 2489 | 2393 | 2337 | 152 | 56 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 1423, AFAD 926, KOERI 17, THE 12, GSD 11, NOA 3, GSRAS 1. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 2337 | -0.132 | 0.0 | 1.34 | 0.16 | -1.25 | 0.95 | sn |
| Episantr uzaklığı | 2337 | 1.626 | 0.004 | 5.518 | 0.001 | 0.0 | 10.136 | km |
| Kuzey bileşeni | 2337 | 0.148 | 0.0 | 4.472 | 0.003 | -1.812 | 3.228 | km |
| Doğu bileşeni | 2337 | -0.024 | 0.0 | 3.615 | 0.003 | -2.389 | 2.057 | km |
| Δderinlik | 2337 | -0.752 | 0.0 | 5.354 | 0.02 | -6.7 | 0.63 | km |
| Δbüyüklük ML↔ML | 2318 | -0.028 | 0.0 | 0.121 | 0.0 | -0.2 | 0.1 | birim |
| Δbüyüklük MW↔MW | 8 | 0.025 | 0.0 | 0.083 | 0.0 | -0.1 | 0.2 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (2), ML↔MB (2), MW↔MB (3), MW↔ML (4)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 215 | 204 | 0.949 |
| 1.0–1.5 | 1057 | 996 | 0.942 |
| 1.5–2.0 | 706 | 655 | 0.928 |
| 2.0–2.5 | 331 | 308 | 0.931 |
| 2.5–3.0 | 106 | 105 | 0.991 |
| 3.0–3.5 | 45 | 41 | 0.911 |
| 3.5–4.0 | 15 | 14 | 0.933 |
| 4.0–4.5 | 9 | 9 | 1.0 |
| 4.5–5.0 | 1 | 1 | 1.0 |
| 5.0–5.5 | 1 | 1 | 1.0 |
| 5.5–6.0 | 1 | 1 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 2330 |
| 60 | 100 | 2337 |
| 120 | 150 | 2338 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.303 · EMSC 0.466

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %82; konum ve büyüklüğü birebir aynı olan pay: %53. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
