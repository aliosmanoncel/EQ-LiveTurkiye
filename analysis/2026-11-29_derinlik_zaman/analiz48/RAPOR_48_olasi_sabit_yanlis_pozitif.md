# #48 ek inceleme: "olası sabit derinlik" ölçütünün yanlış pozitif ve yanlış negatif davranışı

Tarih: 2026-11-29 · Sınıflandırıcı: `derinlik-kalite/1.0.0` (dal `derinlik-zaman-prototip`, değiştirilmedi).

Kapsam: `data/` salt okunur kullanıldı. Commit yok. Derinlik kümeleri fiziksel olarak yorumlanmamıştır. Yalnız ölçütün ayırt etme gücü sınanmıştır.

Ölçüt: tamsayı değer; kaynak+dönem grubunda pay ≥ %5; yerel maksimum; ±3 km komşu ortancasının ≥ 3 katı; grup N ≥ 50.

## 1. Yöntem

| Sınama | Ne ölçer | Dayanak |
|---|---|---|
| S1 Ondalık fazlalık oranı F | Tamsayı değerdeki sayımın, aynı değerin ±0,4 km ondalık komşularına oranı. Bu oran, karışık çözünürlüklü yuvarlama modelinin beklentisine bölünür. F ≈ 1: yuvarlamayla uyumlu. F ≫ 1: nokta kütlesi. | Çözünürlük oranı p grupta değerden bağımsız varsayılır (sınırlılık: EMSC çok ajanslıdır). |
| S2 Sentetik benzetim | Sabitleme yokken işaretleme oranı (YP) ve 5 km'ye eklenmiş nokta kütlesini yakalama oranı (duyarlılık). | 200 tekrar; N = 100 / 1000 / 10 000; ondalık payı p = 0,03 / 0,25. |
| S3 Bağımsız katalog eşleştirmesi | Aynı olaylar için EMSC ve AFAD derinliklerinin uyumu. | Marmara; \|Δt\| ≤ 10 s, ≤ 30 km, \|ΔM\| ≤ 0,6. AFAD dosyası 2000 kayıtlık örneklemdir. |
| S4 Katalog kalite bayrağı | ISC-GEM `dep_q` ve `dep_unc` ile çapraz tablo. | A/B/C tanımı Di Giacomo vd. (2018) ile ayrıca doğrulanmalıdır. |
| S5 Zaman ve büyüklük ayrıştırması | EMSC 2020+ 5 km payının yıl ve M sınıfına göre dağılımı, ondalık raporlama payı ile birlikte. | Betimsel. |

## 2. Bulgular

### 2.1 Yanlış pozitif kaynakları

**Dar gerçek kümeler (S2).**
- Tamsayıya yuvarlanmış normal dağılımda σ ≤ 1,0 km ise tepe değeri her N için %95–100 oranında işaretlendi.
- σ = 1,5 km'de oran N = 100 için %14–16, N ≥ 1000 için ≤ %1,5.
- Yani ölçüt, yaklaşık 1 km'den dar bir gerçek yoğunlaşmayı sabit değerden ayıramaz.

**Küçük gruplar (S2).**
- N = 100'de geniş tek tepeli dağılımlarda işaretleme oranı %4–17.
- İki tepeli dağılımda oran %27–41. N ≥ 1000'de oran ≈ 0.
- Mevcut alt sınır (N ≥ 50) bu YP oranını engellemiyor.

**Katalogun kendi kalite bayrağıyla çelişki (S4, ISC-GEM).**
- "Olası sabit" işaretli 24 559 olayın 5 676'sı `dep_q = A`: %23,1 (%95 GA: 22,6–23,6).
- Bu olayların medyan `dep_unc` değeri 3,7–4,5 km. Ölçüm sınıfındaki A olaylarında bu değer 5,0 km.
- Değerler 10 ve 15 km, tüm dönemlerde.
- Katalogun kendi sınıflamasına göre bunlar iyi kısıtlanmış derinliklerdir ve ölçüt bunları sabit adayı sayıyor.

### 2.2 Yanlış negatif kaynakları

**Orta büyüklükte nokta kütlesi (S2).**
- Geniş arka plan (8 ± 4 km) üzerine 5 km'de q = %5 ek kütle hiçbir N'de güvenilir biçimde yakalanmadı (0–%9).
- q = %10 için yakalama %0–43 ve N büyüdükçe düşüyor (N = 10 000'de %0). Neden: ±3 km komşu ortancası da arka planla yüksek, dolayısıyla 3× koşulu sağlanmıyor.
- q = %20'de yakalama %98–100.

**Yakın aday değerler (S1, gözlenen veri).** İki aday ≤ 3 km aralıklı olduğunda biri ötekinin komşu ortancasını yükseltiyor:
- EMSC Türkiye 2010–2019'da 5 km (pay %14,6, F = 10,1) işaretlenmedi. Komşu 2 km'nin payı %23,3.
- EMSC Marmara 1998–2009'da 5 km (pay %13,8, F = 5,9) işaretlenmedi.
- EMSC Marmara 2010–2019'da 5 km (pay %16,0, F = 6,4) ve 10 km (pay %9,7, F = 8,9) işaretlenmedi.
- EMSC Türkiye 2020–2022'de yıllık uygulamada 5 km (pay %11,5–15) işaretlenmedi. Bu yıllarda 2 km işaretli.

**Ondalık çözünürlüğü yüksek katalogda tepe (S1, AFAD).**
- AFAD 2010–2019 ve 2020+ gruplarında 7 km işaretli (pay %15,9 ve %34,7).
- Buna karşın F = 1,0–1,8. Ondalık komşular (6,6–7,4) da orantılı biçimde yoğun.
- S1 bu değeri tamsayı nokta kütlesi olarak doğrulamıyor. Sabit başlangıç derinliği ile dar gerçek küme bu veriyle ayrılamaz.

### 2.3 EMSC 2020+ 5 km yoğunlaşması (Adıyaman)

| Yıl | n (EMSC, Adıyaman) | 5 km payı (%95 GA) | Ondalık raporlama payı |
|---|---|---|---|
| 2018–2019 | 36 / 39 | %25,0 / %23,1 | %0 |
| 2020–2022 | 278 / 43 / 59 | %39,6 / %41,9 / %44,1 (2022: 32,2–56,7) | %0 |
| 2023 | 1351 | %51,5 (48,9–54,2) | %4,8 |
| 2024 | 220 | %14,5 (10,5–19,8) | %55,5 |
| 2025 / 2026 | 96 / 74 | %6,3 / %1,4 | %63,5 / %68,9 |

**5 km payının seyri.**
- 5 km payı 2023 dizisinden önce (2020–2022) zaten %40–44 düzeyinde.
- Ondalık raporlamanın başladığı 2024'te pay %14,5'e, ardından %1–6'ya iniyor.
- Aynı kırılma Türkiye geneli EMSC verisinde de var: ondalık payı 2020–2023'te %0–8, 2024–2026'da %51–61.

**Sınıflandırıcıya etkisi.**
- Sabit `2020+` dönem sınırı iki farklı raporlama rejimini tek grupta birleştiriyor.
- Grup düzeyindeki F (3,7) bu nedenle karışık ve yorumlanamaz.
- 2020–2023'te ondalık veri bulunmadığından S1 bu yıllarda uygulanamıyor.

**Büyüklüğe göre (Türkiye EMSC 2020+).**
- 5 km payı M 2,5–4,4 aralığında %17–18, M ≥ 4,5'te %10.
- 10 km payı M ile artıyor: %11 → %35.

**Bağımsız katalog (S3, Marmara).**
- EMSC'de 5 km olan eşleşmelerde AFAD derinliği ±1 km içinde: 2/14 = %14 (GA %4–40).
- EMSC ölçüm sınıfında aynı oran: 27/113 = %24 (GA %17–33).
- 5 km olaylarında AFAD derinliklerinin medyanı 9,9 km, çeyrekler arası 4,6–12,7 km.
- Örneklem küçük ve güven aralıkları çakışıyor; anlamlı fark gösterilemedi.

## 3. Değerlendirme: ölçüt yeterli mi?

Frekans ve şekil ölçütü (%5 + yerel tepe + 3×) tek başına yeterli değildir:

1. Gerçek dar kümeleri (σ ≲ 1 km) ve küçük grupları yanlış pozitif olarak işaretleyebilir.
2. Orta büyüklükte (≤ %10) ya da başka bir adaya ≤ 3 km uzaklıktaki sabit değerleri kaçırabilir.
3. Sabit on yıllık dönem sınırları, katalog raporlama rejimi değişimlerini (EMSC 2024 çözünürlük kırılması) gruplar içinde karıştırıyor.

EMSC 2020+ 5 km yoğunlaşmasının gerçek derinlik dağılımından ayrılmasında en güçlü elde edilebilir kanıt şekil değildir. Kanıt, bu yoğunlaşmanın raporlama çözünürlüğü kırılmasıyla eşzamanlı çökmesidir. Bu bir katalog özelliği saptamasıdır; neden ve fiziksel yorum içermez.

## 4. Öneriler (uygulanmadı; onay gerektirir)

| # | Değişiklik | Gideren sorun |
|---|---|---|
| Ö1 | Gruplamayı sabit on yıllar yerine yıllık ondalık payı değişim noktalarına (raporlama rejimi) göre yapmak | Rejim karışımı |
| Ö2 | p ≥ 0,1 olan gruplarda S1 fazlalık oranını birincil kanıt yapmak (ör. F ≥ 3). Tamsayı-yalnız gruplarda üçüncü durum: "belirlenemez – çözünürlük yetersiz" | Dar küme YP'si; AFAD 7 km |
| Ö3 | Komşu ortancasını, işaretlenmiş öteki adaylar çıkarılarak yinelemeli hesaplamak | Yakın aday YN'si |
| Ö4 | Grup alt sınırını 50'den ≈ 500'e çıkarmak (S2'de N = 1000'de YP ≈ 0) | Küçük grup YP'si |
| Ö5 | Katalog kalite alanı varsa öncelikli olsun: ISC-GEM `dep_q = A` ve küçük `dep_unc` → "ölçüm (yuvarlanmış değer)" | ISC-GEM çelişkisi |
| Ö6 | Bağımsız katalog uyumunu yalnız destekleyici kanıt olarak raporlamak (tam AFAD/KOERI kataloğu gerekir; mevcut örneklem n = 130) | Güç yetersizliği |

## 5. Sınırlılıklar

- S1, ondalık raporlama olasılığının değerden bağımsız olduğunu varsayar. EMSC'nin ajans karışımı bunu ihlal edebilir; örneğin Marmara 2010–2019'da 7 km için F = 0,24.
- S3 örneklemi küçüktür.
- ISC-GEM A/B/C tanımı bu çalışmada kaynağından doğrulanmadı.
- Benzetim dağılımları temsilî seçilmiştir; gerçek katalog dağılımlarını kapsamaz.

Çıktılar: `analiz.mjs`, `ek.mjs`, `sonuc.json` (yeniden üretilebilir; sabit tohum 20261129).
