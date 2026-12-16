# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-16T14:34:00Z · Ortak dönem: **2026-12-05 – 2026-12-15** (11 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 1030 | 1022 | 993 | 37 | 29 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 692, AFAD 307, GSD 9, THE 7, KOERI 4, NOA 3. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 993 | -0.181 | 0.0 | 0.862 | 0.28 | -1.31 | 0.87 | sn |
| Episantr uzaklığı | 993 | 1.684 | 0.004 | 4.892 | 0.001 | 0.0 | 10.583 | km |
| Kuzey bileşeni | 993 | -0.138 | 0.0 | 3.975 | 0.003 | -3.117 | 3.225 | km |
| Doğu bileşeni | 993 | -0.21 | 0.0 | 3.302 | 0.003 | -3.13 | 2.345 | km |
| Δderinlik | 993 | -0.868 | 0.0 | 6.56 | 0.02 | -6.9 | 1.66 | km |
| Δbüyüklük ML↔ML | 986 | -0.021 | 0.0 | 0.111 | 0.0 | -0.2 | 0.1 | birim |
| Δbüyüklük MW↔MW | 2 | 0.05 | 0.05 | 0.05 | 0.05 | 0.0 | 0.1 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (2), ML↔MB (1), MW↔ML (2)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 89 | 82 | 0.921 |
| 1.0–1.5 | 426 | 410 | 0.962 |
| 1.5–2.0 | 308 | 298 | 0.968 |
| 2.0–2.5 | 133 | 129 | 0.97 |
| 2.5–3.0 | 47 | 47 | 1.0 |
| 3.0–3.5 | 16 | 16 | 1.0 |
| 3.5–4.0 | 6 | 6 | 1.0 |
| 4.0–4.5 | 3 | 3 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 993 |
| 60 | 100 | 993 |
| 120 | 150 | 993 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.309 · EMSC 0.464

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %78; konum ve büyüklüğü birebir aynı olan pay: %48. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
