# QC-2 eşik doğrulaması — yeniden üretim betiği

`qc2_esik_dogrulama.py`, PR #122'deki QC-2 sürüm 2 kesme kuralının (`index.html` → `dkKesmeSinifla`) doğrulama
sayılarını yeniden üretir ve depodaki sonuç dosyalarıyla karşılaştırır.

## Tek satırda doğrulama (depo kökünden)

```bash
python3 scripts/qc2/qc2_esik_dogrulama.py                 # gerçek kataloglar; yalnız standart kütüphane (Python ≥ 3.8), < 1 sn
python3 -m pip install -r scripts/qc2/requirements.txt && python3 scripts/qc2/qc2_esik_dogrulama.py --simulasyon   # + simülasyon, ~30 sn
```

Çıkış kodu 0 = bütün karşılaştırmalar tuttu; 1 = fark var (fark yazdırılır).

## Ne üretilir, hangi girdiden

| Sonuç | Girdi | Kural / parametre | Karşılaştırılan dosya |
| --- | --- | --- | --- |
| Kesik yakalama **56/60**, "kesik değil" yanlış alarm **0/18**, USGS işaret **0/45** (eski kural A: 48/60, 0/18, 0/45) | `scripts/tarayici/fixtures/qc2_gercek_katalog_histogramlari.json`: 238 pencere, 0,1 birimlik büyüklük histogramları | N ≥ 50; sınıf 0,1; mod = en kalabalık sınıf (eşitlikte küçük); basamak h[mod−1]+h[mod−2] < r·h[mod], r = 0,10; sızıntı mod altı < s·N, s = 0,05 (ayrıca s = 0,10) | `analysis/2026-12-14_dinamik_katalog_qc/qc2v2_gercek_kataloglar.csv` (238 satır × 13 alan) ve fikstürdeki `beklenen` (tarayıcı K2f paritesi) |
| Eşik ızgarası (r × s = 5 × 5) ve vaka tablosu | Sentetik kataloglar: doğal (G–R, b ∈ {0,8; 1,0; 1,3}, algılama Φ((M−2,0)/σ), σ ∈ {0,05; 0,1; 0,2; 0,3}), 0,2 adımlı doğal, etkisiz kesme, kesik (kesme 2,0; sızıntı 0–%5); N ∈ {50, 100, 300, 1 000, 5 000}; 160 vaka × 150 tekrar | tohum `numpy.random.default_rng(2026)` | `qc2v2_esik_izgarasi.csv`, `qc2v2_simulasyon_vaka.csv` |

Etiketler pencere kimliğinden belgelenmiş kurala göre türetilir (betiğin başındaki açıklamada ve fikstürün `etiket`
alanında): "kesik" = EMSC dinamik 2015–2022 (yıllık ve çok yıllı) ve statik tarihsel EMSC kısmı; "kesik değil" = EMSC
dinamik 2023–2026; diğerleri "bilinmiyor" ya da "karışık". Paydalar yalnız N ≥ 50 pencereleri sayar (65 kesik
pencerenin 60'ı).

## Tekrarlanabilirlik düzeyi

Gerçek katalog sonuçları **histogram düzeyinde** yeniden üretilir. Histogramlar 2026-12-14'te EMSC ve USGS FDSN
dinamik sorgularından ve sitenin statik kataloglarından (`data/eq_historical.json`, `data/eq_marmara_catalog.json`)
bir kez çıkarıldı. **Ham olay listeleri repoda yoktur** ve `data/` dosyaları otomatik güncellenir; bu betik ham
katalogları yeniden üretmez. Bugün canlı servislerden çekilecek bir katalog farklı histogram verebilir.

Simülasyon, `requirements.txt` sürümleriyle depodaki CSV'leri birebir üretir (2026-12-19'da doğrulandı).

## Seçenekler

- `--cikti KLASÖR`: üretilen CSV'leri bu klasöre yazar.
- `--fikstur-yaz`: fikstüre `katalog`, `bolge`, `donem`, `etiket` alanlarını ekler; `h` ve `beklenen` değişmez.
