# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-18T09:48:39Z · Ortak dönem: **2026-12-05 – 2026-12-17** (13 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 1291 | 1277 | 1236 | 55 | 41 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 851, AFAD 395, THE 11, GSD 10, KOERI 7, NOA 3. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 1236 | -0.131 | 0.0 | 1.098 | 0.28 | -1.3 | 1.01 | sn |
| Episantr uzaklığı | 1236 | 1.953 | 0.004 | 5.993 | 0.001 | 0.0 | 12.225 | km |
| Kuzey bileşeni | 1236 | 0.139 | 0.0 | 5.022 | 0.003 | -3.043 | 3.884 | km |
| Doğu bileşeni | 1236 | -0.085 | 0.0 | 3.806 | 0.003 | -3.216 | 2.549 | km |
| Δderinlik | 1236 | -0.882 | 0.0 | 6.208 | 0.02 | -7.09 | 1.7 | km |
| Δbüyüklük ML↔ML | 1225 | -0.03 | 0.0 | 0.124 | 0.0 | -0.2 | 0.1 | birim |
| Δbüyüklük MW↔MW | 5 | 0.02 | 0.0 | 0.04 | 0.0 | 0.0 | 0.1 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (2), ML↔MB (1), MW↔ML (3)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 119 | 111 | 0.933 |
| 1.0–1.5 | 540 | 516 | 0.956 |
| 1.5–2.0 | 368 | 353 | 0.959 |
| 2.0–2.5 | 172 | 164 | 0.953 |
| 2.5–3.0 | 54 | 54 | 1.0 |
| 3.0–3.5 | 22 | 22 | 1.0 |
| 3.5–4.0 | 9 | 9 | 1.0 |
| 4.0–4.5 | 4 | 4 | 1.0 |
| 4.5–5.0 | 1 | 1 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 1233 |
| 60 | 100 | 1236 |
| 120 | 150 | 1237 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.317 · EMSC 0.482

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %79; konum ve büyüklüğü birebir aynı olan pay: %48. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
