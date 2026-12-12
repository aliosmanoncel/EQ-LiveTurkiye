# Dinamik poster: canlı EMSC doğrulaması

Tarih: 2026-11-29. Ortam: kullanıcının Chrome'u, canlı site https://aliosmanoncel.github.io/EQ-LiveTurkiye/ (main sürümü; #40/#41 işlevleri mevcut).

## Yöntem

- Site değiştirilmedi. Prototip (`kapsam.mjs` + `baslik.mjs` + çizim) `katman_uret.py` ile tek dosyaya (`canli_katman.js`) dönüştürüldü ve sayfaya **salt okuyan katman** olarak eklendi.
- Sorgu: EMSC canlı FDSN, 2000-01-01 – 2026-11-28, M ≥ 2,5, limit 20 000, parçalı sorgu açık.
- Aynı sekmede, yeniden yükleme olmadan sıra: Adıyaman → İzmit Doğusu → Marmara → Adıyaman → İzmit Doğusu.
- Site değerleri karşılaştırıldı: b(t) serisi, M–t SVG, istatistik metni, Benioff toplamı, olay sayısı, Mc ve b. Karşılaştırma üç durumda yapıldı:
  - katman eklenmeden önce;
  - katman açıkken;
  - katman kaldırıldıktan sonra yapılan yeniden sorguda.

## Sonuçlar (düzeltmeden sonra)

| Bölge | Olay | Başlık | Mc | b (%95 GA) |
|---|---|---|---|---|
| Adıyaman | 12 654 | Adıyaman – Aletsel dönem deprem analizi (2000–2026) | 3,0 | 1,03 (1,01–1,07) |
| İzmit Doğusu | 7 161 | İzmit Doğusu – Aletsel dönem deprem analizi (1999–2026) | 2,9 | 1,79 (1,75–1,89) |
| Marmara | 14 545 | Marmara – Aletsel dönem deprem analizi (1999–2026) | 2,9 | 1,51 (1,48–1,57) |

- **Site değerleri:** üç durumda da birebir aynı.
- **Başlıktaki sayılar:** olay sayısı, Mc ve b sitenin değerleriyle aynı.
- **Ekran:** çakışma ve taşma 0; Benioff eşleşmesi tamam.
- **Seyrek dönem:** canlı EMSC verisinde seyrek tarihsel dönem yok, bu nedenle başlık doğru biçimde "Aletsel dönem". Tarihsel kataloglu fikstürlerde başlık "Tarihsel ve güncel".

## Canlı testte bulunan sorunlar

1. **Sahte seyrek dönem (prototip; düzeltildi).**
   - Sorgu penceresinin UTC'deki birkaç saatlik taşması, tek bir olayı (1999-12-31 22:44 UTC) "seyrek tarihsel dönem 1999–1999 (1 kayıt)" yaptı. Başlık da yanlış biçimde "Tarihsel ve güncel" oldu.
   - Düzeltme: yoğunluk ölçütü, her yılın seçim penceresiyle kesişen payına göre normalleştirildi. Payı %25'in altındaki kenar yılları ölçütte kullanılmıyor ve bitişik yoğun döneme katılıyor.
   - Doğrulama: yeni birim testi eklendi; fikstür sonuçları değişmedi; canlıda yeniden doğrulandı.
2. **Yerel saat kayması (site; mevcut davranış, değiştirilmedi).**
   - `fetchRegionEventsLive` tarih kutusunu yerel saat olarak yorumluyor (`new Date(… + 'T00:00:00')`). FDSN sorgusu bu yüzden UTC+3 bölgesinde 1999-12-31T21:00Z'de başlıyor.
   - Sonuç: başlıktaki dönem, katalogdaki ilk olayın UTC yılından alındığı için "1999–2026" oluyor.
   - Ayrı bir site düzeltmesi önerilir; onay gerektirir.
3. **M–t görsel örneklemi en büyük olayları düşürüyor (site; mevcut davranış, değiştirilmedi).**
   - `timeBalancedSample` (3000 olay sınırı) zaman eşit aralıklı seçim yapıyor. Adıyaman'da en büyük beş olayın (M7,8, M7,5, M6,8, M6,0, M6,0) hiçbiri örneklemde yok.
   - Sitenin kendi M–t grafiğindeki en büyük nokta yarıçapı 11,3; bu M ≈ 5,8'e karşılık gelir. Yani üretimdeki sitede de M7,8 ana şoku M–t'de çizilmiyor.
   - Prototipte düzeltildi: örneklem + M ≥ 5,0 olayların tümü çiziliyor. Fikstür testine "çizimdeki maksimum = verideki maksimum" denetimi eklendi (13/13).
   - Hesaplar zaten tam listeden yapıldığı için etkilenmiyor. Site düzeltmesi ayrı onay gerektirir.
