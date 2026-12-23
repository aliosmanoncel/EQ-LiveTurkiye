# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-23T10:22:00Z · Ortak dönem: **2026-12-05 – 2026-12-22** (18 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 2327 | 2237 | 2184 | 143 | 53 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 1332, AFAD 863, KOERI 14, THE 12, GSD 11, NOA 3, GSRAS 1, TIF 1. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 2184 | -0.135 | 0.0 | 1.373 | 0.165 | -1.27 | 0.96 | sn |
| Episantr uzaklığı | 2184 | 1.657 | 0.004 | 5.618 | 0.001 | 0.0 | 10.449 | km |
| Kuzey bileşeni | 2184 | 0.159 | 0.0 | 4.592 | 0.003 | -1.849 | 3.533 | km |
| Doğu bileşeni | 2184 | 0.004 | 0.0 | 3.633 | 0.003 | -2.325 | 2.192 | km |
| Δderinlik | 2184 | -0.734 | 0.0 | 5.369 | 0.02 | -6.7 | 0.4 | km |
| Δbüyüklük ML↔ML | 2167 | -0.029 | 0.0 | 0.125 | 0.0 | -0.2 | 0.1 | birim |
| Δbüyüklük MW↔MW | 7 | 0.0 | 0.0 | 0.053 | 0.0 | -0.1 | 0.1 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (2), ML↔MB (2), MW↔MB (3), MW↔ML (3)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 209 | 198 | 0.947 |
| 1.0–1.5 | 988 | 930 | 0.941 |
| 1.5–2.0 | 651 | 604 | 0.928 |
| 2.0–2.5 | 310 | 289 | 0.932 |
| 2.5–3.0 | 99 | 98 | 0.99 |
| 3.0–3.5 | 42 | 38 | 0.905 |
| 3.5–4.0 | 15 | 14 | 0.933 |
| 4.0–4.5 | 8 | 8 | 1.0 |
| 4.5–5.0 | 1 | 1 | 1.0 |
| 5.0–5.5 | 1 | 1 | 1.0 |
| 5.5–6.0 | 1 | 1 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 2177 |
| 60 | 100 | 2184 |
| 120 | 150 | 2185 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.303 · EMSC 0.47

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %82; konum ve büyüklüğü birebir aynı olan pay: %53. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
