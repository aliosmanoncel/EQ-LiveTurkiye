# FTLS deneysel araştırma modülü (`lab/ftls/`)

**Durum:** kalıcı, bağımsız, **deneysel** araştırma bileşeni (kullanıcı kararı, 2026-12-13). Sonuçlar operasyonel uyarı değildir.

## Ne yapar?
Gulia & Wiemer (2019) ve Gulia vd. (2024) öncü şok trafik ışığı yöntemini (FTLS), Türkiye'deki 37 GCMT ana şokunda (1998–2023, Mw ≥ 5,95) geriye dönük olarak çalıştırır.
- **İki katalog ayrı ayrı:** EMSC (bölgesel) ve USGS ComCat (küresel).
- **Her katalog için ayrı raporlanır:** durumlar, sınıf üretme oranı, yanlış alarm sayısı, erken artçı yoğunluğu, büyüklük türü bileşimi, başarısızlık nedenleri.
- **Arşiv:** önceki testler (2026-12-13 duyarlılık taraması) silinmez; sayfada ve JSON'da korunur.

## Bileşenler
| Dosya | Görev |
|---|---|
| `scripts/ftls/ftls_asama1.py` | Yöntem (yazar koduyla doğrulanmış referans; 37 test) |
| `scripts/ftls/turkiye/turkiye_test.py`, `gcmt_turkiye_1998_2023.csv` | Türkiye test düzeneği ve GCMT ana şokları |
| `scripts/ftls/modul/usgs_katalog.py` | USGS ComCat anlık görüntüsü → `data/ftls/usgs_turkiye_ftls.csv.gz` (+ `.meta.json`) |
| `scripts/ftls/modul/ftls_modul.py` | İki katalog için sonuç üretir → `data/ftls/ftls_sonuclar.json` |
| `scripts/ftls/modul/test_ftls_modul.py` | Şema, değişmezler ve yeniden üretilebilirlik testleri |
| `lab/ftls/index.html` | Sonuç sayfası (yalnız okur; hesap yapmaz) |
| `.github/workflows/ftls-modul.yml` | PR: ağ kullanmaz; sabit veriyle yeniden üretim depodakiyle birebir aynı olmalı. Aylık/elle: yeni USGS anlık görüntüsüyle yalnız rapor (depoya yazmaz) |

## Kurallar
1. **Yalıtım:** GK74, P30, b(t), Omori–Utsu ve canlı harita bu modülden etkilenmez. GK74 yalnız okunur.
2. **Renk yok:** Sınıflar trafik ışığı renkleriyle gösterilmez. Her sınıf "deneysel" etiketi taşır.
3. **Birleştirme yok:** İki katalog sonuçları birleştirilmez, yalnız yan yana gösterilir.
4. **Arşiv:** Yeni bir test, eski testleri silmez; arşive eklenir.
5. **Onay:** Sonuç dosyasının ana dala girmesi PR ve kullanıcı onayı ile olur.

## Yeniden üretme
```
python scripts/ftls/modul/usgs_katalog.py data/ftls/usgs_turkiye_ftls.csv.gz   # ağ gerekir
python scripts/ftls/modul/ftls_modul.py data/ftls/ftls_sonuclar.json
python -m pytest -q scripts/ftls
```

## Bilimsel doğrulama için gerekenler
- AFAD veya KOERI kaynaklı, düşük Mc'li, tek büyüklük türlü ve yeniden konumlandırılmış yerel katalog.
- 2024 sonrası ana şoklar için mekanizma.
- Öncü örnekleri içeren test kümesi ve ileriye dönük test.
