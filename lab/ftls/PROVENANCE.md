# Veri kökeni: FTLS modülü

| Veri | Kaynak | Lisans / koşul |
|---|---|---|
| `data/eq_historical.json` (EMSC kısmı, 1998+) | EMSC FDSN | EQ-Live mevcut veri dosyası; bkz. `docs/VERI_LISANSLARI.md` |
| `data/ftls/usgs_turkiye_ftls.csv.gz` | USGS ComCat FDSN event servisi; her ana şokun 300 km çevresi, 1998 → ana şok + 4 gün, M ≥ 2,0 | USGS verisi kamu malıdır (public domain); atıf: U.S. Geological Survey, ANSS ComCat |
| `scripts/ftls/turkiye/gcmt_turkiye_1998_2023.csv` | Global CMT kataloğu; Gulia vd. (2024) yazar arşivindeki `gcmt_data.txt`'den süzüldü | GCMT: Dziewonski vd. (1981), Ekström vd. (2012) atfıyla |

Anlık görüntülerin SHA-256 değerleri ve çekim zamanları `data/ftls/ftls_sonuclar.json` içindeki `kaynaklar.*.meta` alanlarındadır.
