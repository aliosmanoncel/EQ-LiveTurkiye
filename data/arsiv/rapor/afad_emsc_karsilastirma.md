# AFAD ↔ EMSC katalog karşılaştırması

> ⚠️ **Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.**

Üretim: 2026-12-29T11:15:47Z · Ortak dönem: **2026-12-05 – 2026-12-28** (24 tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D

## Sayılar
| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |
|---|---|---|---|---|
| 3110 | 3040 | 2918 | 192 | 122 |

EMSC kayıtlarında katkı veren kurum (`auth`): EMSC 1811, AFAD 1152, THE 43, KOERI 18, GSD 11, NOA 3, GSRAS 1, NSSP 1. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).

## Farklar (AFAD − EMSC, eşleşen çiftler)
| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |
|---|---|---|---|---|---|---|---|---|
| Δt | 2918 | -0.113 | 0.0 | 1.324 | 0.16 | -1.29 | 1.04 | sn |
| Episantr uzaklığı | 2918 | 2.086 | 0.004 | 6.798 | 0.001 | 0.0 | 14.287 | km |
| Kuzey bileşeni | 2918 | 0.236 | 0.0 | 5.35 | 0.003 | -2.439 | 4.189 | km |
| Doğu bileşeni | 2918 | 0.084 | 0.0 | 4.678 | 0.003 | -2.944 | 2.726 | km |
| Δderinlik | 2918 | -0.759 | 0.0 | 5.586 | 0.02 | -6.97 | 1.6 | km |
| Δbüyüklük ML↔ML | 2890 | -0.036 | 0.0 | 0.133 | 0.0 | -0.2 | 0.1 | birim |
| Δbüyüklük MW↔MW | 10 | 0.01 | 0.0 | 0.083 | 0.0 | -0.1 | 0.2 | birim |

Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ML↔M (4), ML↔MB (2), MW↔MB (8), MW↔ML (4)

## Algılama (eşleşen oran, AFAD büyüklüğüne göre)
| Aralık | n | eşleşen | oran |
|---|---|---|---|
| 0.0–0.5 | 2 | 2 | 1.0 |
| 0.5–1.0 | 266 | 251 | 0.944 |
| 1.0–1.5 | 1296 | 1220 | 0.941 |
| 1.5–2.0 | 877 | 817 | 0.932 |
| 2.0–2.5 | 417 | 385 | 0.923 |
| 2.5–3.0 | 156 | 152 | 0.974 |
| 3.0–3.5 | 61 | 57 | 0.934 |
| 3.5–4.0 | 16 | 15 | 0.938 |
| 4.0–4.5 | 10 | 10 | 1.0 |
| 4.5–5.0 | 6 | 6 | 1.0 |
| 5.0–5.5 | 2 | 2 | 1.0 |
| 5.5–6.0 | 1 | 1 | 1.0 |

## Eşleştirme eşiğine duyarlılık
| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |
|---|---|---|
| 30 | 50 | 2907 |
| 60 | 100 | 2918 |
| 120 | 150 | 2922 |

Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD 0.297 · EMSC 0.481

## Yöntem
Eşleştirme: |Δt| ≤ 60 sn ve uzaklık ≤ 100 km; bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)². Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`.

## Uyarılar
- Δt medyanı 0.0 sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.
- Eşleşen çiftlerde konum farkı <0,1 km olan pay: %80; konum ve büyüklüğü birebir aynı olan pay: %53. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.
