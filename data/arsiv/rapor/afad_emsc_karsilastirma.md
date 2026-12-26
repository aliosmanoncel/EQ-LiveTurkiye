# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-26T10:15:30Z · Ortak dönem: **2026-12-05 – 2026-12-25** (21 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 2753 | 2647 | 2588 | 165 | 59 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 1568, AFAD 1032, KOERI 18, THE 14, GSD 11, NOA 3, GSRAS 1. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 2588 | -0.131 | 0.0 | 1.3 | 0.15 | -1.25 | 0.95 | sn |
| Episantr uzaklığı | 2588 | 1.658 | 0.004 | 5.691 | 0.001 | 0.0 | 10.207 | km |
| Kuzey bileşeni | 2588 | 0.135 | 0.0 | 4.459 | 0.003 | -1.868 | 3.255 | km |
| Doğu bileşeni | 2588 | -0.022 | 0.0 | 3.903 | 0.003 | -2.389 | 2.061 | km |
| Δderinlik | 2588 | -0.734 | 0.0 | 5.189 | 0.02 | -6.7 | 0.52 | km |
| Δbüyüklük ML↔ML | 2569 | -0.03 | 0.0 | 0.121 | 0.0 | -0.2 | 0.1 | birim |
| Δbüyüklük MW↔MW | 8 | 0.025 | 0.0 | 0.083 | 0.0 | -0.1 | 0.2 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (2), ML↔MB (2), MW↔MB (3), MW↔ML (4)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 242 | 230 | 0.95 |
| 1.0–1.5 | 1176 | 1109 | 0.943 |
| 1.5–2.0 | 779 | 723 | 0.928 |
| 2.0–2.5 | 363 | 339 | 0.934 |
| 2.5–3.0 | 116 | 115 | 0.991 |
| 3.0–3.5 | 48 | 44 | 0.917 |
| 3.5–4.0 | 15 | 14 | 0.933 |
| 4.0–4.5 | 9 | 9 | 1.0 |
| 4.5–5.0 | 1 | 1 | 1.0 |
| 5.0–5.5 | 1 | 1 | 1.0 |
| 5.5–6.0 | 1 | 1 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 2580 |
| 60 | 100 | 2588 |
| 120 | 150 | 2589 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.305 · EMSC 0.463

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %82; konum ve büyüklüğü birebir aynı olan pay: %53. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
