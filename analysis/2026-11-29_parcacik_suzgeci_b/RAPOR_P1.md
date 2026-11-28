# P1 — Parçacık süzgeci (Model 1, sabit σ): sentetik duyarlılık raporu

Tarih: 2026-11-29 · Kod: `pf_ref.py` (Python referansı), `p1_sentetik.py` · Sonuçlar: `p1_sonuc.json`, `p1_senaryolar.png`, `p1_sigma.png`.
**Kapsam:** yalnızca sentetik veri; siteye kod eklenmedi. σ sabit ve elle seçiliyor (veriden σ kestirimi yok; TASARIM §10). Gerçek katalog ve tahmin tabanlı (KS) değerlendirme sonraki aşamalara bırakıldı.

## Kurulum

- **Senaryolar** (her biri 5.000 olay, Mc = 2,0, ΔM = 0,1):
  - sabit: b = 1,0
  - basamak: b = 1,0 → 0,7 (olay 2.500)
  - rampa: b = 1,2 → 0,8
  - geçici: olay 2.500–2.800 arasında b = 0,6, sonra yeniden 1,0
- **Sentetik büyüklükler:** sürekli büyüklük Mc − ΔM/2'den başlıyor ve 0,1 sınıf merkezlerine yuvarlanıyor. Bu, Aki–Utsu ΔM/2 düzeltmesiyle tutarlı (bkz. TASARIM §5 tuzağı).
- **Kestiriciler:**
  - PF Model 1: σ ∈ {0,002; 0,005; 0,01; 0,02}, parçacık sayısı N ∈ {500; 2.000; 10.000}.
  - Sabit olay sayılı pencere N = 100, adım 1, iki zaman damgasıyla: **nedensel** ("Son") ve **ortalı** (EQ-Live varsayılanı "ortalama zaman"ın eşit aralıklı sentetik zamandaki karşılığı).
- **Tekrar:** 10 bağımsız katalog (N = 10.000 için 3). İlk 200 olay ısınma olarak dışarıda bırakıldı.
- **Zaman ölçeği:** olay sırası. Gerçek katalogda takvim zamanına geçiş, olay yoğunluğuna bağlıdır (#35 aktivite paneli).

## Sonuçlar (PF için N = 2.000; 10 katalog ortalaması)

| Senaryo | Kestirici | Yanlılık | RMSE | Orta %50 kapsama | Orta %95 kapsama | Ek |
|---|---|---:|---:|---:|---:|---|
| sabit | pencere 100 (nedensel / ortalı) | 0,000 | 0,099 | — | 0,95 | |
| | PF σ = 0,002 | −0,006 | **0,047** | 0,66 | 1,00 | |
| | PF σ = 0,005 | −0,004 | 0,075 | 0,66 | 1,00 | |
| | PF σ = 0,01 | 0,000 | 0,107 | 0,66 | 1,00 | |
| | PF σ = 0,02 | +0,010 | 0,155 | 0,66 | 0,99 | |
| basamak | pencere 100 nedensel | +0,004 | 0,086 | — | 0,95 | gecikme 20 olay · önceki 50 olayda b = 0,945 |
| | **pencere 100 ortalı** | 0,000 | 0,085 | — | 0,95 | gecikme 1 · **önceki 50 olayda b = 0,850** |
| | PF σ = 0,002 | +0,009 | 0,054 | 0,62 | 0,95 | gecikme 89 · önce 0,982 |
| | PF σ = 0,005 | +0,002 | 0,066 | 0,66 | 0,99 | gecikme 22 · önce 0,961 |
| | PF σ = 0,01 | +0,004 | 0,092 | 0,66 | 0,99 | gecikme 9 · önce 0,954 |
| | PF σ = 0,02 | +0,011 | 0,132 | 0,66 | 0,99 | gecikme 3 · önce 0,957 |
| rampa | pencere 100 | ~0 | 0,098–0,099 | — | 0,95 | |
| | PF σ = 0,002 / 0,005 / 0,01 / 0,02 | +0,003…+0,012 | 0,048 / 0,075 / 0,107 / 0,155 | 0,66–0,67 | 0,99–1,00 | |
| geçici (gerçek en düşük b 0,6) | pencere 100 | ~0 | 0,099–0,104 | — | 0,93–0,94 | en düşük tahmin 0,51 |
| | PF σ = 0,002 | −0,010 | 0,086 | **0,55** | **0,87** | en düşük 0,69 (düşüş bastırıldı) |
| | PF σ = 0,005 | −0,007 | 0,086 | 0,63 | 0,97 | en düşük 0,56 |
| | PF σ = 0,01 | −0,001 | 0,108 | 0,65 | 0,99 | en düşük 0,50 |
| | PF σ = 0,02 | +0,010 | 0,152 | 0,66 | 0,99 | en düşük 0,43 |

"Gecikme": basamaktan sonra tahminin ilk kez 0,85'in altına indiği olay sayısı. "Önce": basamaktan önceki 50 olayda ortalama tahmin (gerçek b = 1,0).

**Parçacık sayısının etkisi** (σ = 0,005; aynı katalog, 5 farklı süzgeç tohumu; olay başına standart sapmanın ortalaması):

| Parçacık N | Monte Carlo yayılımı | Python süresi (5.000 olay) |
|---:|---:|---:|
| 500 | 0,010–0,012 | 0,6 s |
| 2.000 | 0,004–0,005 | 1,3 s |
| 10.000 | 0,002 | 5 s |

Yayılım yaklaşık 1/√N ile azalıyor. N = 2.000'de istatistiksel hatanın (RMSE ~0,07) yaklaşık %7'si kadar. N = 10.000 RMSE'yi iyileştirmiyor: farklar 3 katalog ile 10 katalog arasındaki örnekleme farkı düzeyinde.

## Bulgular

1. **N = 2.000 yeterli.** Monte Carlo gürültüsü istatistiksel hatanın yanında küçük kalıyor. Makaledeki N = 10⁵, bu tek boyutlu modelde ek doğruluk getirmiyor. Bu, varsayılan 2.000 kararını destekliyor.
2. **σ, kestirimin zaman ölçeğini belirler; "en iyi" σ senaryoya bağlıdır.**
   - Küçük σ (0,002): b yavaş değişiyor ya da sabitken RMSE en düşük, pencere 100'ün yarısı (0,047 ile 0,099). Ama basamağı 89 olay geç yakalıyor ve 300 olaylık geçici düşüşü bastırıyor (en düşük 0,69, gerçek 0,6).
   - σ = 0,01: tepki ve gürültü bakımından pencere 100'e benziyor (RMSE 0,09–0,11, gecikme 9 ile 20). Yani pencere boyu ile σ kabaca birbirinin yerine geçen iki zaman ölçeği ayarı.
   - σ = 0,005: bu dört senaryoda en dengeli seçenek (RMSE 0,066–0,086, gecikme 22, geçici en düşük 0,56).
   - **Sonuç:** σ tek bir sabit değer olarak "doğru" kabul edilmemeli. Arayüzde σ'nın etkisi gösterilmeli ve en az iki σ ile duyarlılık sunulmalı.
3. **PF'nin sonsal aralıkları, frekansçı güven aralığı değildir.**
   - Gerçek b sabit ya da yavaş değişirken "orta %50 sonsal" gerçek b'yi yaklaşık %66, "orta %95" yaklaşık %99–100 oranında kapsıyor: aralıklar **muhafazakâr**. Nedeni, modelin b'nin rastgele yürüdüğünü varsaymasıdır.
   - Ani ve kısa bir değişimde (geçici, σ = 0,002) kapsama %55 ve %87'ye düşüyor: aralık **dar kalıyor**, çünkü rastgele yürüyüş modeli ani sıçramayı beklemiyor.
   - Dolayısıyla bant genişlikleri kestiriciler arasında doğrudan karşılaştırılmamalı (TASARIM §3); bant tanımı her şekilde yazılmalı.
4. **Ortalı pencere değişimi önceden "görüyor" — sahte öncül riski.**
   - EQ-Live'ın varsayılan zaman damgası (pencere ortalama zamanı) basamakta düşüşü **değişimden önce** başlatıyor: basamaktan önceki 50 olayda ortalama b 0,850 (gerçek 1,0).
   - Aynı yerde nedensel pencere 0,945, PF 0,95–0,98 veriyor. Fark, pencerenin yarısının değişim sonrasına taşmasından kaynaklanıyor.
   - Gerçek bir katalogda bu, ana şoktan önce görünen bir **"öncül b düşüşü"** gibi okunabilir. Sitedeki mevcut açıklama da öncül analizler için "Son" damgasını öneriyor; bu sonuç o öneriyi nicel olarak destekliyor.
   - Nedensel tahminlerin de 1,0'ın biraz altında kalması (0,945–0,98), tahmin gürültüsünün 10 katalog üzerinden ortalamasındaki örnekleme oynamasıdır. Ortalı ile nedensel arasındaki yaklaşık 0,1'lik fark bunun çok üstünde.
5. **Yöntemler aynı şeyi ölçmüyor.** Pencere 100 yerel ve sınırlı bir olay kümesinin b'sini verir; PF geçmiş bütün olaylarla güncellenen nedensel bir durum kestirimidir ve zaman ölçeği σ ile belirlenir. Bu yüzden aralarındaki farklar algoritmik hatadan çok farklı zaman ölçeklerinden ve farklı istatistiksel anlamlardan gelir (TASARIM §10).

## Sınırlar

- Yalnızca sentetik veri kullanıldı. Senaryolar olay sırasıyla tanımlı; gerçek kümelenme, kısa süreli eksiklik (STAI) ve tamlık değişimi yok.
- Sentetik zamanda "ortalı" pencere = orta olay. Gerçek katalogda EQ-Live'ın "ortalama zaman" damgası, kümelenmenin yoğun olduğu tarafa kayar. 4. bulgunun büyüklüğü bu yüzden gerçek veride farklı olabilir; ama yönü (geleceğe taşma) aynıdır.
- PF Model 1, σ sabit. Veriden σ kestirimi ve Model 3 ayrı aşamalarda (TASARIM §10).
- Python referansı numpy'nin rastgele sayı üretecini kullanıyor. JS ile sayısal eşleşme P2'de ortak bir üreteçle (mulberry32 + Box–Muller) kurulacak.

## Önerilen sonraki adım (P2)

- Web Worker'da JS uygulaması; Python referansıyla aynı üreteç ve tohumla olay başına eşleşme testi (CI).
- Arayüzde PF varsayılan olarak σ = 0,005 ve N = 2.000 ile çalışsın; σ ∈ {0,002; 0,005; 0,01} duyarlılık seçenek olarak görünsün. Bant "orta %50 sonsal (muhafazakâr olabilir; güven aralığı değildir)" diye etiketlensin.
- Ayrı bir öneri (PF'den bağımsız): b(t) panelinde "ortalama zaman" damgası seçiliyken, büyük bir olay yakınında **"geleceği içeren pencere"** uyarısı gösterilsin. Bu ayrı bir PR'da değerlendirilebilir.
