# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-19T09:23:52Z · Ortak dönem: **2026-12-05 – 2026-12-18** (14 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 1386 | 1372 | 1329 | 57 | 43 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 903, AFAD 437, THE 11, GSD 11, KOERI 7, NOA 3. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 1329 | -0.13 | 0.0 | 1.079 | 0.27 | -1.31 | 0.99 | sn |
| Episantr uzaklığı | 1329 | 1.93 | 0.004 | 5.914 | 0.001 | 0.0 | 13.146 | km |
| Kuzey bileşeni | 1329 | 0.139 | 0.0 | 4.934 | 0.003 | -3.043 | 3.866 | km |
| Doğu bileşeni | 1329 | -0.064 | 0.0 | 3.786 | 0.003 | -3.154 | 2.599 | km |
| Δderinlik | 1329 | -0.869 | 0.0 | 6.048 | 0.02 | -7.1 | 1.66 | km |
| Δbüyüklük ML↔ML | 1318 | -0.03 | 0.0 | 0.127 | 0.0 | -0.2 | 0.1 | birim |
| Δbüyüklük MW↔MW | 5 | 0.02 | 0.0 | 0.04 | 0.0 | 0.0 | 0.1 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (2), ML↔MB (1), MW↔ML (3)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 132 | 124 | 0.939 |
| 1.0–1.5 | 577 | 552 | 0.957 |
| 1.5–2.0 | 394 | 379 | 0.962 |
| 2.0–2.5 | 184 | 175 | 0.951 |
| 2.5–3.0 | 60 | 60 | 1.0 |
| 3.0–3.5 | 22 | 22 | 1.0 |
| 3.5–4.0 | 10 | 10 | 1.0 |
| 4.0–4.5 | 4 | 4 | 1.0 |
| 4.5–5.0 | 1 | 1 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 1326 |
| 60 | 100 | 1329 |
| 120 | 150 | 1330 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.317 · EMSC 0.485

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %79; konum ve büyüklüğü birebir aynı olan pay: %48. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
