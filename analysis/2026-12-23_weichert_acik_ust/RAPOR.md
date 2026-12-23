# Açık üst sınıf ve sabit uyum testi sınırı: uygulama denetimi (#253)

2026-12-23. Betik `denetim.js`, sayılar `denetim.json`. Sitenin kendi fonksiyonları; sentetik, gerçek b = 1; 2000 katalog, uyum testi 1000 katalog × B = 199 (nominal ret %4,5). Karar ölçümü: `analysis/2026-12-23_weichert_az_olay/` (#262).

| Senaryo | N | b | b·(N−1)/N | %95 kapsama | λ / gerçek λ | Haksız ret |
|---|---|---|---|---|---|---|
| dönüşümsüz, tek basamak | 50 | 1,020 | 0,999 | %94,3 | 1,001 | %3,9 |
| dönüşümsüz, tek basamak | 100 | 1,011 | 1,001 | %95,8 | 1,004 | %4,1 |
| dönüşümsüz, tek basamak | 300 | 1,003 | 1,000 | %95,7 | 1,002 | %3,9 |
| dönüşümsüz, tek basamak | 3000 | 1,000 | 1,000 | %94,6 | 1,000 | %3,1 |
| dönüşümsüz, iki basamak | 50 | 1,014 | 0,994 | %96,0 | 1,001 | %3,8 |
| dönüşümsüz, iki basamak | 100 | 1,007 | 0,997 | %95,8 | 1,001 | %3,8 |
| dönüşümsüz, iki basamak | 300 | 1,002 | 0,999 | %94,8 | 0,999 | %4,6 |
| dönüşümsüz, iki basamak | 3000 | 1,000 | 1,000 | %95,0 | 1,000 | %3,8 |
| MD → ML | 300 | 1,006 | 1,002 | %95,1 | 1,003 | %4,5 |
| MD → ML | 3000 | 1,004 | 1,003 | %95,1 | 1,001 | %9,6 |
| MD → ML, Md 3,95 geçişi yok | 300 | 1,003 | 1,000 | %95,1 | 1,001 | %4,6 |
| MD → ML, Md 3,95 geçişi yok | 3000 | 1,001 | 1,000 | %95,5 | 1,002 | %4,4 |

- **Dönüşümsüz:** N ≥ 100'de b, N/(N−1) beklentisinin %0,5'i içinde; haksız ret %3,1–4,6 (önceki kodda %6–9, #262).
- **MD → ML, N = 3000:** kalan %9,6 ret Md 3,95 geçişindeki yuvarlamadan gelir (geçiş yokken %4,4); #263.
- **σ:** açık sınıf, üst olayların dağılım bilgisini taşımadığı için tam bölünmüş sınıflara göre ortalama 0,4/N kadar büyüktür (N = 100: %0,4). b, λ ve D bölünmeden etkilenmez.
- **Sınır:** M ≥ 10 bir olay sınırı yeniden veriye bağlar; pratikte beklenmez.
- Gerçek katalogla doğrulama yapılmadı (#236).
