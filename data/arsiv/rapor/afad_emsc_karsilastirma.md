# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-22T10:26:32Z · Ortak dönem: **2026-12-05 – 2026-12-21** (17 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 2139 | 2060 | 2008 | 131 | 52 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 1261, AFAD 759, KOERI 14, THE 12, GSD 11, NOA 3. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 2008 | -0.109 | 0.0 | 0.997 | 0.19 | -1.28 | 1.03 | sn |
| Episantr uzaklığı | 2008 | 1.762 | 0.004 | 5.823 | 0.001 | 0.0 | 11.39 | km |
| Kuzey bileşeni | 2008 | 0.177 | 0.0 | 4.766 | 0.003 | -2.143 | 3.666 | km |
| Doğu bileşeni | 2008 | 0.012 | 0.0 | 3.777 | 0.003 | -2.505 | 2.426 | km |
| Δderinlik | 2008 | -0.763 | 0.0 | 5.471 | 0.02 | -7.0 | 0.66 | km |
| Δbüyüklük ML↔ML | 1991 | -0.03 | 0.0 | 0.126 | 0.0 | -0.2 | 0.1 | birim |
| Δbüyüklük MW↔MW | 7 | 0.0 | 0.0 | 0.053 | 0.0 | -0.1 | 0.1 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (2), ML↔MB (2), MW↔MB (3), MW↔ML (3)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 187 | 178 | 0.952 |
| 1.0–1.5 | 900 | 848 | 0.942 |
| 1.5–2.0 | 608 | 563 | 0.926 |
| 2.0–2.5 | 285 | 265 | 0.93 |
| 2.5–3.0 | 93 | 93 | 1.0 |
| 3.0–3.5 | 38 | 34 | 0.895 |
| 3.5–4.0 | 15 | 14 | 0.933 |
| 4.0–4.5 | 8 | 8 | 1.0 |
| 4.5–5.0 | 1 | 1 | 1.0 |
| 5.0–5.5 | 1 | 1 | 1.0 |
| 5.5–6.0 | 1 | 1 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 2002 |
| 60 | 100 | 2008 |
| 120 | 150 | 2009 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.303 · EMSC 0.47

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %81; konum ve büyüklüğü birebir aynı olan pay: %52. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
