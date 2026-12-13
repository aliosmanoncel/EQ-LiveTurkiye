# Omori–Utsu artçı sönüm uyumu
**Durum:** doğrulanmış analiz. **Kod:** `index.html`: `omoriFit`, `omoriNll`, `omoriKS`, `omoriHessian`, `omoriIntegral`.

## Yöntem
- **Model:** n(t) = K / (t + c)^p (Utsu 1961).
- **Kestirim:** en büyük olabilirlik (Ogata 1983). Optimizasyon (ln c, p) üzerinde çok başlangıçlı Nelder–Mead, kutu sınırlarıyla.
- **Aralıklar:** %95 profil olabilirlik (Δln L = 1,92).
- **Arama sınırları:** c ∈ [1e-5, 2] gün, p ∈ [0,2; 3].
- **Uyum testi:** KS.

## Sınırlar
Arka plan hızı modele dahil değil; önceki dizilerin artçıları sonucu etkileyebilir. Erken artçı eksikliği c'yi büyütür.

## Kaynaklar
Utsu (1961); Ogata (1983).
