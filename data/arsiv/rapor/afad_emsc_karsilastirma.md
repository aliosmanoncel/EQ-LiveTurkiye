# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-20T09:31:44Z · Ortak dönem: **2026-12-05 – 2026-12-19** (15 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 1571 | 1536 | 1490 | 81 | 46 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 1001, AFAD 501, THE 11, GSD 11, KOERI 9, NOA 3. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 1490 | -0.127 | 0.0 | 1.056 | 0.26 | -1.3 | 0.99 | sn |
| Episantr uzaklığı | 1490 | 1.94 | 0.004 | 5.962 | 0.001 | 0.0 | 13.317 | km |
| Kuzey bileşeni | 1490 | 0.233 | 0.0 | 4.925 | 0.003 | -2.754 | 3.995 | km |
| Doğu bileşeni | 1490 | -0.016 | 0.0 | 3.872 | 0.003 | -3.154 | 2.678 | km |
| Δderinlik | 1490 | -0.834 | 0.0 | 6.143 | 0.02 | -7.0 | 1.65 | km |
| Δbüyüklük ML↔ML | 1475 | -0.029 | 0.0 | 0.129 | 0.0 | -0.2 | 0.1 | birim |
| Δbüyüklük MW↔MW | 7 | 0.0 | 0.0 | 0.053 | 0.0 | -0.1 | 0.1 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (2), ML↔MB (2), MW↔MB (1), MW↔ML (3)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 145 | 137 | 0.945 |
| 1.0–1.5 | 632 | 604 | 0.956 |
| 1.5–2.0 | 454 | 427 | 0.941 |
| 2.0–2.5 | 217 | 203 | 0.935 |
| 2.5–3.0 | 69 | 69 | 1.0 |
| 3.0–3.5 | 30 | 27 | 0.9 |
| 3.5–4.0 | 13 | 12 | 0.923 |
| 4.0–4.5 | 7 | 7 | 1.0 |
| 4.5–5.0 | 1 | 1 | 1.0 |
| 5.5–6.0 | 1 | 1 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 1487 |
| 60 | 100 | 1490 |
| 120 | 150 | 1491 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.313 · EMSC 0.487

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %79; konum ve büyüklüğü birebir aynı olan pay: %49. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
