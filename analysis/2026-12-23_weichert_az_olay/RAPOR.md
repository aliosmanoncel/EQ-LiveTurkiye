# Dönüşümsüz Weichert'te az olay sapması ve uyum testi (#253)

2026-12-23. Betik: `olc.js`; bütün sayılar: `sonuc.json`. Sitenin fonksiyonları `index.html`'den (4b60e997) okunur; site kodu değişmedi. Veri sentetik.

## Sonuç

1. **Sapma doğrulandı.** Bugünkü hesap b'yi N = 50'de %6,0, 100'de %3,2, 300'de %1,3, 1000'de %0,5, 3000'de %0,2 düşük verir (6 hücrenin ortalaması).
2. **Açık üst sınıf sapmayı giderir.** Kalan yukarı sapma N = 100'de %0,9, N = 50'de %1,9'dur; tek basamakta b·N/(N−1) beklentisiyle uyumludur.
3. **λ belirgin biçimde etkilenmiyor.** Bugünkü yolda da λ oranı bütün hücrelerde 0,992–1,004. Plandaki "λ biraz düşük olmalı" beklentisi ölçümde önemli bir etki olarak çıkmadı (tek basamakta iki yol özdeş; iki basamakta fark ≤ %1,1).
4. **Uyum testi, doğru modeli bugün de fazla reddediyor:** dönüşümsüzde ortalama %7,7 (B = 199'da nominal %4,5). Açık üst sınıf bunu %9,1'e çıkarır.
5. **Neden: üst sınıf sınırının gözlenen en büyük olaya göre seçilmesi.** Sınır M = 7'de sabitlenince ret %4,6'ya iner; b ve λ değişmez, σ %0,4'ten az değişir (N = 100'de en çok %0,4; N ile azalır).
6. **MD → ML'deki %17 iki nedenin toplamıdır:** Md → ML geçişindeki yuvarlama ve aynı üst sınır sorunu. İkisi birlikte kaldırılınca ret %3,7.

## Kabul ölçütleri (ölçümden önce kondu; N ≥ 100, 24 hücre)

| Ölçüt | Bugün | Açık üst sınıf |
|---|---|---|
| b, N/(N−1) beklentisinin %0,5'i içinde | 8/24 | 23/24 |
| %95 kapsama %93–97 | 22/24 | 24/24 |
| λ oranı 0,99–1,01 | 24/24 | 24/24 |
| Uyum testi reddi bugünkünden yüksek değil | – | **sağlanmadı** (%7,9 → %9,1) |

Dışarıda kalan tek b hücresi: N = 100, iki basamak, b = 1; ölçüt oranı 0,994 (−%0,6; standart hata %0,2). Gerçek b'ye oranı 1,004'tür; N/(N−1) tek basamaklı kestirici içindir, iki basamakta yaklaşıktır.

## Tablo 1: b sapması, kapsama, ret (6 hücre: b = 0,8 / 1,0 / 1,2 × tek ve iki basamak)

| N | b/gerçek b, bugün | açık | Göreli RMSE, bugün | açık | %95 kapsama, bugün | açık | Ret, bugün | açık |
|---|---|---|---|---|---|---|---|---|
| 50 | 0,940 | 1,019 | %15,7 | %13,9 | %91,8–92,9 | %95,3–96,1 | %6,7 | %9,4 |
| 100 | 0,968 | 1,009 | %10,4 | %9,6 | %92,2–94,9 | %94,5–96,2 | %7,6 | %9,4 |
| 300 | 0,987 | 1,002 | %5,7 | %5,5 | %93,6–94,8 | %94,7–95,4 | %8,6 | %9,4 |
| 1000 | 0,995 | 1,001 | %3,0 | %3,0 | %94,0–95,3 | %94,6–95,5 | %7,7 | %9,1 |
| 3000 | 0,998 | 1,000 | %1,7 | %1,7 | %94,2–95,1 | %94,1–95,5 | %7,9 | %8,4 |

Hücre başına 2000 katalog (uyum testi: ilk 1000, B = 199). Hücrede b oranının standart hatası %0,03–0,36; ret oranınınki yaklaşık %0,7–1,0. İki yol aynı kataloglarda ölçüldü.

## Tablo 2: üst sınıf sınırı ve uyum testi reddi (dönüşümsüz, b = 1, 1000 katalog)

| N | Basamak | Bugün | Açık (veriye bağlı sınır) | Açık (sabit sınır, M = 7) |
|---|---|---|---|---|
| 100 | tek | %8,5 | %10,5 | %3,7 |
| 100 | iki | %7,2 | %9,2 | %3,9 |
| 300 | tek | %9,4 | %10,8 | %4,8 |
| 300 | iki | %9,3 | %9,5 | %4,8 |
| 3000 | tek | %8,5 | %8,9 | %4,5 |
| 3000 | iki | %7,7 | %8,5 | %5,7 |

Bu ek kol plandaki dört adımın dışındadır; 4. ölçüt sağlanmadığı için eklendi.

## Tablo 3: MD → ML, N = 3000 (1000 katalog)

| Kol | Ret | b |
|---|---|---|
| Bugünkü düzenek | %14,7 ± 1,1 | 1,0035 |
| Md 3,95 geçişi yok | %7,5 ± 0,8 | 1,0006 |
| ML olayları kendi sınıflarında | %9,5 ± 0,9 | 1,0005 |
| Sabit üst sınır | %9,0 ± 0,9 | 1,0035 |
| Geçiş yok + sabit üst sınır | %3,7 ± 0,6 | 1,0006 |

Önceki raporun %16,7'si (300 katalog) bununla uyumludur. Geçişte ML 3,3 olayları Md 3,9 sınıfına yuvarlanır: o sınıfta olay beklenenin 1,36 katı, sonraki dört sınıfta 0,88–0,89 katıdır. Geçiş yokken bütün oranlar 0,99–1,00.

## Yöntem

- **bugün:** `renderGutenbergRichterCS` içindeki sınıflar (Mx ve fit aralığı boş): 0,1'lik, gözlenen en büyük olayda biter. **açık:** aynı sınıflar + üstte n = 0, w = ∞ sınıfı (#257'deki yöntem).
- Olay sayısı Poisson, büyüklükler 0,1'e yuvarlı. Tek basamak: Mc 2,4, 15 yıl. İki basamak: Mc 2,9 (7 yıl) → 2,2 (8 yıl).
- B = 199'da p < 0,05 koşulu 9/200 = %4,5'e karşılık gelir; sitede B = 999'dur.

## Sınırlar

- MD → ML düzeneğinde Md ≥ 3,95 ML sayıldı. Sitede ham Md ≥ 4,0 Mw kabul edilir (#199); oradaki süreksizlik farklıdır ve burada ölçülmedi. Aynı dönemde ML ve MD karışınca ML'nin MD ızgarasına yuvarlanması ise site kodunda vardır.
- M = 7 sınırı yalnız denemedir; uygulanacak sınır, gözlenen en büyük olay 7'yi aşsa da veriden bağımsız kalacak biçimde seçilmelidir. Sabit sınır K'yi büyütür, D/sd'yi düşürür; p_boot esas alınmalıdır.
- Gerçek katalogla sınanmadı (#236).

## Öneri

1. Mx boşken açık üst sınıf **ve** uyum testinde veriden bağımsız üst sınır aynı PR'da uygulanmalı. Yalnız birincisi ret oranını artırır.
2. N = 50'deki yaklaşık %2'lik kalan sapma düzeltilmez, belgelenir (onaylanan karar).
3. ML–MD yuvarlaması ayrı issue: etkisi b'de %0,3, asıl etkisi uyum testinde.

## Yineleme (depo kökünde)

```
node analysis/2026-12-23_weichert_az_olay/olc.js sapma 300 2000 1000 s_300.json
node analysis/2026-12-23_weichert_az_olay/olc.js ust 300 1000 u_300.json
node analysis/2026-12-23_weichert_az_olay/olc.js gecis bugun 1000 g_bugun.json
```
