# Dönüştürülmüş büyüklüklerde Weichert sınıf genişliği (#241)

2026-12-23. Betikler: `karsilastir.js` (yöntem seçimi, `sonuc.json`), `denetim.js` (uygulama denetimi, `denetim.json`).

## Sonuç

1. Sapma sabit değil ve hep yukarı değil: senaryoya göre −%3,5 ile +%5,4 arasında. Tek basamaklı ML'de yukarı, MD → ML geçişinde aşağı.
2. **Her dönemin kendi (Mc, ΔM) sınıflarını kullanan olabilirlik** bütün senaryolarda gerçek b'nin %0,5'i içinde kalır ve en düşük RMSE'yi verir. MD ve ML dönemlerinin farklı ΔM'sini de ele alır.
3. Sınıfları tek ΔM'ye hizalamak N = 3000'de yeterlidir (sapma ≤ %0,3), N = 300'de ≤ %1 ölçütünü karşılamaz (−%1,1 ile −%1,4).
4. **Ayrı bulgu:** dönüşümsüz Weichert de az olayda b'yi yaklaşık %1,3 düşük verir (N = 300: 0,988). Neden: sınıflar gözlenen en büyük olayda biter; üstündeki boş sınıflar olabilirliğe girmez. N = 3000'de %0,2'ye iner.

## Tablo: ortalama b / RMSE (gerçek b = 1, hücre başına 1000 katalog)

| Senaryo | N | Bugün (0,1 sınıfları) | Tek ΔM'ye hizalı | Dönem başına sınıf |
|---|---|---|---|---|
| Dönüşümsüz, 2 basamak (denetim) | 300 | 0,988 / 0,053 | 0,988 / 0,053 | 1,001 / 0,050 |
| Dönüşümsüz, 2 basamak (denetim) | 3000 | 0,998 / 0,017 | 0,998 / 0,017 | 1,000 / 0,017 |
| ML, tek basamak | 300 | 1,044 / 0,082 | 0,986 / 0,058 | 1,004 / 0,055 |
| ML, tek basamak | 3000 | 1,054 / 0,058 | 0,998 / 0,019 | 1,000 / 0,019 |
| ML, 2 basamak (Mc 2,9 → 2,2) | 300 | 1,004 / 0,061 | 0,989 / 0,055 | 1,003 / 0,054 |
| ML, 2 basamak (Mc 2,9 → 2,2) | 3000 | 1,014 / 0,023 | 0,998 / 0,016 | 1,000 / 0,016 |
| MD (2,9) → ML (2,2) | 300 | 0,973 / 0,069 | 0,986 / 0,063 | 1,004 / 0,058 |
| MD (2,9) → ML (2,2) | 3000 | 0,991 / 0,022 | 1,001 / 0,020 | 1,003 / 0,019 |
| MD (2,8, %15 ML) → ML (2,2) | 300 | 0,965 / 0,075 | 0,986 / 0,066 | 1,004 / 0,058 |
| MD (2,8, %15 ML) → ML (2,2) | 3000 | 0,985 / 0,024 | 1,001 / 0,019 | 1,003 / 0,018 |

Ortalamaların standart hatası 0,0005–0,0022.

## Yöntem

i. dönemin k. sınıfı [m_ik, m_ik + ΔM_i) için p_ik ∝ T_i·[exp(−β·m_ik) − exp(−β(m_ik + ΔM_i))]; β bütün dönemlerde ortaktır. ΔM'ler eşitse köşeli parantez ortak çarpana iner ve ifade Weichert (1980) olabilirliğine özdeştir.
Boş sınıflar üstte 80 sınıfa kadar katılır; "Dönem başına" sütunundaki kazancın N = 300'deki bir bölümü bundandır (madde 4).

## Sınırlar

- Sentetik; bağıntılar doğru, b sabit, Md ≥ 3,95 ML sayıldı (#199'daki ham Md ≥ 4,0 etkisi yok).
- Yukarıdaki tablo yalnız b içindir; σ, λ, uyum testi ve çizim için bkz. "Uygulama denetimi".

## Uygulama denetimi (σ, λ, uyum testi, çizim)

Sitenin kendi kodu (`csDonemSinif`, `weichertFit`, `grGofPoisson`); hücre başına 1000 katalog, uyum testi 300 katalog × B = 199. Olay sayısı Poisson, gerçek b = 1.

| Senaryo | N | Yol | b | σ / gözlenen saçılma | %95 aralığın kapsaması | λ / gerçek λ | Uyum testi haksız ret |
|---|---|---|---|---|---|---|---|
| ML, tek basamak | 300 | eski | 1,044 | 0,97 | %92,8 | 0,965 | %82 |
| ML, tek basamak | 300 | yeni | 1,006 | 0,97 | %94,7 | 0,999 | %10 |
| ML, tek basamak | 3000 | eski | 1,055 | 0,97 | %28,2 | 0,966 | %100 |
| ML, tek basamak | 3000 | yeni | 1,001 | 1,00 | %95,2 | 1,000 | %8 |
| ML, 2 basamak | 300 | eski | 1,002 | 1,02 | %95,0 | 0,920 | %54 |
| ML, 2 basamak | 300 | yeni | 1,001 | 1,01 | %94,8 | 1,002 | %11 |
| ML, 2 basamak | 3000 | eski | 1,014 | 0,98 | %87,3 | 0,920 | %100 |
| ML, 2 basamak | 3000 | yeni | 1,000 | 0,96 | %94,0 | 1,000 | %7 |
| MD → ML | 300 | eski | 0,975 | 1,05 | %92,6 | 0,917 | %21 |
| MD → ML | 300 | yeni | 1,005 | 1,01 | %95,9 | 1,004 | %11 |
| MD → ML | 3000 | eski | 0,991 | 0,98 | %91,4 | 0,914 | %99 |
| MD → ML | 3000 | yeni | 1,003 | 0,97 | %93,8 | 1,002 | %17 |
| MD (%15 ML) → ML | 300 | eski | 0,968 | 1,04 | %92,1 | 0,904 | %21 |
| MD (%15 ML) → ML | 300 | yeni | 1,006 | 1,00 | %95,2 | 1,003 | %9 |
| MD (%15 ML) → ML | 3000 | eski | 0,983 | 1,03 | %86,6 | 0,907 | %99 |
| MD (%15 ML) → ML | 3000 | yeni | 1,002 | 1,00 | %94,5 | 1,004 | %11 |

- **σ:** yeni yolda gözlenen saçılmanın 0,97–1,01 katı; %95 aralık gerçek b'yi %94–96 kapsar (eski yolda %28'e kadar düşüyordu).
- **λ:** yeni yolda gerçek değerin %0,4'ü içinde; eski yolda %3–10 düşük.
- **Uyum testi:** eski yol doğru modeli N = 3000'de neredeyse her zaman reddediyordu. Yeni yolda ret %7–17. Aynı düzenekte dönüşümsüz basamakta %5–8 bulundu (600 katalog); yani beklenen %5'in biraz üstü testin kendi özelliğidir. MD → ML geçişinde N = 3000'deki %17, MD döneminde ML olaylarının MD ızgarasına yuvarlanmasından kaynaklanıyor olabilir; ayrıca sınanmadı.
- **Çizim:** gösterim noktaları Mc'si en düşük dönemin ızgarasındadır; fit bütün dönemlerin kendi sınıflarını kullanır. Tarayıcı testi (`scripts/tarayici/weichert_donem_regresyon.js`): dönüşümsüz 7 ayarda çizim, metin, tanı ve fit nesnesi eski sürümle birebir aynı.
- **D/sd:** sınıflar dönemlere ayrıldığı için K büyür (ör. 167); çoğu sınıfın beklenen sayısı küçüktür. D/sd ve asimptotik p_χ² eski değerlerle karşılaştırılmamalı, p_boot esas alınmalıdır.

