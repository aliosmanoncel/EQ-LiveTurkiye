# Öncü şok trafik ışığı sistemi (FTLS)
**Durum:** deneysel araştırma; **operasyonel uyarı değildir**. **Kod:** `scripts/ftls/ftls_asama1.py` (#101, yazar koduyla doğrulanmış referans). **Test:** `scripts/ftls/test_ftls_asama1.py` (37).

## Yöntem
Gulia & Wiemer (2019) ve Gulia vd. (2024):
- Fay düzlemi kutusunda ana şok öncesi b değeri referans alınır.
- Artçıların b-positive değeri referansa oranlanır: Δb (%).
- İlk 12 saatin ortalaması sınıfı belirler. YEŞİL ≥ 110, SARI 100–110, TURUNCU 90–100, KIRMIZI < 90.

## Türkiye testi (2026-12-13)
Mevcut EMSC kataloğuyla protokolde 30 uygulanabilir olayın hiçbirinde durum üretilemedi. Kutu protokol dışında 20 km'ye genişletilince yalnız yanlış pozitifler çıktı. Kök nedenler: erken artçı eksikliği, konum doğruluğu, Md/ML ölçek uyumsuzluğu. Ayrıntı: `docs/arastirma/ftls/2026-12-13_ftls_turkiye_katalog_testi.md`.

## Gelecek
Kalıcı deneysel araştırma modülü (EMSC bölgesel ve USGS küresel katalog ayrı ayrı; performans raporu). Kullanıcı kararı, 2026-12-13.

## Kaynaklar
Gulia & Wiemer (2019), *Nature* 574, 193–199; Gulia vd. (2024), *SRL* 95(6), doi:10.1785/0220240163.
