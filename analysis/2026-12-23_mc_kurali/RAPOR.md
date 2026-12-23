# Karma MD + ML kataloğunda Mc kuralı: sentetik karşılaştırma (#242, #197)

2026-12-23. Karar ve uygulama: son bölüm. Betik: `karsilastir.js`; çıktı: `sonuc.json`.

## Sonuç

1. **En yüksek Mc, sapmayı çoğunluk kuralından çoğu durumda azaltıyor, ama her durumda değil.** Kazanç ikinci bağıntının Mc çevresindeki payına bağlı. İki kuralın farklı Mc verdiği kataloglarda "en yüksek Mc"nin RMSE'si şu kadar hücrede daha düşük: pay %10–15'te 11/19, %15–20'de 14/20, %20–30'da 22/24, %30–50'de 24/24 (hücre = senaryo × μ × N).
2. **Kaybettiği başlıca yerler:** Md ≥ 4,0 olayları ham kaldığında (F; sitedeki bugünkü durum, #199) pay %20'nin altındayken belirgin, μ = 3,0'da %30'a kadar; MD ölçeği sıkışıksa (E) pay %20'nin altındaki hücrelerin çoğunda.
3. **Bedeli:** İki kural ayrıldığında kullanılan olayların yaklaşık %53–75'i kaybolur.
4. En düşük Mc hiçbir senaryoda en iyi değil. Tür başına Mc D ve F'nin bütün hücrelerinde, C'nin yarısında en iyi; A, B ve E'de b'yi yüksek verir (1,05–1,67).
5. Çalışma sırasında sitede ayrı bir hata bulundu (aşağıda). Bütün tablolar bu hata giderilmiş eşikle hesaplandı.

## Yöntem

- Gerçek b = 1 (Mw'de). Olaylar MD ve ML popülasyonlarına q payıyla ayrılır, 0,1'lik sınıfa yuvarlanır; Mc, dönüşüm ve b sitenin kendi fonksiyonlarıyla hesaplanır.
- N = 300 ve 2000, q = 0,30 / 0,50 / 0,70 / 0,85, hücre başına 400 katalog. μ, MD kataloğunun tamlık merkezi (3,0 ve 2,6).
- Kurallar yalnız karışıklık koşulunun (ikinci bağıntı ≥ %10) sağlandığı kataloglarda karşılaştırılır.
- Denetim: tek türlü kataloglarda medyan b 0,97–1,00.

## Kurallar

**μ = 3,00, N = 2000**

| Senaryo | ML payı q | Çoğunluk b / RMSE | En yüksek Mc b / RMSE | En düşük Mc b | Tür başına Mc b | Kalan olay (en yüksek / çoğunluk) |
|---|---|---|---|---|---|---|
| A. Bağıntılar doğru | 0,50 | 0,84 / 0,16 | 1,04 / 0,07 | 0,84 | 1,34 | %34 |
| A. Bağıntılar doğru | 0,70 | 0,75 / 0,24 | 1,02 / 0,05 | 0,75 | 1,25 | %39 |
| A. Bağıntılar doğru | 0,85 | 1,01 / 0,04 | 1,01 / 0,04 | 0,68 | 1,15 | %100 |
| B. A + ML payı büyüklükle artar | 0,50 | 0,83 / 0,17 | 1,03 / 0,06 | 0,83 | 1,34 | %34 |
| B. A + ML payı büyüklükle artar | 0,70 | 0,75 / 0,24 | 1,02 / 0,05 | 0,75 | 1,25 | %39 |
| B. A + ML payı büyüklükle artar | 0,85 | 1,01 / 0,04 | 1,01 / 0,04 | 0,68 | 1,16 | %100 |
| C. A + büyüklük hatası σ = 0,2 | 0,50 | 0,80 / 0,20 | 0,91 / 0,10 | 0,80 | 1,18 | %34 |
| C. A + büyüklük hatası σ = 0,2 | 0,70 | 0,73 / 0,26 | 0,94 / 0,07 | 0,73 | 1,13 | %39 |
| C. A + büyüklük hatası σ = 0,2 | 0,85 | 0,97 / 0,05 | 0,97 / 0,05 | 0,67 | 1,08 | %100 |
| D. MD→ML bağıntısı yanlış (0,6 kayma) | 0,50 | 0,71 / 0,28 | 0,81 / 0,19 | 0,65 | 0,99 | %47 |
| D. MD→ML bağıntısı yanlış (0,6 kayma) | 0,70 | 0,89 / 0,11 | 0,89 / 0,11 | 0,62 | 0,99 | %100 |
| D. MD→ML bağıntısı yanlış (0,6 kayma) | 0,85 | 0,95 / 0,06 | 0,95 / 0,06 | 0,61 | 1,00 | %100 |
| E. MD ölçeği sıkışık | 0,70 | 0,87 / 0,14 | 0,85 / 0,16 | 0,87 | 1,51 | %30 |
| E. MD ölçeği sıkışık | 0,85 | 0,67 / 0,33 | 0,90 / 0,11 | 0,67 | 1,26 | %48 |
| F. A + Md ≥ 4,0 ham kalır (sitedeki durum, #199) | 0,50 | 0,70 / 0,30 | 0,64 / 0,36 | 0,70 | 0,79 | %34 |
| F. A + Md ≥ 4,0 ham kalır (sitedeki durum, #199) | 0,70 | 0,68 / 0,32 | 0,74 / 0,26 | 0,68 | 0,83 | %39 |
| F. A + Md ≥ 4,0 ham kalır (sitedeki durum, #199) | 0,85 | 0,85 / 0,15 | 0,85 / 0,15 | 0,64 | 0,88 | %100 |

**μ = 2,60, N = 2000**

| Senaryo | ML payı q | Çoğunluk b / RMSE | En yüksek Mc b / RMSE | En düşük Mc b | Tür başına Mc b | Kalan olay (en yüksek / çoğunluk) |
|---|---|---|---|---|---|---|
| A. Bağıntılar doğru | 0,50 | 0,81 / 0,19 | 0,96 / 0,06 | 0,81 | 1,11 | %31 |
| A. Bağıntılar doğru | 0,70 | 0,72 / 0,28 | 0,97 / 0,05 | 0,72 | 1,08 | %37 |
| A. Bağıntılar doğru | 0,85 | 0,98 / 0,04 | 0,98 / 0,04 | 0,65 | 1,05 | %100 |
| B. A + ML payı büyüklükle artar | 0,50 | 0,81 / 0,19 | 0,96 / 0,06 | 0,81 | 1,17 | %31 |
| B. A + ML payı büyüklükle artar | 0,70 | 0,72 / 0,27 | 0,97 / 0,05 | 0,72 | 1,13 | %37 |
| B. A + ML payı büyüklükle artar | 0,85 | 0,98 / 0,04 | 0,98 / 0,04 | 0,66 | 1,08 | %100 |
| C. A + büyüklük hatası σ = 0,2 | 0,50 | 0,80 / 0,20 | 0,90 / 0,11 | 0,80 | 1,07 | %31 |
| C. A + büyüklük hatası σ = 0,2 | 0,70 | 0,72 / 0,28 | 0,94 / 0,08 | 0,72 | 1,06 | %37 |
| C. A + büyüklük hatası σ = 0,2 | 0,85 | 0,96 / 0,05 | 0,96 / 0,05 | 0,65 | 1,03 | %100 |
| D. MD→ML bağıntısı yanlış (0,6 kayma) | 0,50 | 0,70 / 0,26 | 0,88 / 0,13 | 0,65 | 0,98 | %45 |
| D. MD→ML bağıntısı yanlış (0,6 kayma) | 0,70 | 0,93 / 0,08 | 0,93 / 0,08 | 0,61 | 0,98 | %100 |
| D. MD→ML bağıntısı yanlış (0,6 kayma) | 0,85 | 0,96 / 0,05 | 0,96 / 0,05 | 0,59 | 0,99 | %100 |
| E. MD ölçeği sıkışık | 0,70 | 0,98 / 0,04 | 0,84 / 0,16 | 0,98 | 1,67 | %25 |
| E. MD ölçeği sıkışık | 0,85 | 0,73 / 0,27 | 0,90 / 0,10 | 0,73 | 1,41 | %41 |
| F. A + Md ≥ 4,0 ham kalır (sitedeki durum, #199) | 0,50 | 0,75 / 0,24 | 0,75 / 0,25 | 0,75 | 0,90 | %31 |
| F. A + Md ≥ 4,0 ham kalır (sitedeki durum, #199) | 0,70 | 0,69 / 0,30 | 0,83 / 0,17 | 0,69 | 0,91 | %37 |
| F. A + Md ≥ 4,0 ham kalır (sitedeki durum, #199) | 0,85 | 0,91 / 0,10 | 0,91 / 0,10 | 0,64 | 0,94 | %100 |

## İkinci bağıntının payına göre RMSE (çoğunluk → en yüksek Mc, N = 2000)

Yalnız iki kuralın farklı Mc verdiği kataloglar.

| Senaryo | μ | %10–15 | %15–20 | %20–30 | %30–50 |
|---|---|---|---|---|---|
| A. | 3,00 | 0,12 → 0,06 | 0,10 → 0,09 | 0,15 → 0,07 | 0,23 → 0,05 |
| A. | 2,60 | 0,12 → 0,08 | 0,19 → 0,07 | 0,19 → 0,05 | 0,28 → 0,05 |
| B. | 3,00 | 0,11 → 0,06 | 0,10 → 0,08 | 0,15 → 0,06 | 0,23 → 0,05 |
| B. | 2,60 | 0,12 → 0,07 | 0,19 → 0,07 | 0,19 → 0,05 | 0,27 → 0,05 |
| C. | 3,00 | 0,14 → 0,12 | 0,14 → 0,13 | 0,20 → 0,10 | 0,26 → 0,07 |
| C. | 2,60 | 0,14 → 0,13 | 0,20 → 0,11 | 0,20 → 0,08 | 0,28 → 0,08 |
| D. | 3,00 | — | — | 0,32 → 0,31 | 0,33 → 0,25 |
| D. | 2,60 | — | — | 0,29 → 0,21 | 0,32 → 0,17 |
| E. | 3,00 | 0,12 → 0,17 | 0,17 → 0,14 | 0,32 → 0,12 | 0,34 → 0,09 |
| E. | 2,60 | 0,09 → 0,18 | 0,05 → 0,14 | 0,26 → 0,13 | 0,27 → 0,09 |
| F. | 3,00 | 0,28 → 0,43 | 0,29 → 0,36 | 0,30 → 0,36 | 0,32 → 0,26 |
| F. | 2,60 | 0,20 → 0,31 | 0,24 → 0,25 | 0,25 → 0,24 | 0,30 → 0,17 |

## Bulunan hata: Mc sınıfının yuvarlamayla düşmesi

`bGridRound` değeri 6 haneye yuvarlıyordu. KOERI Md zincirinde Mc_Mw 7 ondalıklıdır (ör. Md 2,8 → 2,2615442; yuvarlanan 2,261544). Yuvarlama aşağı düşünce `M ≥ Mc − 1e-9` koşulu M = Mc sınıfının tamamını eler. Kaynak Md 2,4–3,9 arasındaki 16 Mc değerinden 8'i etkilenir (2,6–2,9 ve 3,6–3,9). Koşul: zincir seçili, Mc MD bağıntısından ve katalogda sınıf dışı en az bir büyüklük var.

- Sentetik (yalnız MD, μ = 2,6, N = 2000): b 0,84; düzeltmeyle 0,99.
- Depodaki Marmara EMSC dosyası (`gercek_etki.js`): 2006–2011 yıllarında b 0,90–1,22 → 1,40–2,05; 2005–2025'te 0,91 → 1,19. 2005, 2012 ve 2018–2025 değişmez.
- Hatalı eşikle alınan ilk tablo karşılaştırma için `sonuc_yuvarlama_hatali.json`'da duruyor.

Düzeltme ayrı PR'dadır. Düzeltmeden sonra MD yıllarında çıkan b = 1,4–2,1 değerleri fiziksel yorum için kullanılmamalıdır: E senaryosundaki gibi sıkışık bir MD ölçeğiyle de uyumludur, bu veriyle ayırt edilemez.

## Sınırlar

- Bütün sonuçlar sentetiktir. Gerçek katalogların A–F'den hangisine yakın olduğu bilinmiyor; #236'daki doğrulama bunu sınayacak.
- Gerçek b tek değer (1,0) ve zamanda sabit; dönem içinde Mc değişimi modellenmedi.
- Pay aralıkları q'ların karışımıdır; hücrelerdeki katalog sayısı 30 ile 469 arasındadır.
- `analysis/tur_gecisi/RAPOR.md`'deki MD dönemi b değerleri bu hatadan etkilenmiş olabilir; düzeltme birleşince yeniden hesaplanmalıdır.

## Uygulanan kural (2026-12-23)

Mc çevresinde (±0,25) ikinci bağıntının payı ≥ %20 ise bu paya ulaşan bağıntılardan Mc_Mw'si en yüksek olan, değilse en çok olaya uygulanan bağıntı kullanılır (`MC_KURAL_ESIK`, `mcScale`). Tek Mc yolu ve dönem kipi aynı kuralı kullanır.

- **Eşik neden %20:** altında kazanç tutarsız (25/39 hücre), olay kaybı ise %53–75; üstünde 46/48 hücrede kazanç var.
- **Sitenin kendi kuralıyla sınama** (`sonuc.json`, `site`): iki kuralın ayrıldığı 71 hücrede RMSE, çoğunluğa göre 50'sinde düşük, 17'sinde eşit (fark ≤ 0,005), 4'ünde yaklaşık 0,01 yüksek.
- **Gerçek katalog** (EMSC tarihsel, 1°×1°, KOERI Md zinciri): 241 hücrenin 76'sında Mc yükselir (medyan +0,62). İki kuralla da N ≥ 50 olan 36 hücrede medyan b 0,67 → 0,86. Bu hücrelerde gerçek b bilinmediği için bu bir doğrulama değil, değişimin büyüklüğüdür.
- **Kısıt (#199):** Md ≥ 4,0 olayları ham kaldığı sürece bu kural da b'yi düşük verebilir. F senaryosunda (N = 2000, ML payı %70) çoğunluk 0,68–0,69, yeni kural 0,74–0,83 verir; gerçek değer 1'dir. #199 çözülünce F yeniden koşulmalıdır.
- Betikteki `cogunluk` ve `enyuksek` kuralları artık betiğin içinde tanımlıdır; site kuralı değişse de karşılaştırma yinelenebilir.
