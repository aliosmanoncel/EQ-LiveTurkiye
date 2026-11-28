# P2 — Parçacık süzgeci JS (Web Worker) ↔ Python referansı: doğrulama raporu

Tarih: 2026-11-29 · Dal: `pf-p2` (taban `pf-b-tasarim`, #36) · **Siteye bağlı değil; mevcut b(t) hesabı değişmedi.**
P1 dosyaları (`analysis/2026-11-29_parcacik_suzgeci_b/`) **değiştirilmedi.**

## Dosyalar

| Dosya | Rol |
|---|---|
| `lab/pf-b/pf_core.mjs` | JS çekirdeği: Model 1, ortak üreteç, parti üreteci (`pfSteps`) |
| `lab/pf-b/pf_worker.mjs` | Web Worker sarmalayıcısı: ilerleme, iptal, aktarılabilir tamponlar |
| `analysis/2026-11-29_pf_p2/pf_ortak.py` | **Parite referansı:** JS ile aynı rastgele sayı akışını kullanan Python süzgeci |
| `fikstur_uret.py`, `fixtures/*.json` | Sentetik kataloglar + Python çıktıları (senaryo başına ayrı) |
| `scripts/pf_tests/pf_parity.test.mjs`, `.github/workflows/pf-b.yml` | CI: fikstür yeniden üretilebilirliği + olay sırasına göre parite |
| `p1_katalog_dok.py` + `istatistik_esdeger.mjs` → `istatistik_esdeger.json` | P1 (numpy üreteci) ile istatistiksel eşdeğerlik (`python3 p1_katalog_dok.py /tmp/k.json && node istatistik_esdeger.mjs /tmp/k.json`) |
| `worker_test.html` → `tarayici_sonuc.json` | Tarayıcıda Worker testi |

## Ortak sözleşme (olay sırasına göre eşleştirmenin dayanağı)

- **Üreteç:** mulberry32, sayaç biçiminde: U(k), s_k = (tohum + (k+1)·0x6D2B79F5) mod 2³². Çıkış yalnızca k'nın fonksiyonu olduğundan Python tarafı vektörel hesaplanabiliyor.
- **Normal sayılar:** Box–Muller, z = √(−2 ln(1−u₁)) · cos(2πu₂).
- **Tüketim sırası:** önsel için Z(2i). Olay k için taban B_k = 2N + k(2N+1); parçacık gürültüsü Z(B_k + 2i); yeniden örnekleme U(B_k + 2N).
- **Ağırlık:** w = β exp(−β(M − (Mc − ΔM/2))). Toplam **sıralı** birikimli toplamla alınıyor; numpy'nin ikili toplamı kullanılmıyor, çünkü toplama sırası değişince son basamaklar değişir.
- **Örnekleme ve çeyrekler:** sistematik yeniden örnekleme (ilk c[j] ≥ konum); çeyrekler sıralanmış dizide doğrusal ara değerle (h = (N−1)q).

## Sonuçlar

### 1. Olay sırasına göre parite — aynı katalog, aynı σ, N ve tohum

Her olayda ortanca, %25/%75 ve %2,5/%97,5 karşılaştırıldı.

| Senaryo / yapılandırma | Olay | En büyük fark | Fark ≤ 10⁻¹² olan olay | Δ log-olabilirlik |
|---|---:|---:|---:|---:|
| sabit · σ = 0,005, N = 2.000 | 5.000 | 6,7·10⁻¹⁶ | 5.000 / 5.000 | 1,1·10⁻¹² |
| basamak · σ = 0,005, N = 2.000 | 5.000 | 7,8·10⁻¹⁶ | 5.000 / 5.000 | 1,4·10⁻¹² |
| basamak · σ = 0,02, N = 500 | 5.000 | 1,8·10⁻¹⁵ | 5.000 / 5.000 | 1,1·10⁻¹² |
| rampa · σ = 0,005, N = 2.000 | 5.000 | 6,7·10⁻¹⁶ | 5.000 / 5.000 | 1,4·10⁻¹² |
| geçici · σ = 0,005, N = 2.000 | 5.000 | 6,7·10⁻¹⁶ | 5.000 / 5.000 | 1,5·10⁻¹² |

Farklar makine hassasiyeti düzeyinde. Hiçbir olayda yeniden örnekleme indeksi ayrışmadı. Tarayıcıda Worker üzerinden (basamak) en büyük fark 2,2·10⁻¹⁶. CI eşiği 10⁻⁹.

### 2. Rastgelelikten kaynaklanan farklar

- **Üreteç değişimi sonucu değiştirmiyor mu?** P1'in 10 sentetik kataloğunda (aynı tohumlar 1000…1009) JS süzgeci (ortak üreteç, tohum 100…109), P1'in Python süzgeciyle (numpy üreteci) karşılaştırıldı. σ = 0,005, N = 2.000:

| Senaryo | Yanlılık JS / P1 | RMSE JS / P1 | Kataloglar arası RMSE sd | %50 kapsama JS / P1 | %95 kapsama JS / P1 |
|---|---|---|---:|---|---|
| sabit | −0,0042 / −0,0043 | 0,0747 / 0,0748 | 0,0051 | 0,660 / 0,660 | 0,995 / 0,996 |
| basamak | +0,0024 / +0,0025 | 0,0658 / 0,0657 | 0,0040 | 0,649 / 0,656 | 0,989 / 0,989 |
| rampa | +0,0031 / +0,0030 | 0,0746 / 0,0748 | 0,0052 | 0,663 / 0,660 | 0,996 / 0,995 |
| geçici | −0,0070 / −0,0066 | 0,0865 / 0,0864 | 0,0056 | 0,624 / 0,626 | 0,966 / 0,965 |

  RMSE farkları (≤ 0,0003) kataloglar arası yayılımın çok altında; iki uygulama **istatistiksel olarak eşdeğer**.

  Basamak gecikmesi (tahminin 0,85'i ilk kez geçtiği olay) JS'te 31,6, P1'de 21,9 olay. Bu ölçüt gürültülü ortancanın tek bir eşik geçişine dayandığı için çok oynak; P1'in kendi içinde de parçacık sayısına göre 22 ile 34 arasında değişmişti. Gecikme için tek sayı yerine dağılım raporlanmalı (P3).
- **Monte Carlo yayılımı:** aynı katalog, 20 farklı süzgeç tohumu, olay başına std'nin ortalaması: 0,0052–0,0064. Bu, istatistiksel hatanın (RMSE 0,066–0,087) yaklaşık %7–8'i (P1 ile uyumlu).

### 3. Süre ve bellek

| Ortam | N | ms / olay | Not |
|---|---:|---:|---|
| Node 22 (tek iş parçacığı) | 2.000 | 0,26–0,31 | 5.000 olaylık fikstürler |
| Node 22 | 500 | 0,07 | |
| Python referansı (numpy) | 2.000 | 0,24–0,26 | |
| **Headless Chrome, Web Worker** | **2.000** | **0,375** | **41.000 olay: 15,4 s**; 163 ilerleme iletisi |

- **Arayüz yanıtı:** hesap sürerken ana iş parçacığında 50 ms'lik sayacın en uzun aralığı 51 ms oldu. Worker çalışırken arayüz donmuyor.
- **Bellek:** Worker'da 2.000 parçacık ve 41.000 olay için yaklaşık 2 MB (5 parçacık dizisi + 5 çıktı dizisi + girdi). Ana iş parçacığında yığın artışı 1,6 MB; çıktılar aktarılabilir tamponlarla kopyalanmadan geliyor.
- **İptal:** olay 5.000 civarında istendi ve tam 5.000'de "cancelled" iletisiyle durdu. İptal, 250 olaylık partiler arasında işleniyor.
- **Not:** Bu süreler geliştirme ortamındaki headless Chrome'a ait. Kullanıcı cihazında farklı olabilir; P4'te arayüzde gerçek süre gösterilecek.

## Değerlendirme

- **P2 hedefleri karşılandı:**
  - JS uygulaması Python referansıyla olay sırasına göre makine hassasiyetinde aynı;
  - dört senaryo ayrı ayrı doğrulandı;
  - rastgelelik kaynaklı farklar istatistiksel olarak eşdeğer;
  - Worker'da süre, bellek, ilerleme ve iptal ölçüldü.
- **Karar sınırı korunuyor:** süzgeç siteye bağlı değil ve mevcut b(t) hesabının yerine geçmiyor. Sıradaki aşama **P3**: gerçek kataloglarda kayan pencere ile karşılaştırmalı izleme. Önerilen kataloglar: İzmit-doğu ve Adıyaman fikstürleri, canlı EMSC Marmara. Gecikme ve öncül ölçütleri dağılım olarak raporlanacak.
