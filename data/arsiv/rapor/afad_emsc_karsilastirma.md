# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-07T17:16:55Z · Ortak dönem: **2026-12-05 – 2026-12-06** (2 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 192 | 192 | 187 | 5 | 5 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 150, AFAD 38, GSD 2, KOERI 1, THE 1. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 187 | -0.19 | -0.06 | 0.76 | 0.37 | -1.4 | 0.9 | sn |
| Episantr uzaklığı | 187 | 1.498 | 0.004 | 3.761 | 0.002 | 0.0 | 12.012 | km |
| Kuzey bileşeni | 187 | -0.588 | 0.0 | 3.316 | 0.003 | -4.889 | 1.99 | km |
| Doğu bileşeni | 187 | -0.103 | 0.0 | 2.243 | 0.003 | -2.487 | 2.454 | km |
| Δderinlik | 187 | -1.236 | 0.0 | 8.245 | 0.02 | -9.2 | 1.53 | km |
| Δbüyüklük ML↔ML | 187 | -0.025 | 0.0 | 0.112 | 0.0 | -0.2 | 0.2 | birim |

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.5–1.0 | 9 | 9 | 1.0 |
| 1.0–1.5 | 70 | 68 | 0.971 |
| 1.5–2.0 | 67 | 64 | 0.955 |
| 2.0–2.5 | 32 | 32 | 1.0 |
| 2.5–3.0 | 10 | 10 | 1.0 |
| 3.0–3.5 | 4 | 4 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 187 |
| 60 | 100 | 187 |
| 120 | 150 | 187 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.323 · EMSC 0.49

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı -0.06 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %74; konum ve büyüklüğü birebir aynı olan pay: %39. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
