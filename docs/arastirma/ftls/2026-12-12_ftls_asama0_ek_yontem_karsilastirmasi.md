# FTLS Aşama 0 eki: GW2019 ve Gulia vd. 2024 yöntemlerinin karşılaştırması

**Tarih:** 2026-12-12. Kod, EQ-Live ve GitHub ana dalında değişiklik yapılmadı.

**Kaynaklar:**
- Gulia & Wiemer 2019 (Nature): ETH Research Collection'daki tam metin; yöntem bölümü okundu.
- Gulia vd. 2024 (SRL 95(6), 3579–3592): kullanıcının Zotero kütüphanesindeki PDF; bölümler 1–7, duyarlılık analizi ve sonuç bölümü okundu.

## 1. Karşılaştırma tablosu

| Konu | Eski seismo-report | GW2019 | Gulia vd. 2024 | Aşama 0 referans kodu |
|---|---|---|---|---|
| **Katalog** | EMSC küresel, M ≥ 2.5, `limit=2000` | Yerel katalog (İtalya Mw, JMA) | Yerel yüksek çözünürlüklü kataloglar (ANSS, JMA, HORUS, AEIC). EMSC yalnız odak mekanizması için kullanılıyor. En büyük derinlik 40 km; genel Mc 1.0. | EMSC (Mindanao), sayfalı |
| **Referans b (b_ref)** | Tek pencere: 100 gün; b-positive, olmazsa MLE | 250 olaylık kayan pencere; b değerlerinin medyanı; MAXC; Shi & Bolt ML | Kutu içinde T0'dan ana şoka kadar; **N_pre = 150** olaylık kayan pencere, b-positive, pencerelerin **ortalaması**. 150 olay yoksa hiposantra en yakın 150 olay. | Tek pencere, düzeltilmiş b-positive |
| **Arada M6+ olay** | Dışlanmıyor | Dönem başlangıcı seçilerek kaçınılmış (ör. Kumamoto için 2012) | **Kural:** M6+ ve sonrasındaki olaylar referansa girmez, yalnız öncesi kullanılır. | D1 senaryosu bu kuralın aynısı |
| **Mekânsal hacim** | 560 km kare kutu | Düğüm düzlemine 3 km mesafe; Wells & Coppersmith boyutları | GCMT/EMSC odak mekanizması, Wells & Coppersmith (1994) uzunluk/genişlik, düzlem her yönde 3 km genişletiliyor. İlk saatte en çok artçı içeren kutu seçiliyor. | 560 km kare kutu ve daireler (duyarlılık) |
| **Sonrası b** | Tek pencere | 400 olaylık kayan pencere; uzman seçimi dışlama süresi (ör. 3 gün) | İlk 1 saat dışlanıyor; 300 olaylık kayan pencere; **Mc ön-kesmesi MAXC + 0.2**, sonra b-positive; en az **50 pozitif fark** | Tek pencere, ön-kesme yok |
| **δMc ve ayrık düzeltme** | Yok | Uygulanamaz (klasik ML) | Okunan bölümlerde δMc değeri ve ayrık düzeltme **belirtilmemiş** | δMc = Δm = 0.1, Tinti–Mulargia düzeltmesi |
| **Sınıflar** | 3 sınıf: <0.90 K; 0.90–1.10 S; ≥1.10 Y | <−%10 kırmızı, >+%10 yeşil, arası turuncu/sarı | **4 sınıf** (12 saatlik Δb ortalaması): ≥110 yeşil; 100–110 sarı; 90–100 turuncu; <90 kırmızı. Tek bir Δb ≥ %110 olursa analiz durur ve sonuç yeşil. **Nihai durum:** 72. saatte altı 12 saatlik ortalamanın ortalaması. | 3 sınıf + önyükleme olasılıkları |
| **Belirsizlik** | Yok | Şekillerde önyükleme ±1 SD; sınıflamaya girmiyor | Sınıflamaya girmiyor (yalnız ± değerleri raporlanıyor) | %95 önyükleme aralığı ve P(sınıf) |
| **Geçerlilik alanı** | Belirtilmemiş | M ≥ 6; “çok iyi ağ kapsaması” | M ≥ 6.0; test bölgeleri İtalya, Japonya, Kaliforniya ve Alaska; karadaki diziler; derinlik ≤ 40 km | — |

## 2. Beş doğrulama sorusunun yanıtı

1. **Referans kataloğu ve zaman penceresi:** 2024 protokolü yerel kataloğu, yüksek kalite döneminin başlangıcından (T0) ana şoka kadar ve 150 olaylık kayan pencerelerin ortalamasıyla kullanıyor. Eski koddaki “100 gün, tek pencere, küresel EMSC” bu protokolle uyumlu değil.
2. **Mekânsal hacim:** Fay düzlemine dayalı kutu kullanılıyor (Wells & Coppersmith + 3 km). 560 km kare kutunun iki makalede de karşılığı yok.
3. **δMc ve ayrık düzeltme:** Okunan bölümlerde açık bir değer yok. 2024'ün getirdiği asıl ek, b-positive'den önce MAXC + 0.2 ön-kesmesi. Yazarlar ön-kesme yapılmazsa b-positive'in kısa süreli eksiklik döneminde düşük yanlı kaldığını raporluyor.
   - **Not:** Aşama 0'daki STAI simülasyonunda b-positive yanlı çıkmamıştı. Simülasyon eksikliği keskin bir büyüklük eşiğiyle modelliyordu; gerçek kayıplar (koda örtüşmesi vb.) daha karmaşık. Bu nedenle makalenin ampirik bulgusu esas alınmalı ve ön-kesme Aşama 1'e eklenmeli.
4. **Ayrı büyük diziler:** 2024'ün açık bir kuralı var: M6+ ve sonrası referanstan çıkarılır. Aşama 0'daki D1 senaryosu bu kuralın aynısıydı (Mindanao: R = 0.99–1.02, SARI). Ayrıca fay kutusu kullanılsaydı Mw 7.4 ana şoka 515 km uzakta olduğu için kutuya hiç girmezdi.
5. **Önyükleme ve sınıflama:** İki makalede de belirsizlik sınıfı belirlemiyor. 2024 belirsizliği zaman ortalamasıyla (12 saat ve 72 saat) azaltıyor. Önyüklemeyi karar kuralına katmak makalelerden sapma olur. Ancak bilgi olarak gösterilmesi yöntemi değiştirmez.

## 3. Mindanao için ek sonuç

Mindanao ana şoku 50 km derinlikte ve analiz küresel EMSC kataloğuyla (Mc ≈ 3.0–3.5, büyüklüklerin %88–94'ü genel tip “m”) yapıldı. Oysa 2024 protokolü yerel kataloglar ve 40 km'ye kadar derinlik için test edilmiş. Bu nedenle **Mindanao, yöntemin doğrulandığı alanın dışında.** Eski KIRMIZI sonuç hem referans kirliliği hem de geçerlilik alanı nedeniyle desteklenmiyor. Protokole uygun (fay kutusu + yerel katalog) bir yeniden hesaplama mevcut verilerle mümkün değil.

## 4. Aşama 1 karar önerileri (onayınızı bekliyor)

| # | Karar | Öneri |
|---|---|---|
| K1 | Referans | 2024 protokolü: b-positive, N_pre = 150 kayan pencere, ortalama, M6+ ve sonrası dışlanır, genel Mc ön-kesmesi. Katalog Türkiye için yerel katalog olmalı; hangi katalog olduğu ayrıca karara bağlanacak. |
| K2 | Hacim | Wells & Coppersmith fay kutusu + 3 km; düzlem ilk saatteki artçı sayısıyla seçilir. Wells & Coppersmith katsayıları uygulamadan önce özgün makaleden doğrulanmalı. |
| K3 | Tahminci | δMc = 0.1 ve Tinti–Mulargia düzeltmesi (seismostats ile doğrulandı). Sonrası pencerelerinde MAXC + 0.2 ön-kesmesi, en az 50 pozitif fark, 300 olaylık pencere, ilk 1 saat dışlanır. |
| K4 | Sınıflama | 2024'teki 4 sınıf ve 12 saat / 72 saat kuralı birebir uygulanır. Önyükleme aralığı yalnız bilgi olarak gösterilir. Aralık 90 ve 110 eşiklerini kapsıyorsa “istatistiksel olarak ayırt edilemiyor” notu eklenir; renk değiştirilmez. |
| K5 | Kapsam ve iletişim | Yalnız M ≥ 6, derinlik ≤ 40 km ve yerel katalog bulunan olaylarda hesaplanır. Bunların dışındaki olaylarda (ör. Mindanao) durum “uygulanamaz” gösterilir. Her çıktıda şu ifade yer alır: “deneysel araştırma göstergesi; deprem tahmini veya resmî uyarı değildir”. |

## 5. Açık kalanlar

- δMc değeri ve 2019 MATLAB kodundaki b-positive ayrıntıları (2024'te kod DOI'si 10.3929/ethz-b-000357449 olarak veriliyor).
- Wells & Coppersmith (1994) katsayıları.
- Türkiye için yerel katalogun (AFAD) T0 ve genel Mc değeri. “Kaynağı araştırılmadan yeni sayı yazılmasın” ilkesi gereği bu değerler araştırılmadan seçilmeyecek.
