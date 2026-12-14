# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-14T19:34:16Z · Ortak dönem: **2026-12-05 – 2026-12-13** (9 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 856 | 847 | 821 | 35 | 26 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 585, AFAD 241, GSD 8, THE 6, KOERI 4, NOA 3. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 821 | -0.174 | 0.0 | 0.817 | 0.28 | -1.36 | 0.9 | sn |
| Episantr uzaklığı | 821 | 1.662 | 0.004 | 4.777 | 0.001 | 0.0 | 10.777 | km |
| Kuzey bileşeni | 821 | -0.075 | 0.0 | 3.851 | 0.003 | -3.095 | 3.255 | km |
| Doğu bileşeni | 821 | -0.16 | 0.0 | 3.274 | 0.003 | -3.13 | 2.454 | km |
| Δderinlik | 821 | -0.721 | 0.0 | 6.372 | 0.02 | -6.61 | 1.94 | km |
| Δbüyüklük ML↔ML | 814 | -0.02 | 0.0 | 0.116 | 0.0 | -0.2 | 0.1 | birim |
| Δbüyüklük MW↔MW | 2 | 0.05 | 0.05 | 0.05 | 0.05 | 0.0 | 0.1 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (2), ML↔MB (1), MW↔ML (2)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 71 | 64 | 0.901 |
| 1.0–1.5 | 343 | 328 | 0.956 |
| 1.5–2.0 | 254 | 245 | 0.965 |
| 2.0–2.5 | 120 | 116 | 0.967 |
| 2.5–3.0 | 42 | 42 | 1.0 |
| 3.0–3.5 | 15 | 15 | 1.0 |
| 3.5–4.0 | 6 | 6 | 1.0 |
| 4.0–4.5 | 3 | 3 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 821 |
| 60 | 100 | 821 |
| 120 | 150 | 821 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.306 · EMSC 0.465

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %78; konum ve büyüklüğü birebir aynı olan pay: %47. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
