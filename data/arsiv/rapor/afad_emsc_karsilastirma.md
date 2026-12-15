# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-15T23:23:47Z · Ortak dönem: **2026-12-05 – 2026-12-14** (10 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 950 | 941 | 914 | 36 | 27 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 645, AFAD 274, GSD 9, THE 6, KOERI 4, NOA 3. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 914 | -0.165 | 0.0 | 0.814 | 0.28 | -1.31 | 0.9 | sn |
| Episantr uzaklığı | 914 | 1.618 | 0.004 | 4.713 | 0.001 | 0.0 | 9.59 | km |
| Kuzey bileşeni | 914 | -0.089 | 0.0 | 3.85 | 0.003 | -2.999 | 3.228 | km |
| Doğu bileşeni | 914 | -0.146 | 0.0 | 3.159 | 0.003 | -2.944 | 2.345 | km |
| Δderinlik | 914 | -0.766 | 0.0 | 6.178 | 0.02 | -6.61 | 1.66 | km |
| Δbüyüklük ML↔ML | 907 | -0.02 | 0.0 | 0.113 | 0.0 | -0.2 | 0.1 | birim |
| Δbüyüklük MW↔MW | 2 | 0.05 | 0.05 | 0.05 | 0.05 | 0.0 | 0.1 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (2), ML↔MB (1), MW↔ML (2)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 82 | 75 | 0.915 |
| 1.0–1.5 | 392 | 376 | 0.959 |
| 1.5–2.0 | 282 | 273 | 0.968 |
| 2.0–2.5 | 124 | 120 | 0.968 |
| 2.5–3.0 | 44 | 44 | 1.0 |
| 3.0–3.5 | 15 | 15 | 1.0 |
| 3.5–4.0 | 6 | 6 | 1.0 |
| 4.0–4.5 | 3 | 3 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 914 |
| 60 | 100 | 914 |
| 120 | 150 | 914 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.309 · EMSC 0.464

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %78; konum ve büyüklüğü birebir aynı olan pay: %47. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
