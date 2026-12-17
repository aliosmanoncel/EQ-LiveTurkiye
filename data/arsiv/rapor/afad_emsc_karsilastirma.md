# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-17T10:00:46Z · Ortak dönem: **2026-12-05 – 2026-12-16** (12 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 1152 | 1142 | 1108 | 44 | 34 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 770, AFAD 346, GSD 10, THE 8, KOERI 5, NOA 3. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 1108 | -0.167 | 0.0 | 0.91 | 0.28 | -1.32 | 0.91 | sn |
| Episantr uzaklığı | 1108 | 1.75 | 0.004 | 5.218 | 0.001 | 0.0 | 11.357 | km |
| Kuzey bileşeni | 1108 | -0.04 | 0.0 | 4.2 | 0.003 | -3.095 | 3.261 | km |
| Doğu bileşeni | 1108 | -0.129 | 0.0 | 3.554 | 0.003 | -3.216 | 2.454 | km |
| Δderinlik | 1108 | -0.901 | 0.0 | 6.405 | 0.02 | -6.97 | 1.66 | km |
| Δbüyüklük ML↔ML | 1098 | -0.025 | 0.0 | 0.118 | 0.0 | -0.2 | 0.1 | birim |
| Δbüyüklük MW↔MW | 5 | 0.02 | 0.0 | 0.04 | 0.0 | 0.0 | 0.1 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (2), ML↔MB (1), MW↔ML (2)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 103 | 96 | 0.932 |
| 1.0–1.5 | 471 | 453 | 0.962 |
| 1.5–2.0 | 340 | 328 | 0.965 |
| 2.0–2.5 | 152 | 145 | 0.954 |
| 2.5–3.0 | 52 | 52 | 1.0 |
| 3.0–3.5 | 19 | 19 | 1.0 |
| 3.5–4.0 | 8 | 8 | 1.0 |
| 4.0–4.5 | 4 | 4 | 1.0 |
| 4.5–5.0 | 1 | 1 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 1107 |
| 60 | 100 | 1108 |
| 120 | 150 | 1109 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.306 · EMSC 0.473

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %79; konum ve büyüklüğü birebir aynı olan pay: %48. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
