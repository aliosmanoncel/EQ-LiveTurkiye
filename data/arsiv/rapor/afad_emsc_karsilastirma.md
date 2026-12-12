# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-12T19:51:07Z · Ortak dönem: **2026-12-05 – 2026-12-11** (7 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 690 | 679 | 657 | 33 | 22 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 462, AFAD 199, GSD 7, KOERI 4, THE 4, NOA 3. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 657 | -0.153 | 0.0 | 0.809 | 0.27 | -1.36 | 0.92 | sn |
| Episantr uzaklığı | 657 | 1.617 | 0.004 | 4.535 | 0.001 | 0.0 | 9.59 | km |
| Kuzey bileşeni | 657 | -0.197 | 0.0 | 3.625 | 0.003 | -3.117 | 3.21 | km |
| Doğu bileşeni | 657 | -0.034 | 0.0 | 3.163 | 0.003 | -2.941 | 2.678 | km |
| Δderinlik | 657 | -0.722 | 0.0 | 6.472 | 0.02 | -6.7 | 2.15 | km |
| Δbüyüklük ML↔ML | 652 | -0.021 | 0.0 | 0.111 | 0.0 | -0.2 | 0.1 | birim |
| Δbüyüklük MW↔MW | 1 | 0.1 | 0.1 | 0.0 | 0.0 | 0.1 | 0.1 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (1), ML↔MB (1), MW↔ML (2)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 64 | 57 | 0.891 |
| 1.0–1.5 | 273 | 260 | 0.952 |
| 1.5–2.0 | 203 | 194 | 0.956 |
| 2.0–2.5 | 93 | 89 | 0.957 |
| 2.5–3.0 | 34 | 34 | 1.0 |
| 3.0–3.5 | 14 | 14 | 1.0 |
| 3.5–4.0 | 5 | 5 | 1.0 |
| 4.0–4.5 | 2 | 2 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 657 |
| 60 | 100 | 657 |
| 120 | 150 | 657 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.304 · EMSC 0.457

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %77; konum ve büyüklüğü birebir aynı olan pay: %46. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
