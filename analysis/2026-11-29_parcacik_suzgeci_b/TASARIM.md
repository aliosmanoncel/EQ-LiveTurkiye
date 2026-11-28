# Parçacık süzgeciyle uyarlamalı b(t) — karşılaştırmalı kestirici: tasarım belgesi

Tarih: 2026-11-29 · Durum: **PLAN onaylandı (§10); P1 (Python referansı + sentetik duyarlılık) `analysis/` altında. Siteye ürün kodu yok.** Bu klasördeki `olcum_pf.mjs` yalnızca plan için yapılmış bir maliyet ve doğruluk ölçümüdür.
Kaynak: Iwata, D. & Nanjo, K. Z. (2024). Adaptive estimation of the Gutenberg–Richter b value using a state space model and particle filtering. *Sci. Rep.* 14, 4630. doi:10.1038/s41598-024-54576-x.
İlgili: #33 (Aşama 5, dönemsel Mc §2 C2), #35 (b(t) aktivite paneli).

## 0. İlke

- Parçacık süzgeci (PF) mevcut yöntemin **yerine geçmez**. **Karşılaştırmalı, bağımsız bir kestirici** olarak eklenir.
- Mevcut sabit olay sayılı kayan pencere (Öncel & Wilson 2007; varsayılan N = 100) **referans** olarak kalır. Ekranın varsayılan görünümü değişmez; PF açıkça seçilince hesaplanır.
- Üç yöntemin belirsizlik tanımları farklıdır ve ekranda **açıkça ayrı gösterilir** (§3).
- PF, seçili analiz kataloğu (Ham / Bağımsız / Bağımlı; #31) üzerinde çalışır. Katalog etiketi bütün çıktılarda korunur.

## 1. Makaledeki yöntem (Iwata & Nanjo 2024)

| Öğe | Makale |
|---|---|
| Durum denklemi | log₁₀ b(t) = log₁₀ b(t−1) + ε, ε ~ N(0, σ) — rastgele yürüyüş. Model 1–2'de σ sabit (en çok olabilirlikle seçilir). Model 3–4'te log σ(t) ikinci bir rastgele yürüyüş durumu |
| Gözlem denklemi | p(M) = β exp(−β(M − M0)), β = b ln 10. Model 2'de üstten kesik (M_L: Tohoku 9,0, Kumamoto 8,0) |
| Güncelleme | Her olayda ilerlet → olabilirlikle ağırlıklandır → normalize et → yeniden örnekle. **Nedensel**: yalnızca geçmiş ve o anki olay kullanılır |
| Parçacık sayısı | N = 10⁵ |
| Belirsizlik | Sonsalın orta **%50**'si (çeyrekler arası) |
| Karşılaştırma | SMA-200: son 200 büyüklükle Aki–Utsu, belirsizlik bootstrap ile. WAC-opt: 21 klasik kestiricinin (SMA/EMA/WMA, pencere 50–200) olabilirlik ağırlıklı ortalaması |
| Değerlendirme | Kolmogorov–Smirnov türü tahmin kaybı: öngörülen büyüklük dağılımının çeyreklerini aşan olay sayısının beklenenden en büyük sapması. Gerekçe: b doğrudan gözlenemez |
| Mc | EMR yöntemiyle dönemlere göre parçalı Mc (ayrıntı #33 §2 C2); duyarlılık için tek sabit Mc ile tekrar |
| Yazarların belirttiği sınırlar | Değerlendirme dolaylı; bazı hiperparametreler elle ayarlanmış; G–R yerel ve kısa dönemde geçerli varsayılıyor; sonuçlar Mc seçimine bağlı olabilir |

## 2. Üç kestirici ve EQ-Live karşılıkları

| Yöntem | Yaklaşım | EQ-Live'daki karşılığı | Zaman damgası |
|---|---|---|---|
| Sabit olay sayılı kayan pencere | N olayda Aki–Utsu; adım 10 (ince kipte 1) | **Mevcut, referans** (N = 100) | Varsayılan: pencere ortalama zamanı (nedensel değil); "Son" seçeneği nedensel |
| SMA-200 | Son 200 olayda Aki–Utsu, her olayda | **Bugün de üretilebilir:** pencere 200 + ince kip (adım 1) + zaman damgası "Son". Tek fark belirsizlik tanımı (makale: bootstrap; EQ-Live: χ², Tinti & Mulargia 1987) | Nedensel |
| Parçacık süzgeci | Olay başına Bayesçi güncelleme, rastgele yürüyüş önsel | **Yeni, deneysel seçenek** | Nedensel |

## 3. Belirsizlik tanımları — aynı görsel ölçekte sunulmamalı

| Kestirici | Aralık | Anlamı |
|---|---|---|
| Kayan pencere (EQ-Live) | %95 güven aralığı (varsayılan χ², Tinti & Mulargia; `?bci=normal` ile ±1,96·b/√N) | Örnekleme belirsizliği; frekansçı |
| SMA-200 (makale) | Bootstrap | Örnekleme belirsizliği |
| PF (makale) | Sonsalın orta %50'si | Bayesçi; önsel (σ) ve model varsayımına bağlı |

**Tasarım kararları:**
- PF bandı varsayılan olarak **%50** gösterilir; isteğe bağlı olarak **%95 sonsal** aralık da çizilir. Bant türü legende ve şekil altyazısına yazılır: "%50 sonsal (PF)" ile "%95 güven (kayan pencere)".
- Bantlar farklı biçimde çizilir: PF için kesikli kenarlı, saydam dolgu; mevcut bant olduğu gibi kalır. Aynı renk ve dolgu kullanılmaz.
- Karşılaştırma tablosunda her kestiricinin aralık tanımı ayrı bir sütunda yazılır. Bant genişlikleri doğrudan karşılaştırılmaz: %50'lik dar bir bant, %95'lik geniş bir banttan "daha kesin" anlamına gelmez.

## 4. Hesap yükü — ölçüm (`olcum_pf.mjs`, Node 22 / V8, tek iş parçacığı)

Model 1, olay başına ilerletme + ağırlık + sistematik yeniden örnekleme.

| Parçacık N | ms / olay | 5.000 olay | 41.000 olay¹ | 94.645 olay² |
|---|---:|---:|---:|---:|
| 10³ | 0,14 | 0,7 s | 6 s | 13 s |
| 10⁴ | 1,5 | 7 s | 61 s | 140 s |
| 10⁵ (makale) | 15,6 | 78 s | 641 s | 1.479 s |

¹ Ege–Marmara canlı EMSC kataloğunda M ≥ Mc olay sayısı (2026-11-28). ² Aynı kataloğun tamamı.

**Sonuçlar:**
- Makaledeki N = 10⁵ tarayıcıda büyük kataloglar için **pratik değil** (41.000 olayda yaklaşık 11 dakika).
- Durum tek boyutlu olduğu için (Model 1) N = 10³–10⁴'ün yeterli olup olmadığı **ölçülecek** (§7, P1). Ölçüt: N'ye göre b(t) ve tahmin kaybındaki Monte Carlo dağılımı.
- **Çalışma ortamı önerisi: Web Worker içinde saf JavaScript.**
  - Pyodide ilk yüklemede yaklaşık 17 MB ve veri kopyalama maliyeti getiriyor. Bu sıralı döngü JS'te zaten hızlı; Pyodide yalnızca Python referansıyla eşleşme (parite) testi için kullanılır.
  - SharedArrayBuffer ile çok iş parçacıklı çalışma için COOP/COEP başlıkları gerekir; GitHub Pages bunları ayarlamaya izin vermiyor → tek worker.
  - Olası hızlanmalar: önceden üretilmiş normal sayı tablosu; `Math.pow(10, ·)` yerine doğrudan b üzerinde işlem; Float32. Tahmini 2–3 kat (ölçülecek).
- **Arayüz:** ilerleme çubuğu, iptal ve sonuç önbelleği (katalog özeti + parametreler).
  - Varsayılan N = 2.000.
  - M ≥ Mc olay sayısı 20.000'i aşarsa kullanıcıya süre tahmini gösterilir ve onayı alınır.

## 5. Doğruluk ölçümü ve σ seçimi

Sentetik katalog: b = 1,0'dan 0,7'ye basamak (3.000 + 3.000 olay), N = 10⁴. Denetim olarak sabit pencerede Aki–Utsu: 1,011 / 0,699.

| σ | b (olay 2900) | b (3100) | b (3500) | b (5900) | Basamaktan sonra b < 0,85'e gecikme |
|---|---:|---:|---:|---:|---:|
| 0,01 | 0,989 | 0,925 | 0,692 | 0,805 | 35 olay |
| 0,005 | 1,006 | 0,913 | 0,708 | 0,747 | 54 olay |

- **σ, tepki hızı ile gürültü arasında bir ödünleşim kurar.** Bu yüzden σ'nın kullanıcıya bırakılmaması, verinin kendisinden seçilmesi gerekir. Öneri: Model 1 ve σ ızgarası {0,002; 0,005; 0,01; 0,02}. Seçim, PF'nin marjinal olabilirliğiyle yapılır: Σ log(Σ ağırlık / N). Maliyet = ızgara boyu × tek çalıştırma. Seçilen σ ve ızgara olabilirlikleri raporlanır.
- **Ölçümde yakalanan bir hata:** sentetik büyüklükler, en alt sınıf yarım genişlikte kalacak biçimde üretildiğinde PF b'yi yaklaşık %9 düşük kestirdi. Doğru üretimde (sürekli büyüklük M0 − ΔM/2'den başlıyor) sapma kayboldu. Gözlem modeli, EQ-Live'daki Aki–Utsu ile aynı ΔM/2 düzeltmesini kullanmalı.
- Model 3 (σ'nın da durum olduğu iki boyutlu süzgeç) daha fazla parçacık gerektirir → ancak P1 sonuçları gerekçe gösterirse eklenir.
- Model 2 (üstten kesik G–R) bölgesel bir M_L seçimi ister → kapsam dışı; gerekirse sonra eklenir.

## 6. Mc ve katalog

- PF olay başına güncellendiğinden, eşik **o anki Mc**'dir: M0(t).
  - Tek Mc kullanılıyorsa: M0 = Mc.
  - Tamlık basamakları ya da #33 C2'deki kullanıcı tanımlı dönemsel Mc kullanılıyorsa: M0(t) = o dönemin Mc'si.
  - Eşiğin altındaki olaylar güncellemeye girmez. Dışlama aralıklarındaki olaylar atlanır; durum yalnızca rastgele yürüyüşle ilerler.
- Kısa süreli eksiklik (STAI) PF'yi de etkiler: ana şok sonrasında eksik küçük olaylar b'yi düşürür. PF bunu kendi başına düzeltmez; #33'teki dönemsel Mc ya da dışlama aralıklarıyla birlikte kullanılmalıdır.

## 7. Tahmin tabanlı karşılaştırma (makalenin ölçütü)

- Her kestiricinin **bir adım önceki** b'siyle, bir sonraki olayın büyüklük dağılımı öngörülür. q çeyrekleri için aşım sayısının beklenenden en büyük sapması (KS türü kayıp) raporlanır.
- **Adillik için:** kayan pencere bu karşılaştırmada **nedensel** biçimde kullanılır: zaman damgası "Son", her olaydan önceki N olay. Varsayılan "ortalama zaman" damgası nedensel değildir; karşılaştırma tablosunda bu açıkça belirtilir.
- Kayıp, katalog ve Mc'ye koşulludur. Kestiriciler arasında farkın anlamlılığı için blok bootstrap ile aralık verilir; tek bir sayıyla "daha iyi" denmez.

## 8. Arayüz (önerilen)

- b(t) panelinde "**Kestiriciler**" satırı:
  - [x] Kayan pencere (referans)
  - [ ] SMA-N (nedensel; N = pencere boyutu)
  - [ ] Parçacık süzgeci (deneysel)
- Her biri kendi rengi ve legendiyle aynı eksende çizilir. #35'teki aktivite paneli ve pencere seçimi korunur.
- **Karşılaştırma tablosu:**
  - son b, aralık ve aralığın tanımı;
  - PF için σ (seçilen) ve parçacık sayısı;
  - çalışma süresi;
  - KS kaybı (§7);
  - kestiricilerin aynı zamanlardaki b farkının özeti.
- **Dışa aktarım:** poster/PNG'de PF yalnızca seçiliyse çizilir. Altyazı "Parçacık süzgeci (Iwata & Nanjo 2024), %50 sonsal, σ = …, N = …" biçiminde. CSV'ye olay başına PF ortancası ve %25/%75 (ve isteğe bağlı %2,5/%97,5) eklenir.

## 9. Doğrulama planı (kod aşamasında)

| Aşama | İçerik |
|---|---|
| P1 — Python referansı (`analysis/`) | Model 1, σ ML seçimi. Sentetik basamak / rampa / sabit b senaryoları; N ∈ {10³, 2·10³, 10⁴, 10⁵} için doğruluk ve Monte Carlo dağılımı; KS kaybı. Gerekirse WAC-opt yeniden üretimi |
| P2 — JS Worker | Aynı PRNG (mulberry32 + Box–Muller) ve aynı tohumla Python ↔ JS sayısal eşleşme (Reasenberg'deki gibi, CI'da) |
| P3 — Arayüz | Kestirici seçimi, bantlar, karşılaştırma tablosu, ilerleme ve iptal. **Eşdeğerlik:** PF kapalıyken bütün çıktılar `main` ile birebir aynı |
| P4 — Dışa aktarım | Poster/CSV/PNG etiketleri; İngilizce çeviri |

## 10. Kararlar (2026-11-29, kullanıcı onayı)

| Konu | Karar | Gerekçe |
|---|---|---|
| Model | İlk aşamada yalnızca **Model 1 (sabit σ)** | Daha az parametre, daha kolay doğrulama |
| σ | Önce **sabit σ ile sentetik duyarlılık** (P1). Veriden σ kestirimi (ML) ayrı bir doğrulama aşaması; ilk uygulamada otomatik ve kesin parametre olarak **kullanılmaz** | Küçük σ değişimi geç yakalar, büyük σ yapay dalgalanma üretir |
| Parçacık sayısı | Varsayılan **2.000** | Performans ile kestirim kalitesi arasında başlangıç dengesi |
| Büyük katalog | **20.000** olay üstünde süre tahmini, uyarı ve kullanıcı onayı | Maliyet olay sayısıyla doğrusal artar |
| Çalışma ortamı | **Web Worker + JavaScript**; ilerleme göstergesi ve iptal zorunlu | Worker hesabı hızlandırmaz; uzun hesap sırasında arayüzün yanıt vermeye devam etmesini sağlar |
| SMA-N | Ayrı kestirici olarak **eklenmez**; mevcut ayarlarla (pencere 200 + ince + "Son") nasıl üretileceği belgelenir | Zaten üretilebiliyor |
| Tahmin tabanlı ölçüt (KS) | İlk uygulamadan **sonraki aşamaya** bırakılır | Önce kestiricinin doğruluğu ve kararlılığı gösterilmeli |
| Model 3 | İlk sonuçlardan sonra ayrı bir aşamada değerlendirilir | İlk uygulamaya ek karmaşıklık getirmemeli |

**Kestirim farklarının yorumu:** Kayan pencere, belirli sayıda olaydan **yerel** bir b tahmini verir; varsayılan zaman damgasıyla geçmiş ve geleceği birlikte kullanır. Parçacık süzgeci ise geçmiş gözlemlerle güncellenen **nedensel** bir durum kestirimidir ve zaman ölçeği σ ile belirlenir. Bu yüzden iki yöntem arasındaki farklar yalnızca algoritmik hatadan değil, **farklı zaman ölçeklerinden ve farklı istatistiksel anlamlardan** da kaynaklanabilir. Karşılaştırma ekranı ve raporlar bunu açıkça belirtmelidir.

**Performans notu:** 2.000 parçacık için ölçülen maliyetten doğrusal tahmin yaklaşık 0,3 ms/olay, yani 41.000 olayda ~12–13 s. Bu yalnızca bir tahmindir; gerçek tarayıcı, katalog ve bellek koşullarında P3'te ayrıca ölçülecek.

## Kaynaklar

- Iwata, D. & Nanjo, K. Z. (2024). *Sci. Rep.* 14, 4630. doi:10.1038/s41598-024-54576-x.
- Öncel, A. O. & Wilson, T. H. (2007). *Geophys. J. Int.* 169(1), 259–270.
- Tinti, S. & Mulargia, F. (1987). Confidence intervals of b values for grouped magnitudes. *Bull. Seismol. Soc. Am.* 77(6), 2125–2134.
- Aki, K. (1965). *Bull. Earthq. Res. Inst.* 43, 237–239.
