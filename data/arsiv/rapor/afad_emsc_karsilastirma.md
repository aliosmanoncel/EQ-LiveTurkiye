# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-28T11:48:09Z · Ortak dönem: **2026-12-05 – 2026-12-27** (23 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 2976 | 2887 | 2797 | 179 | 90 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 1715, AFAD 1105, THE 32, KOERI 18, GSD 11, NOA 4, GSRAS 1, NSSP 1. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 2797 | -0.125 | 0.0 | 1.313 | 0.16 | -1.26 | 0.96 | sn |
| Episantr uzaklığı | 2797 | 1.738 | 0.004 | 5.949 | 0.001 | 0.0 | 10.688 | km |
| Kuzey bileşeni | 2797 | 0.145 | 0.0 | 4.617 | 0.003 | -2.072 | 3.255 | km |
| Doğu bileşeni | 2797 | 0.03 | 0.0 | 4.132 | 0.003 | -2.351 | 2.405 | km |
| Δderinlik | 2797 | -0.733 | 0.0 | 5.316 | 0.02 | -6.7 | 0.8 | km |
| Δbüyüklük ML↔ML | 2773 | -0.031 | 0.0 | 0.121 | 0.0 | -0.2 | 0.1 | birim |
| Δbüyüklük MW↔MW | 8 | 0.025 | 0.0 | 0.083 | 0.0 | -0.1 | 0.2 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (4), ML↔MB (2), MW↔MB (6), MW↔ML (4)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 260 | 246 | 0.946 |
| 1.0–1.5 | 1260 | 1187 | 0.942 |
| 1.5–2.0 | 849 | 789 | 0.929 |
| 2.0–2.5 | 394 | 368 | 0.934 |
| 2.5–3.0 | 128 | 127 | 0.992 |
| 3.0–3.5 | 53 | 49 | 0.925 |
| 3.5–4.0 | 15 | 14 | 0.933 |
| 4.0–4.5 | 9 | 9 | 1.0 |
| 4.5–5.0 | 3 | 3 | 1.0 |
| 5.0–5.5 | 2 | 2 | 1.0 |
| 5.5–6.0 | 1 | 1 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 2788 |
| 60 | 100 | 2797 |
| 120 | 150 | 2798 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.298 · EMSC 0.467

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %81; konum ve büyüklüğü birebir aynı olan pay: %53. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
