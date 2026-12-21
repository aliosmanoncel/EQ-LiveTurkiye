# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-21T10:49:35Z · Ortak dönem: **2026-12-05 – 2026-12-20** (16 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 1897 | 1831 | 1783 | 114 | 48 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 1137, AFAD 657, KOERI 12, THE 11, GSD 11, NOA 3. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 1783 | -0.124 | 0.0 | 1.011 | 0.2 | -1.29 | 0.95 | sn |
| Episantr uzaklığı | 1783 | 1.803 | 0.004 | 5.78 | 0.001 | 0.0 | 12.012 | km |
| Kuzey bileşeni | 1783 | 0.175 | 0.0 | 4.714 | 0.003 | -2.424 | 3.566 | km |
| Doğu bileşeni | 1783 | -0.011 | 0.0 | 3.796 | 0.003 | -2.776 | 2.493 | km |
| Δderinlik | 1783 | -0.758 | 0.0 | 5.669 | 0.02 | -6.9 | 0.8 | km |
| Δbüyüklük ML↔ML | 1767 | -0.03 | 0.0 | 0.127 | 0.0 | -0.2 | 0.1 | birim |
| Δbüyüklük MW↔MW | 7 | 0.0 | 0.0 | 0.053 | 0.0 | -0.1 | 0.1 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (2), ML↔MB (2), MW↔MB (2), MW↔ML (3)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 170 | 161 | 0.947 |
| 1.0–1.5 | 793 | 748 | 0.943 |
| 1.5–2.0 | 542 | 501 | 0.924 |
| 2.0–2.5 | 252 | 237 | 0.94 |
| 2.5–3.0 | 81 | 81 | 1.0 |
| 3.0–3.5 | 33 | 30 | 0.909 |
| 3.5–4.0 | 14 | 13 | 0.929 |
| 4.0–4.5 | 8 | 8 | 1.0 |
| 4.5–5.0 | 1 | 1 | 1.0 |
| 5.5–6.0 | 1 | 1 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 1779 |
| 60 | 100 | 1783 |
| 120 | 150 | 1784 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.31 · EMSC 0.478

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %81; konum ve büyüklüğü birebir aynı olan pay: %51. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
