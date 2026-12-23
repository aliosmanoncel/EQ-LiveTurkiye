# Gutenberg–Richter, Mc, b ve Poisson olasılık paneli
**Durum:** doğrulanmış analiz. **Kod:** `index.html`: `grLambdaSimple`, `grLambdaWeichert`, `grPoissonP`, `grBootDraws`, `grGofPoisson`, `grStabilityScan`, `grSuggestMmin`, `mcMaxc`. **Test:** tarayıcı regresyonları (`scripts/tarayici/`), `docs/arastirma/tamlik_mc_kontrol.py`.

## Amaç
Seçilen bölgenin büyüklük–sıklık dağılımını uydurmak; Mc ve b'yi belirsizlikleriyle kestirmek; seçilen M ve T için Poisson olasılığını vermek.

## Yöntem
- **Mc:** MAXC (en kalabalık sınıf) ve uyum iyiliği yaklaşımı (Wiemer & Wyss 2000). Tamlık dönemleri basamaklıdır.
- **b:** Aki (1965) en büyük olabilirlik kestirimi, Utsu ΔM/2 düzeltmesiyle. Çok dönemli tamlıkta Weichert (1980); Mx ve M_max boşsa gözlenen en büyük sınıfın üstü boş ve açık bir sınıf olarak olabilirliğe girer. N = 50'de b yaklaşık %2 yüksektir (kestiricinin küçük örneklem özelliği; düzeltilmez).
- **Oran:** λ(M) basit yolla (n/T)·10^(−b(M − Mc)) ya da Weichert.
- **Olasılık:** P = 1 − e^(−λT).
- **Belirsizlik:** `grBootDraws` önyüklemesi. n* ~ Poisson(n); S | n* ~ NegBin, ki bu Poisson–Gamma karışımına denktir; b* buradan türetilir. %95 aralık.
- **Fit aralığı:** [M_min, M_max); kararlılık taraması M_min önerir.

## Sınırlar
Ham büyüklük türleri karışık olabilir (Md/ML/mb). FTLS Türkiye testinde (2026-12-13) bu heterojenliğin b'yi sistematik olarak etkilediği görüldü.

## Doğrulama
Analitik vakalar Faz 1 doğrulama setine aday: Aki–Utsu b ve Poisson P.

## Kaynaklar
Gutenberg & Richter (1944); Aki (1965); Utsu (1965); Weichert (1980); Wiemer & Wyss (2000).
