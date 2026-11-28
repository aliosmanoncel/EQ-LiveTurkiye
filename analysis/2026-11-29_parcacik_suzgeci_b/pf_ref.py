"""pf_ref.py — Parçacık süzgeciyle b(t): Python REFERANS uygulaması (P1). Ürün kodu değildir.

Iwata & Nanjo (2024, Sci. Rep. 14, 4630) Model 1:
    durum     : log10 b_t = log10 b_{t-1} + eps,  eps ~ N(0, sigma)      (sigma SABİT; bu aşamada veriden seçilmez)
    gözlem    : p(M) = beta * exp(-beta * (M - (Mc - dM/2))),  beta = b ln10
                (EQ-Live Aki–Utsu ile aynı ΔM/2 düzeltmesi; büyüklükler 0,1 sınıf merkezlerinde)
    güncelleme: her olayda ilerlet -> olabilirlikle ağırlıklandır -> normalize -> sistematik yeniden örnekle (nedensel)
Çıktı: olay başına sonsal ortanca, %25/%75 (orta %50) ve %2,5/%97,5 (orta %95) — yeniden örneklenmiş parçacıklardan.

Karşılaştırma için EQ-Live'ın sabit olay sayılı kayan pencere kestiricisi de burada:
    aki_utsu(m, Mc, dM) = log10(e) / (mean(m) - (Mc - dM/2))
    window_b(..., anchor='end')  : nedensel — her olayda önceki N olay (o olay dahil)
    window_b(..., anchor='mean') : pencere, olayların ortalama zamanına atanır (EQ-Live varsayılanı; nedensel DEĞİL)
"""
import numpy as np

LOG10E = np.log10(np.e)
LN10 = np.log(10.0)


def synth_mags(b_true, Mc=2.0, dM=0.1, rng=None):
    """b_true: olay başına gerçek b dizisi. Sürekli büyüklük Mc - dM/2'den başlar, dM sınıf merkezlerine yuvarlanır."""
    rng = rng or np.random.default_rng()
    u = rng.random(len(b_true))
    cont = (Mc - dM / 2) - np.log1p(-u) / (np.asarray(b_true) * LN10)
    return np.round(cont / dM) * dM


def pf_b(mags, Mc=2.0, dM=0.1, sigma=0.005, n_part=2000, b0=1.0, prior_sd=0.1, seed=0):
    """Model 1 parçacık süzgeci. Dönüş: dict(med, q25, q75, q025, q975, loglik) — olay başına."""
    rng = np.random.default_rng(seed)
    n = len(mags)
    lb = np.log10(b0) + prior_sd * rng.standard_normal(n_part)
    out = {k: np.empty(n) for k in ('med', 'q25', 'q75', 'q025', 'q975')}
    m0 = Mc - dM / 2
    loglik = 0.0
    qs = np.array([0.025, 0.25, 0.5, 0.75, 0.975])
    for k in range(n):
        lb += sigma * rng.standard_normal(n_part)
        beta = (10.0 ** lb) * LN10
        w = beta * np.exp(-beta * (mags[k] - m0))
        sw = w.sum()
        loglik += np.log(sw / n_part)
        # sistematik yeniden örnekleme
        c = np.cumsum(w)
        u = (rng.random() + np.arange(n_part)) * (sw / n_part)
        idx = np.minimum(np.searchsorted(c, u, side='left'), n_part - 1)
        lb = lb[idx]
        q = 10.0 ** np.quantile(lb, qs)
        out['q025'][k], out['q25'][k], out['med'][k], out['q75'][k], out['q975'][k] = q
    out['loglik'] = loglik
    return out


def aki_utsu(m, Mc, dM=0.1):
    return LOG10E / (np.mean(m) - (Mc - dM / 2))


def window_b(mags, Mc=2.0, dM=0.1, N=100, anchor='end'):
    """Sabit olay sayılı pencere, adım 1. Dönüş: (olay indisi, b, %95 normal yaklaşım yarı genişliği).
    anchor='end': pencere son olayına atanır (nedensel). anchor='mean': pencere ortadaki olaya atanır
    (eşit aralıklı sentetik zamanda ortalama zaman ≈ orta olay; EQ-Live varsayılanının karşılığı)."""
    n = len(mags)
    cs = np.concatenate([[0.0], np.cumsum(mags)])
    i_end = np.arange(N - 1, n)
    mean = (cs[i_end + 1] - cs[i_end + 1 - N]) / N
    b = LOG10E / (mean - (Mc - dM / 2))
    idx = i_end if anchor == 'end' else i_end - (N - 1) / 2.0
    return idx, b, 1.96 * b / np.sqrt(N)
