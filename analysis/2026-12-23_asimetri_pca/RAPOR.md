<!-- Bu dosya asimetri_pca.py tarafından üretilir; elle düzenlemeyin. -->
# Fay koridorlarında asimetri ve PCA ekseni denetimi

**Karar (2026-12-23, [#240](https://github.com/aliosmanoncel/EQ-LiveTurkiye/pull/240) ile güncellendi):** Malatya koridoru asimetriktir: fay izinin kuzeyinde 18 km, güneyinde 11 km (toplam 29 km; önceki simetrik koridor 10 + 10 km). Muradiye, Sındırgı ve Muğla simetrik kalır. PCA ekseni yalnız uzama ≥ 2 ve küme bazlı %95 güven aralığı (GA) ±15° içindeyse yazılır; 1 yıllık EMSC kataloğunda ölçütü karşılayan bölgeler: **Malatya, Muğla**. Eksenler şu notlarla yazılır:

- **Malatya:** **89°, seçime göre 86–99°**.
- **Muğla:** **95° (koşullu)**: yalnız R = 50 km'de ölçütü karşılıyor (uzama 40 km'de 1,92; 30 km'de 1,49).

> **Okumadan önce üç sınır**
>
> 1. **Kataloglar bağımsız değil.** EMSC'nin Türkiye kayıtlarının çoğu AFAD aktarımıdır: ortak pencerede EMSC olaylarının %80–93'i AFAD'la aynı konumdadır (< 0,1 km; Tablo 5). `auth` alanı bunu eksik gösterir (%6–54). İki katalogda aynı kaymayı görmek bağımsız doğrulama sayılmaz; ortak bir konum hatası ikisinde de görünür. EMSC bölgesel omurga olarak kullanılır, bağımsız konum referansı olarak değil. Bu tercihin gerekçesi ve Malatya kaymasının KOERI konumlarıyla sınanması: **[KOERI.md](KOERI.md)**.
> 2. **Sonuç küme tanımına (5 km, 3 gün) bağlıdır.** Bütün güven aralıkları ve etkin küme sayıları bu tanımla hesaplandı. Tanım ayrıca sınandı (42 tanımlı ızgara, GK74 ve en yakın komşu): **[DUYARLILIK.md](DUYARLILIK.md)**. PCA eksenleri o belgedeki kayıtlarla birlikte okunmalıdır.
> 3. **Malatya olay sayısı farkı açıklanmadı.** Önceki tablo 133, bu hesap 131 olay buluyor. Olası neden AFAD'ın sonradan yaptığı revizyonlardır; bu **doğrulanmamış bir hipotezdir** ve ileride bakılacaktır.

## Yeniden üretme

```
python analysis/2026-12-23_asimetri_pca/asimetri_pca.py             # tablolar + bu rapor
python analysis/2026-12-23_asimetri_pca/asimetri_pca.py --dogrula   # depodakilerle aynı mı
```

Ağ gerekmez; yalnız `numpy` gerekir. Eksen notlarındaki sayılar `duyarlilik4_secim.csv` dosyasından okunur (üreten: `kume_duyarlilik.py`); her şeyi sıfırdan üretmek için önce o betik çalıştırılır. Tablolar ve metindeki ölçüm sayıları betikten gelir. Girdiler:
- **EMSC:** `emsc_anlik_goruntu.csv.gz`, 11272 olay, çekim 2026-12-23T07:01:22Z; sorgu adresleri ve SHA-256 `emsc_anlik_goruntu.json` içinde.
- **AFAD:** depodaki ham arşiv (`data/arsiv/afad/ham`), 2026-12-05 – 2026-12-22 09:36:59 UTC, her olayın 2026-12-23 00:00 UTC'den önce arşive alınmış son sürümü (`alinma_zamani`). Sonradan eklenen kayıt ve sürümler bilerek okunmaz; rapor böylece arşiv büyüse de aynı kalır.
- **Fay izleri:** MTA TDFH-2026 (`data/turkiye_diri_fay_mta2026.geojson`).

## Yöntem

- **Seçim:** M ≥ 1.0, bölge merkezine ≤ 50 km, seçili faya ≤ 30 km. Merkez ve fay listesi koridor presetleriyle aynıdır. W (toplam genişlik) da aynıdır; tek fark Malatya'dır: buradaki sınama [#240](https://github.com/aliosmanoncel/EQ-LiveTurkiye/pull/240) öncesindeki W = 20 km ile yapıldı.
- **İşaretli uzaklık:** en yakın fay parçasına dik uzaklık; + izin kuzeyi (K–G izlerde batısı).
- **Küme GA'sı:** Artçılar bağımsız olmadığından olaylar değil kümeler yinelemeli çekilir (2000 tekrar, tohum 20261223). Küme: iki olay ≤ 5 km ve ≤ 3 gün ise bağlı (tek bağlantı). Etkin küme sayısı = N² / Σnᵢ².
- **Kapsama sınaması:** Üst pay yılın bir yarısında seçilir, öteki yarısında W değişmeden sınanır (bölünme 2026-06-22).
- **PCA:** olay konumlarının asal ekseni; uzama = √(λ₁/λ₂). Fay doğrultusu, parçaların uzunluk ağırlıklı eksenel ortalamasıdır; birden çok fay varsa hepsinin ortalamasıdır.

## 1. Asimetri

| katalog | bolge | N_50km | N | medyan_km | medyan_kume_GA95_alt | medyan_kume_GA95_ust | kume_sayisi | etkin_kume_sayisi | en_buyuk_kume_yuzde | kume_medyanlarinin_medyani_km | arti_yandaki_kume |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| EMSC 1 yıl | Muradiye | 664 | 643 | +3.3 | +1.6 | +6.1 | 124 | 1.9 | 73 | +5.6 | 77 |
| EMSC 1 yıl | Sındırgı | 6297 | 6287 | -3.9 | -4.3 | +4.6 | 514 | 1.6 | 79 | +3.3 | 314 |
| EMSC 1 yıl | Malatya | 3038 | 2896 | +4.5 | +3.7 | +5.4 | 995 | 124.2 | 5 | +3.6 | 701 |
| EMSC 1 yıl | Muğla | 1033 | 956 | +11.0 | +1.3 | +12.3 | 416 | 8.9 | 33 | +2.0 | 246 |
| AFAD 17 gün | Muradiye | 491 | 490 | +3.2 | +3.1 | +9.4 | 9 | 1.0 | 98 | +8.8 | 7 |
| AFAD 17 gün | Sındırgı | 205 | 205 | +0.1 | -2.4 | +4.6 | 29 | 3.0 | 51 | -0.3 | 14 |
| AFAD 17 gün | Malatya | 131 | 117 | +4.1 | +2.9 | +5.0 | 43 | 8.5 | 32 | +4.5 | 31 |
| AFAD 17 gün | Muğla | 49 | 46 | +8.2 | -5.7 | +12.0 | 21 | 6.6 | 35 | -0.3 | 9 |

Veri: [`tablo1_asimetri.csv`](tablo1_asimetri.csv)

- 1 yıllık EMSC'de medyan kayması küme GA'sına göre sıfırdan ayrılan bölgeler: Muradiye, Malatya, Muğla. Ayrılmayanlar: Sındırgı.
- **Muradiye ve Sındırgı** tek bir dizinin ağırlığındadır (etkin küme 1,9 ve 1,6); sonuç bölgenin değil o dizinin özelliği olabilir. Bu kadar az etkin kümede önyükleme aralığı da güvenilir değildir.
- **Malatya:** kayma çok sayıda kümede görülür (701/995 küme + yanda; etkin küme 124).
- **Muğla:** olay medyanı +11,0 km, küme medyanlarının medyanı yalnız +2,0 km; en büyük küme olayların %33'i. Kayma Gökova Fay Zonu'nun asimetrisinden çok kuzeydeki ayrı bir kaynağı yansıtıyor olabilir; bu bir yorumdur, sınanmadı.

## 2. Asimetrik koridor daha çok olay kapsar mı?

| bolge | W_km | secim_yarisi | sinama_yarisi | N_secim | N_sinama | secilen_ust_pay | sinama_kapsama_yuzde | simetrik_kapsama_yuzde | fark_yuzde_puan |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Muradiye | 20 | 1 | 2 | 82 | 561 | 0.80 | 89.7 | 88.4 | +1.2 |
| Muradiye | 20 | 2 | 1 | 561 | 82 | 0.70 | 41.5 | 36.6 | +4.9 |
| Sındırgı | 20 | 1 | 2 | 4613 | 1674 | 0.20 | 84.1 | 86.6 | -2.4 |
| Sındırgı | 20 | 2 | 1 | 1674 | 4613 | 0.40 | 90.9 | 87.0 | +3.9 |
| Malatya | 20 | 1 | 2 | 1554 | 1342 | 0.55 | 71.6 | 70.2 | +1.4 |
| Malatya | 20 | 2 | 1 | 1342 | 1554 | 0.75 | 67.6 | 67.4 | +0.2 |
| Muğla | 30 | 1 | 2 | 375 | 581 | 0.65 | 88.5 | 81.1 | +7.4 |
| Muğla | 30 | 2 | 1 | 581 | 375 | 0.65 | 71.5 | 66.7 | +4.8 |

Veri: [`tablo2_kapsama.csv`](tablo2_kapsama.csv)

- İki yönde fark (yüzde puan): Muradiye +1,2 / +4,9; Sındırgı −2,4 / +3,9; Malatya +1,4 / +0,2; Muğla +7,4 / +4,8.
- **Karar:** Malatya asimetrik (kuzey 18 / güney 11 km, [#240](https://github.com/aliosmanoncel/EQ-LiveTurkiye/pull/240)); Muradiye, Sındırgı ve Muğla simetrik kalır. En büyük kazanç Muğla'dadır, ancak tek küme baskınlığı nedeniyle pay kaydırılmaz.
- **Malatya kararının dayanağı bu tablo değildir.** W = 20 km sabitken payı kaydırmanın Malatya'da kazancı küçüktür (+1,4 / +0,2 puan). Karar, kuzeye kaymaya ve olayların en dar %90 aralığına (−11,2 … +18,3 km; 1 yıllık EMSC, bütün büyüklükler; [#240](https://github.com/aliosmanoncel/EQ-LiveTurkiye/pull/240)) dayanır; koridor yalnız kaydırılmadı, toplam genişliği de 20 km'den 29 km'ye çıkarıldı. Yeni genişlik bu raporda ayrıca sınanmadı.

## 3. PCA ekseni

| katalog | bolge | eksen_derece | uzama | kume_GA95_alt | kume_GA95_ust | fay_dogrultusu_derece | fark_derece | olcut |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| EMSC 1 yıl | Muradiye | 54 | 1.54 | -13 | +24 | 130 |  | yazılmaz |
| EMSC 1 yıl | Sındırgı | 116 | 1.62 | -61 | +8 | 107 |  | yazılmaz |
| EMSC 1 yıl | Malatya | 89 | 2.80 | -2 | +2 | 64 | +26 | yazılır |
| EMSC 1 yıl | Muğla | 95 | 2.68 | -5 | +2 | 80 | +16 | yazılır |
| AFAD 17 gün | Muradiye | 65 | 1.02 | -84 | +86 | 130 |  | yazılmaz |
| AFAD 17 gün | Sındırgı | 106 | 1.60 | -56 | +52 | 107 |  | yazılmaz |
| AFAD 17 gün | Malatya | 81 | 2.92 | -6 | +10 | 64 | +18 | yazılır |
| AFAD 17 gün | Muğla | 99 | 2.51 | -32 | +15 | 80 |  | yazılmaz |

Veri: [`tablo3_pca.csv`](tablo3_pca.csv)

- **Ölçüt:** uzama ≥ 2 **ve** GA'nın iki ucu da ±15° içinde. Karşılanmayan satırda eksen yorumlanmaz ve fay farkı yazılmaz.
- **Yazım:** Malatya **89°, seçime göre 86–99°**; Muğla **95° (koşullu)**: yalnız R = 50 km'de ölçütü karşılıyor (uzama 40 km'de 1,92; 30 km'de 1,49). Dayanak: [DUYARLILIK.md](DUYARLILIK.md).
- 17 günlük AFAD penceresinde ölçütü karşılayanlar: Malatya. Karar 1 yıllık veriye göre verilir.
- Eksen, 50 km'lik daire ve ≤ 30 km fay uzaklığı içindeki bütün kaynakların ortak eksenidir; tek bir fayın doğrultusu olarak okunmamalıdır.

## 4. Katalog bağımlılığı

| bolge | N_EMSC_ortak_pencere | auth_AFAD_yuzde | AFAD_ile_ayni_konum_yuzde | auth_EMSC_olanlarda_ayni_konum_yuzde | auth_AFAD_1_yil_yuzde |
| --- | --- | --- | --- | --- | --- |
| Muradiye | 420 | 54 | 93 | 88 | 54 |
| Sındırgı | 199 | 28 | 88 | 85 | 30 |
| Malatya | 123 | 36 | 89 | 83 | 42 |
| Muğla | 50 | 6 | 80 | 79 | 21 |

Veri: [`tablo5_bagimlilik.csv`](tablo5_bagimlilik.csv)

- EMSC olayı, AFAD'da ≤ 10 s ve < 0,1 km içinde bir karşılık varsa "aynı konum" sayılır. 17 günlük ortak pencere içindir; yılın tamamına genellenmesi varsayımdır.
- `auth` = EMSC olan kayıtların da %79–88'i AFAD'la aynı konumdadır; yalnız `auth` alanına bakmak bağımlılığı olduğundan küçük gösterir.

## 5. Küme tanımına ön bakış (tam sınama: [DUYARLILIK.md](DUYARLILIK.md))

| bolge | kume_km | kume_gun | kume_sayisi | etkin_kume_sayisi | medyan_GA95_alt | medyan_GA95_ust | eksen_GA95_alt | eksen_GA95_ust | pca_olcutu |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Muradiye | 2 | 1 | 170 | 2.0 | +1.5 | +6.0 | -11 | +21 | yazılmaz |
| Muradiye | 5 | 3 | 124 | 1.9 | +1.6 | +6.1 | -13 | +24 | yazılmaz |
| Muradiye | 10 | 7 | 86 | 1.8 | +0.9 | +6.7 | -12 | +24 | yazılmaz |
| Muradiye | 10 | 30 | 23 | 1.1 | +3.2 | +22.4 | -11 | +54 | yazılmaz |
| Sındırgı | 2 | 1 | 2546 | 28.5 | -5.1 | -2.6 | -4 | +4 | yazılmaz |
| Sındırgı | 5 | 3 | 514 | 1.6 | -4.3 | +4.6 | -61 | +8 | yazılmaz |
| Sındırgı | 10 | 7 | 128 | 1.1 | -4.0 | +10.4 | -83 | +81 | yazılmaz |
| Sındırgı | 10 | 30 | 34 | 1.0 | -14.9 | +5.4 | -75 | +1 | yazılmaz |
| Malatya | 2 | 1 | 2357 | 957.6 | +4.1 | +5.0 | -1 | +1 | yazılır |
| Malatya | 5 | 3 | 995 | 124.2 | +3.7 | +5.4 | -2 | +2 | yazılır |
| Malatya | 10 | 7 | 72 | 1.1 | +2.0 | +15.8 | -82 | +83 | yazılmaz |
| Malatya | 10 | 30 | 17 | 1.0 | +4.5 | +24.5 | -55 | +12 | yazılmaz |
| Muğla | 2 | 1 | 563 | 12.3 | +3.1 | +12.1 | -3 | +2 | yazılır |
| Muğla | 5 | 3 | 416 | 8.9 | +1.3 | +12.3 | -5 | +2 | yazılır |
| Muğla | 10 | 7 | 148 | 6.0 | +0.3 | +12.1 | -9 | +3 | yazılır |
| Muğla | 10 | 30 | 35 | 1.1 | -18.4 | +23.0 | -67 | +49 | yazılmaz |

Veri: [`tablo6_kume_tanimi.csv`](tablo6_kume_tanimi.csv)

- PCA kararı tanıma göre değişen: Malatya, Muğla. Medyan kaymasının sıfırdan ayrılması tanıma göre değişen: Sındırgı, Muğla.
- Geniş tanımlarda (10 km) tek bağlantı komşu kümeleri zincirleme birleştirir: Malatya'da etkin küme sayısı 124'ten 1,1'e iner. Etkin küme 1'e yaklaşınca önyükleme aralığı anlamını yitirir; değişimin ne kadarının gerçek, ne kadarının zincirlenme olduğu bu tabloyla ayrılamaz.

## 6. Önceki tabloyla karşılaştırma

Aynı AFAD penceresi; önceki değerler `analysis/2026-12-23_asama2d_fay_uzakligi`. O tabloların üretici betiği depoda yoktur; buradaki hesap bağımsız bir uygulamadır.

| bolge | N_50km_onceki | N_50km_bu | medyan_onceki_km | medyan_bu_km | eksen_onceki | eksen_bu | uzama_onceki | uzama_bu |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Muradiye | 491 | 491 | +3.14 | +3.15 | 59.5 | 65.4 | 1.02 | 1.02 |
| Sındırgı | 205 | 205 | +0.15 | +0.15 | 106.6 | 106.4 | 1.59 | 1.60 |
| Malatya | 133 | 131 | +4.24 | +4.06 | 81.1 | 81.2 | 2.98 | 2.92 |
| Muğla | 49 | 49 | +8.18 | +8.16 | 99.5 | 99.4 | 2.5 | 2.51 |

Veri: [`tablo4_onceki_tabloyla.csv`](tablo4_onceki_tabloyla.csv)

## Açık maddeler

- [x] Küme tanımının duyarlılık sınaması: [DUYARLILIK.md](DUYARLILIK.md).
- [ ] Malatya 133 / 131 farkının nedeni (hipotez: AFAD revizyonları; doğrulanmadı).
- [ ] Muğla'da kuzeydeki baskın kümenin hangi yapıyla ilişkili olduğu.
- [x] Malatya kaymasının KOERI konumlarıyla sınanması: [KOERI.md](KOERI.md).
- [ ] Öteki bölgelerin KOERI konumlarıyla sınanması; ortak istasyon ve fay geometrisi etkisi.
