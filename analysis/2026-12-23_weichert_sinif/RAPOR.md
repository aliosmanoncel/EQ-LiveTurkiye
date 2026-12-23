# Dönüştürülmüş büyüklüklerde Weichert sınıf genişliği (#241)

2026-12-23. Site kodu değişmez. Betik: `karsilastir.js`; çıktı: `sonuc.json`.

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
- Yalnız b sınandı. σ, λ, uyum testi ve G–R çizimi uygulamada ayrıca denetlenmelidir.
