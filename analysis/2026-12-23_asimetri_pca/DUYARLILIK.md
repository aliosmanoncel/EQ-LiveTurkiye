<!-- Bu dosya kume_duyarlilik.py tarafından üretilir; elle düzenlemeyin. -->
# Küme tanımının duyarlılık sınaması

[RAPOR.md](RAPOR.md) içindeki açık sınırın (küme tanımı: 5 km, 3 gün) sınanması. Veri, seçim ve PCA ölçütü (uzama ≥ 2 **ve** küme GA95 ±15° içinde) aynıdır; yalnız 1 yıllık EMSC kullanılır.

## Sonuç

- **Malatya: eksen kararı sağlam.** Izgaranın 30/42 tanımında, GK74'te ve en yakın komşuda eksen yazılır. Yazılmayan 12 tanımın hepsinde etkin küme sayısı 3,2 ya da altındadır: tek bağlantı olayların neredeyse tümünü zincirleyip tek kümeye toplar ve önyükleme anlamını yitirir. **Açının değeri ise yarıçapa bağlıdır:** R = 50 km'de 89°, R = 30–40 km'de 98–99°; bu kayma küme GA'sından (−2 / +2°) büyüktür.
- **Muğla: karar küme tanımına dayanıklı, seçime duyarlı.** Izgaranın 36/42 tanımında, GK74'te ve en yakın komşuda yazılır. Ancak şu seçimlerde ölçüt karşılanmaz: M ≥ 2.5, R 50 km, D 30 km (uzama 2,09, GA −36 / +11); M ≥ 1.0, R 40 km, D 30 km (uzama 1,92, GA −4 / +5); M ≥ 1.0, R 30 km, D 30 km (uzama 1,49, GA −11 / +9). Yani uzama, dairenin dış kesimindeki kümelere bağlıdır. Açı ise kararlıdır (92–99°).
- **Muradiye ve Sındırgı** hiçbir küme tanımında ölçütü karşılamaz (Muradiye 0/42, Sındırgı 0/42). Seçim değişince karşılayan durumlar: Sındırgı, M ≥ 2.5, R 50 km, D 30 km.

**Eksenler nasıl yazılır (karar, 2026-12-23):**

| Bölge | Yazım |
| --- | --- |
| Malatya | **89°, seçime göre 86–99°** |
| Muğla | **95° (koşullu)**: yalnız R = 50 km'de ölçütü karşılıyor (uzama 40 km'de 1,92; 30 km'de 1,49) |

"Etkin küme ≥ 5" sınırı bu kararın ve PCA ölçütünün parçası **değildir**: sonuçlar görüldükten sonra, yalnız okuma kolaylığı için konmuştur (bkz. Yöntem).

## Yöntem

- **Izgara:** tek bağlantı, 7 uzaklık × 6 süre = 42 tanım; 1000 önyükleme.
- **GK74:** sitedeki kural (`scripts/decluster_gk74.py`): her işaretsiz olay ileri zamana D(M), T(M) penceresini açar, artçı pencere açmaz. **Zincirlenmeyen yöntem budur.** Bu uygulama ile depodaki betiğin artçı bayrakları arasındaki fark: Muradiye 0/643, Sındırgı 0/6287, Malatya 2/2896, Muğla 1/956 olay (düzlem ve küre uzaklığı farkı).
- **En yakın komşu:** Zaliapin vd. (2008), η = Δt·r^1.6·10^(−1·M); sabit eşik log10 η = -5 ve her bölge için iki bileşenli karışımdan eşik. Bağ büyüklüğe göre ölçeklenir ama olaydan olaya sürebilir; zincirlenmeyi azaltır, tümüyle önlemez.
- **Etkin küme ≥ 5** sınırı yalnız okuma kolaylığı içindir, sonuçlar görüldükten sonra konmuştur ve PCA ölçütünün parçası **değildir**. GK74'te Malatya'nın etkin küme sayısı (4,8) bu sınırın hemen altındadır.
- **Hangi açı?** Bütün olaylardan hesaplanan eksen küme tanımına bağlı değildir; tanım yalnız belirsizliğini değiştirir. Açının savrulmasını görmek için üç açı daha hesaplandı: küme ağırlıklı (her küme bir nokta), yalnız ana olaylar ve değişen seçimle bütün olaylar.

## 1. Karar: tanıma göre

| bolge | izgara_yazilir | izgara_etkin_kume_5_ustu | GK74 | en_yakin_komsu_eta_-5 | en_yakin_komsu_karisim_esigi |
| --- | --- | --- | --- | --- | --- |
| Muradiye | 0/42 | 0/0 | yazılmaz (etkin 2.3) | yazılmaz (etkin 1.8) | yazılmaz (etkin 1.8) (η -5.7) |
| Sındırgı | 0/42 | 0/9 | yazılmaz (etkin 12.7) | yazılmaz (etkin 14.5) | yazılmaz (etkin 150.8) (η -6.0) |
| Malatya | 30/42 | 29/29 | yazılır (etkin 4.8) | yazılır (etkin 155.9) | yazılır (etkin 211.0) (η -5.3) |
| Muğla | 36/42 | 35/36 | yazılır (etkin 7.4) | yazılır (etkin 8.8) | yazılır (etkin 7.9) (η -4.3) |

Veri: [`duyarlilik2_karar.csv`](duyarlilik2_karar.csv)

**Malatya** (✓ yazılır; parantezde eksen GA95 ve etkin küme sayısı)

| uzaklık \ süre | 0.5 gün | 1 gün | 3 gün | 7 gün | 14 gün | 30 gün |
| --- | --- | --- | --- | --- | --- | --- |
| 1 km | ✓ (-1 / +1; 1816) | ✓ (-1 / +1; 1550) | ✓ (-1 / +1; 1126) | ✓ (-1 / +1; 525) | ✓ (-1 / +1; 432) | ✓ (-3 / +2; 153) |
| 2 km | ✓ (-1 / +1; 1287) | ✓ (-1 / +1; 958) | ✓ (-1 / +1; 446) | ✓ (-2 / +2; 265) | ✓ (-3 / +3; 81) | ✓ (-8 / +4; 5) |
| 3 km | ✓ (-1 / +1; 916) | ✓ (-1 / +1; 599) | ✓ (-2 / +2; 323) | ✓ (-2 / +2; 86) | ✓ (-6 / +3; 7) | ✗ (-18 / +5; 3) |
| 5 km | ✓ (-1 / +1; 779) | ✓ (-1 / +1; 449) | ✓ (-2 / +2; 124) | ✓ (-7 / +4; 7) | ✗ (-14 / +18; 1) | ✗ (-17 / +45; 1) |
| 7 km | ✓ (-1 / +1; 648) | ✓ (-1 / +1; 366) | ✓ (-3 / +2; 44) | ✓ (-5 / +12; 2) | ✗ (-71 / +82; 1) | ✗ (-66 / +28; 1) |
| 10 km | ✓ (-1 / +1; 517) | ✓ (-2 / +2; 168) | ✓ (-5 / +3; 10) | ✗ (-82 / +83; 1) | ✗ (-57 / +65; 1) | ✗ (-54 / +11; 1) |
| 15 km | ✓ (-1 / +1; 352) | ✓ (-2 / +2; 82) | ✗ (-43 / +67; 1) | ✗ (-67 / +71; 1) | ✗ (-10 / +52; 1) | ✗ (-67 / +0; 1) |

Veri: [`duyarlilik1_tanimlar.csv`](duyarlilik1_tanimlar.csv)

**Muğla**

| uzaklık \ süre | 0.5 gün | 1 gün | 3 gün | 7 gün | 14 gün | 30 gün |
| --- | --- | --- | --- | --- | --- | --- |
| 1 km | ✓ (-3 / +2; 22) | ✓ (-3 / +2; 16) | ✓ (-3 / +1; 11) | ✓ (-3 / +1; 11) | ✓ (-4 / +2; 10) | ✓ (-4 / +2; 10) |
| 2 km | ✓ (-3 / +2; 14) | ✓ (-3 / +2; 12) | ✓ (-4 / +2; 10) | ✓ (-4 / +2; 9) | ✓ (-5 / +2; 9) | ✓ (-7 / +2; 9) |
| 3 km | ✓ (-3 / +2; 13) | ✓ (-4 / +2; 10) | ✓ (-5 / +2; 9) | ✓ (-5 / +2; 9) | ✓ (-6 / +2; 8) | ✓ (-9 / +3; 8) |
| 5 km | ✓ (-4 / +2; 12) | ✓ (-5 / +2; 10) | ✓ (-5 / +2; 9) | ✓ (-7 / +3; 8) | ✓ (-9 / +3; 8) | ✗ (-15 / +3; 6) |
| 7 km | ✓ (-4 / +2; 12) | ✓ (-5 / +2; 10) | ✓ (-6 / +2; 8) | ✓ (-7 / +3; 8) | ✓ (-13 / +4; 6) | ✗ (-27 / +2; 1) |
| 10 km | ✓ (-4 / +2; 12) | ✓ (-5 / +2; 10) | ✓ (-7 / +2; 8) | ✓ (-9 / +3; 6) | ✗ (-25 / +6; 3) | ✗ (-68 / +51; 1) |
| 15 km | ✓ (-4 / +2; 12) | ✓ (-5 / +2; 9) | ✓ (-6 / +2; 7) | ✓ (-8 / +4; 4) | ✗ (-23 / +28; 1) | ✗ (-1 / +75; 1) |

Veri: [`duyarlilik1_tanimlar.csv`](duyarlilik1_tanimlar.csv)

## 2. Açı ne kadar savruluyor?

| bolge | aci | neyi_degistirince | n | eksenel_ortalama | SS | en_kucuk | en_buyuk | aralik_genisligi |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Muradiye | bütün olaylar | küme tanımı (açı tanımdan bağımsızdır) | 45 | 54 | 0.0 | 54 | 54 | 0 |
| Muradiye | küme ağırlıklı | küme tanımı, tümü | 45 | 71 | 7.2 | 58 | 96 | 38 |
| Muradiye | küme ağırlıklı | küme tanımı, etkin küme ≥ 5 | 0 |  |  |  |  |  |
| Muradiye | yalnız ana olaylar | küme tanımı, tümü | 45 | 71 | 7.1 | 58 | 96 | 38 |
| Muradiye | yalnız ana olaylar | küme tanımı, etkin küme ≥ 5 | 0 |  |  |  |  |  |
| Muradiye | bütün olaylar | seçim (M, R, D, yarı yıl, en büyük küme) | 11 | 60 | 8.7 | 51 | 81 | 30 |
| Sındırgı | bütün olaylar | küme tanımı (açı tanımdan bağımsızdır) | 45 | 116 | 0.0 | 116 | 116 | 0 |
| Sındırgı | küme ağırlıklı | küme tanımı, tümü | 45 | 99 | 22.0 | 50 | 123 | 73 |
| Sındırgı | küme ağırlıklı | küme tanımı, etkin küme ≥ 5 | 12 | 117 | 9.0 | 86 | 122 | 37 |
| Sındırgı | yalnız ana olaylar | küme tanımı, tümü | 45 | 99 | 21.7 | 49 | 123 | 74 |
| Sındırgı | yalnız ana olaylar | küme tanımı, etkin küme ≥ 5 | 12 | 117 | 7.9 | 90 | 122 | 32 |
| Sındırgı | bütün olaylar | seçim (M, R, D, yarı yıl, en büyük küme) | 11 | 114 | 6.3 | 100 | 125 | 25 |
| Malatya | bütün olaylar | küme tanımı (açı tanımdan bağımsızdır) | 45 | 89 | 0.0 | 89 | 89 | 0 |
| Malatya | küme ağırlıklı | küme tanımı, tümü | 45 | 83 | 16.9 | 3 | 100 | 97 |
| Malatya | küme ağırlıklı | küme tanımı, etkin küme ≥ 5 | 31 | 88 | 1.3 | 84 | 90 | 6 |
| Malatya | yalnız ana olaylar | küme tanımı, tümü | 45 | 83 | 17.0 | 8 | 103 | 95 |
| Malatya | yalnız ana olaylar | küme tanımı, etkin küme ≥ 5 | 31 | 88 | 1.3 | 84 | 90 | 5 |
| Malatya | bütün olaylar | seçim (M, R, D, yarı yıl, en büyük küme) | 11 | 90 | 4.0 | 86 | 99 | 13 |
| Muğla | bütün olaylar | küme tanımı (açı tanımdan bağımsızdır) | 45 | 95 | 0.0 | 95 | 95 | 0 |
| Muğla | küme ağırlıklı | küme tanımı, tümü | 45 | 90 | 10.2 | 42 | 137 | 95 |
| Muğla | küme ağırlıklı | küme tanımı, etkin küme ≥ 5 | 39 | 90 | 2.6 | 80 | 94 | 14 |
| Muğla | yalnız ana olaylar | küme tanımı, tümü | 45 | 91 | 8.1 | 59 | 125 | 66 |
| Muğla | yalnız ana olaylar | küme tanımı, etkin küme ≥ 5 | 39 | 91 | 2.5 | 80 | 94 | 14 |
| Muğla | bütün olaylar | seçim (M, R, D, yarı yıl, en büyük küme) | 11 | 95 | 2.1 | 92 | 99 | 7 |

Veri: [`duyarlilik3_aci_kararliligi.csv`](duyarlilik3_aci_kararliligi.csv)

- **Malatya:** etkin küme ≥ 5 olan tanımlarda küme ağırlıklı eksen 84–90°, ana olay ekseni 84–90°; seçim değişince 86–99°. Önyükleme SS'si bu tanımlarda 0,4–3,2°.
- **Muğla:** aynı sırayla 80–94°, 80–94° ve 92–99°; önyükleme SS'si 1,1–4,6°.
- "Tümü" satırlarındaki büyük savrulma, birkaç kümeye inen tanımlardan gelir; ör. Malatya'da 10 km / 7 gün tanımında küme ağırlıklı desen neredeyse yuvarlaktır (uzama 1,03) ve açısı tanımsızdır.
- Küme GA'sı yalnız örneklemeyi ölçer. Seçimden gelen savrulma GA'dan büyük olabildiği için eksen, GA'sının yanında seçim aralığıyla verilmelidir.

## 3. Seçim değişince

| bolge | secim | N | etkin_kume_sayisi | eksen | uzama | eksen_GA95_alt | eksen_GA95_ust | pca_olcutu | bos_pencere_ekseni | bos_pencere_uzamasi |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Muradiye | M ≥ 1.0, R 50 km, D 30 km | 643 | 1.9 | 54 | 1.54 | -13.2 | +25.1 | yazılmaz | 123 | 1.51 |
| Muradiye | M ≥ 1.5, R 50 km, D 30 km | 386 | 2.2 | 58 | 1.66 | -12.7 | +16.5 | yazılmaz | 123 | 1.51 |
| Muradiye | M ≥ 2.0, R 50 km, D 30 km | 174 | 2.5 | 61 | 1.88 | -13.4 | +17.6 | yazılmaz | 123 | 1.51 |
| Muradiye | M ≥ 2.5, R 50 km, D 30 km | 62 | 2.6 | 53 | 1.71 | -49.3 | +40.2 | yazılmaz | 123 | 1.51 |
| Muradiye | M ≥ 1.0, R 40 km, D 30 km | 626 | 1.8 | 53 | 1.56 | -15.6 | +18.8 | yazılmaz | 122 | 1.30 |
| Muradiye | M ≥ 1.0, R 30 km, D 30 km | 584 | 1.5 | 52 | 1.54 | -20.8 | +14.9 | yazılmaz | 116 | 1.18 |
| Muradiye | M ≥ 1.0, R 50 km, D 20 km | 604 | 1.6 | 62 | 1.25 | -34.7 | +68.2 | yazılmaz | 124 | 2.24 |
| Muradiye | M ≥ 1.0, R 50 km, D 15 km | 572 | 1.5 | 81 | 1.22 | -63.0 | +57.6 | yazılmaz | 124 | 2.89 |
| Muradiye | en büyük küme çıkarılmış (5 km / 3 gün) | 171 | 73.7 | 68 | 1.44 | -17.1 | +16.6 | yazılmaz |  |  |
| Muradiye | yılın ilk yarısı | 82 | 33.3 | 67 | 1.36 | -38.7 | +40.3 | yazılmaz |  |  |
| Muradiye | yılın ikinci yarısı | 561 | 1.4 | 51 | 1.46 | -22.7 | +32.3 | yazılmaz |  |  |
| Sındırgı | M ≥ 1.0, R 50 km, D 30 km | 6287 | 1.6 | 116 | 1.62 | -57.0 | +7.1 | yazılmaz | 83 | 1.12 |
| Sındırgı | M ≥ 1.5, R 50 km, D 30 km | 2737 | 2.6 | 117 | 1.67 | -14.0 | +9.9 | yazılmaz | 83 | 1.12 |
| Sındırgı | M ≥ 2.0, R 50 km, D 30 km | 929 | 4.5 | 114 | 1.94 | -8.0 | +9.7 | yazılmaz | 83 | 1.12 |
| Sındırgı | M ≥ 2.5, R 50 km, D 30 km | 369 | 11.5 | 113 | 2.33 | -7.4 | +10.1 | yazılır | 83 | 1.12 |
| Sındırgı | M ≥ 1.0, R 40 km, D 30 km | 6154 | 1.5 | 119 | 1.66 | -82.7 | +69.7 | yazılmaz | tanımsız | 1.02 |
| Sındırgı | M ≥ 1.0, R 30 km, D 30 km | 5837 | 1.4 | 125 | 1.81 | -7.7 | +58.5 | yazılmaz | tanımsız | 1.00 |
| Sındırgı | M ≥ 1.0, R 50 km, D 20 km | 6154 | 1.5 | 112 | 1.73 | -50.4 | +5.4 | yazılmaz | 78 | 1.40 |
| Sındırgı | M ≥ 1.0, R 50 km, D 15 km | 5958 | 1.5 | 109 | 2.03 | -36.4 | +4.8 | yazılmaz | 78 | 1.56 |
| Sındırgı | en büyük küme çıkarılmış (5 km / 3 gün) | 1346 | 12.1 | 100 | 1.13 | -50.4 | +29.3 | yazılmaz |  |  |
| Sındırgı | yılın ilk yarısı | 4613 | 1.3 | 120 | 1.63 | -85.0 | +84.5 | yazılmaz |  |  |
| Sındırgı | yılın ikinci yarısı | 1674 | 3.3 | 109 | 1.54 | -28.8 | +14.7 | yazılmaz |  |  |
| Malatya | M ≥ 1.0, R 50 km, D 30 km | 2896 | 124.2 | 89 | 2.80 | -2.2 | +2.0 | yazılır | 73 | 1.41 |
| Malatya | M ≥ 1.5, R 50 km, D 30 km | 1151 | 161.5 | 90 | 2.88 | -2.4 | +2.2 | yazılır | 73 | 1.41 |
| Malatya | M ≥ 2.0, R 50 km, D 30 km | 410 | 100.1 | 89 | 2.85 | -2.7 | +2.9 | yazılır | 73 | 1.41 |
| Malatya | M ≥ 2.5, R 50 km, D 30 km | 161 | 68.0 | 86 | 2.75 | -5.3 | +4.4 | yazılır | 73 | 1.41 |
| Malatya | M ≥ 1.0, R 40 km, D 30 km | 1987 | 71.7 | 98 | 2.16 | -3.5 | +3.5 | yazılır | 73 | 1.34 |
| Malatya | M ≥ 1.0, R 30 km, D 30 km | 1246 | 37.6 | 99 | 2.24 | -4.5 | +7.3 | yazılır | 69 | 1.24 |
| Malatya | M ≥ 1.0, R 50 km, D 20 km | 2764 | 139.7 | 88 | 3.02 | -2.7 | +2.4 | yazılır | 73 | 1.65 |
| Malatya | M ≥ 1.0, R 50 km, D 15 km | 2541 | 138.2 | 86 | 3.09 | -2.8 | +2.6 | yazılır | 73 | 1.80 |
| Malatya | en büyük küme çıkarılmış (5 km / 3 gün) | 2748 | 165.5 | 89 | 2.79 | -2.4 | +2.1 | yazılır |  |  |
| Malatya | yılın ilk yarısı | 1554 | 44.7 | 89 | 2.80 | -3.1 | +2.4 | yazılır |  |  |
| Malatya | yılın ikinci yarısı | 1342 | 135.3 | 90 | 2.80 | -3.6 | +3.2 | yazılır |  |  |
| Muğla | M ≥ 1.0, R 50 km, D 30 km | 956 | 8.9 | 95 | 2.68 | -5.4 | +2.0 | yazılır | 98 | 1.35 |
| Muğla | M ≥ 1.5, R 50 km, D 30 km | 524 | 8.9 | 96 | 2.54 | -7.8 | +2.6 | yazılır | 98 | 1.35 |
| Muğla | M ≥ 2.0, R 50 km, D 30 km | 164 | 9.0 | 95 | 2.21 | -14.7 | +5.4 | yazılır | 98 | 1.35 |
| Muğla | M ≥ 2.5, R 50 km, D 30 km | 40 | 6.3 | 92 | 2.09 | -36.4 | +11.1 | yazılmaz | 98 | 1.35 |
| Muğla | M ≥ 1.0, R 40 km, D 30 km | 491 | 185.9 | 92 | 1.92 | -4.5 | +4.6 | yazılmaz | 99 | 1.36 |
| Muğla | M ≥ 1.0, R 30 km, D 30 km | 355 | 142.7 | 99 | 1.49 | -10.6 | +9.3 | yazılmaz | 96 | 1.27 |
| Muğla | M ≥ 1.0, R 50 km, D 20 km | 835 | 6.9 | 97 | 3.02 | -7.6 | +2.2 | yazılır | 87 | 1.62 |
| Muğla | M ≥ 1.0, R 50 km, D 15 km | 721 | 6.5 | 97 | 3.34 | -10.7 | +2.9 | yazılır | 85 | 1.94 |
| Muğla | en büyük küme çıkarılmış (5 km / 3 gün) | 639 | 227.2 | 93 | 2.12 | -3.7 | +3.5 | yazılır |  |  |
| Muğla | yılın ilk yarısı | 375 | 138.8 | 94 | 2.04 | -5.8 | +4.6 | yazılır |  |  |
| Muğla | yılın ikinci yarısı | 581 | 3.3 | 97 | 3.17 | -9.1 | +2.9 | yazılır |  |  |

Veri: [`duyarlilik4_secim.csv`](duyarlilik4_secim.csv)

- R: merkezden uzaklık, D: faya uzaklık. Küme tanımı burada 5 km / 3 gündür. "Boş pencere": aynı seçim alanına düzgün dağılmış noktaların ekseni; seçim biçiminin tek başına ürettiği yönü gösterir.
- Malatya'da ölçütü karşılamayan seçim: yok. Eksen boş pencereden 16° ayrıdır.
- **Muğla ve pencere etkisi:** varsayılan seçimde eksen (95°) boş pencerenin ekseniyle (98°) neredeyse aynıdır. Yine de pencere tek açıklama değildir: tek başına yalnız 1,35 uzama üretir (gözlenen 2,68) ve D 15 km'ye indirilince pencere ekseni 85°'ye dönerken deprem ekseni 97°'de kalır.
- R daha büyük alınarak sınanamadı: veri 50 km'lik daire için çekildi.

## Sınırlar

- EMSC ve AFAD bağımsız değildir (RAPOR.md); bu sınama konum hatasını değil küme tanımını sınar.
- Kümeler seçim alanı içinde kurulur; alan dışındaki bağlar görülmez (kenar etkisi).
- En yakın komşu için b = 1 ve df = 1.6 sabit alındı; bölgeye göre kestirilmedi. Karışım eşiği, iki tepe zayıf ayrıldığında (ör. Sındırgı) güvenilir değildir.
