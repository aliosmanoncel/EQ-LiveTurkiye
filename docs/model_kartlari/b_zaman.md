# b-değerinin zaman içindeki değişimi, b(t)
**Durum:** doğrulanmış analiz (betimleyici). **Kod:** `index.html`, `bt*` fonksiyonları (`btAdaptive`, `btClassOf`, `btWinNote`, `btUseCausal`). **Test:** `scripts/tarayici/bt_zaman_uyari.js`.

## Yöntem
- Kayan pencere: N = 100 olay (20–500 seçilebilir), adım N/10. Her pencerede Aki–Utsu b ve %95 aralık hesaplanır.
- Zaman damgası pencerenin ortalaması (Öncel & Wilson 2007), ortancası ya da sonu olabilir. "Pencere sonu" nedenseldir; ana şok öncesi incelemelerde önerilir.
- "b sınıfı" renkleri: düşük < 0,7, tipik 0,7–1,4, yüksek > 1,4. Bir pencere yalnız %95 aralığının tamamı bir sınıfın içindeyse renklendirilir.

## Sınırlar
Betimleyicidir. **Öncü şok trafik ışığı (FTLS) değildir**; tahmin yapmaz. Pencere büyüdükçe zaman çözünürlüğü düşer.

## Kaynaklar
Öncel & Wilson (2007); Aki (1965); Utsu (1965).
