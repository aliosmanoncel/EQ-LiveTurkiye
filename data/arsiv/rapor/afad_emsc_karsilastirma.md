# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-31T11:13:42Z · Ortak dönem: **2026-12-05 – 2026-12-30** (26 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 3366 | 3325 | 3161 | 205 | 164 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 1973, AFAD 1249, THE 66, KOERI 20, GSD 11, NOA 4, GSRAS 1, NSSP 1. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 3161 | -0.07 | 0.0 | 1.351 | 0.16 | -1.28 | 1.29 | sn |
| Episantr uzaklığı | 3161 | 2.339 | 0.004 | 7.326 | 0.001 | 0.0 | 16.168 | km |
| Kuzey bileşeni | 3161 | 0.361 | 0.0 | 5.723 | 0.003 | -2.527 | 5.363 | km |
| Doğu bileşeni | 3161 | 0.255 | 0.0 | 5.118 | 0.003 | -3.216 | 4.126 | km |
| Δderinlik | 3161 | -0.764 | 0.0 | 5.56 | 0.02 | -6.9 | 1.64 | km |
| Δbüyüklük ML↔ML | 3131 | -0.042 | 0.0 | 0.142 | 0.0 | -0.3 | 0.1 | birim |
| Δbüyüklük MW↔MW | 10 | 0.01 | 0.0 | 0.083 | 0.0 | -0.1 | 0.2 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (4), ML↔MB (3), MW↔MB (9), MW↔ML (4)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 296 | 280 | 0.946 |
| 1.0–1.5 | 1387 | 1307 | 0.942 |
| 1.5–2.0 | 940 | 873 | 0.929 |
| 2.0–2.5 | 457 | 424 | 0.928 |
| 2.5–3.0 | 178 | 174 | 0.978 |
| 3.0–3.5 | 67 | 63 | 0.94 |
| 3.5–4.0 | 19 | 18 | 0.947 |
| 4.0–4.5 | 11 | 11 | 1.0 |
| 4.5–5.0 | 6 | 6 | 1.0 |
| 5.0–5.5 | 2 | 2 | 1.0 |
| 5.5–6.0 | 1 | 1 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 3149 |
| 60 | 100 | 3161 |
| 120 | 150 | 3165 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.296 · EMSC 0.491

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %80; konum ve büyüklüğü birebir aynı olan pay: %53. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
