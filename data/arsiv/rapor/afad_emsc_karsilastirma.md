# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-13T06:26:08Z · Ortak dönem: **2026-12-05 – 2026-12-12** (8 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 783 | 772 | 750 | 33 | 22 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 534, AFAD 220, GSD 7, KOERI 4, THE 4, NOA 3. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 750 | -0.167 | 0.0 | 0.8 | 0.27 | -1.31 | 0.88 | sn |
| Episantr uzaklığı | 750 | 1.57 | 0.004 | 4.525 | 0.001 | 0.0 | 9.59 | km |
| Kuzey bileşeni | 750 | -0.207 | 0.0 | 3.637 | 0.003 | -3.117 | 2.765 | km |
| Doğu bileşeni | 750 | -0.077 | 0.0 | 3.109 | 0.003 | -2.944 | 2.549 | km |
| Δderinlik | 750 | -0.723 | 0.0 | 6.103 | 0.02 | -6.7 | 1.94 | km |
| Δbüyüklük ML↔ML | 745 | -0.022 | 0.0 | 0.112 | 0.0 | -0.2 | 0.1 | birim |
| Δbüyüklük MW↔MW | 1 | 0.1 | 0.1 | 0.0 | 0.0 | 0.1 | 0.1 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (1), ML↔MB (1), MW↔ML (2)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 71 | 64 | 0.901 |
| 1.0–1.5 | 317 | 304 | 0.959 |
| 1.5–2.0 | 229 | 220 | 0.961 |
| 2.0–2.5 | 103 | 99 | 0.961 |
| 2.5–3.0 | 40 | 40 | 1.0 |
| 3.0–3.5 | 14 | 14 | 1.0 |
| 3.5–4.0 | 5 | 5 | 1.0 |
| 4.0–4.5 | 2 | 2 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 750 |
| 60 | 100 | 750 |
| 120 | 150 | 750 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.299 · EMSC 0.46

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %78; konum ve büyüklüğü birebir aynı olan pay: %46. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
