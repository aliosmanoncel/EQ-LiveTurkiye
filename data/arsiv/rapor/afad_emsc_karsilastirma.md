# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-08T14:38:24Z · Ortak dönem: **2026-12-05 – 2026-12-07** (3 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 268 | 265 | 258 | 10 | 7 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 199, AFAD 60, GSD 3, THE 2, KOERI 1. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 258 | -0.174 | 0.0 | 0.879 | 0.36 | -1.38 | 0.92 | sn |
| Episantr uzaklığı | 258 | 1.625 | 0.004 | 4.516 | 0.001 | 0.0 | 11.984 | km |
| Kuzey bileşeni | 258 | -0.654 | 0.0 | 4.039 | 0.003 | -4.889 | 1.757 | km |
| Doğu bileşeni | 258 | 0.015 | 0.0 | 2.509 | 0.003 | -2.389 | 2.454 | km |
| Δderinlik | 258 | -1.139 | 0.0 | 7.692 | 0.02 | -8.8 | 1.53 | km |
| Δbüyüklük ML↔ML | 256 | -0.027 | 0.0 | 0.107 | 0.0 | -0.2 | 0.1 | birim |
| Δbüyüklük MW↔MW | 1 | 0.1 | 0.1 | 0.0 | 0.0 | 0.1 | 0.1 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): MW↔ML (1)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.5–1.0 | 9 | 9 | 1.0 |
| 1.0–1.5 | 100 | 98 | 0.98 |
| 1.5–2.0 | 95 | 89 | 0.937 |
| 2.0–2.5 | 45 | 43 | 0.956 |
| 2.5–3.0 | 13 | 13 | 1.0 |
| 3.0–3.5 | 5 | 5 | 1.0 |
| 4.0–4.5 | 1 | 1 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 258 |
| 60 | 100 | 258 |
| 120 | 150 | 258 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.306 · EMSC 0.498

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %76; konum ve büyüklüğü birebir aynı olan pay: %41. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
