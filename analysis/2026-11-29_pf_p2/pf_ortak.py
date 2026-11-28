"""pf_ortak.py — P2 PARİTE REFERANSI: Model 1 parçacık süzgeci, JS ile AYNI rastgele sayı akışı.

P1'in pf_ref.py'si (numpy üreteci) DEĞİŞMEDİ. Bu dosya yalnızca rastgele sayı kaynağı ve tüketim sırası bakımından
lab/pf-b/pf_core.mjs ile birebir aynı tanımlanmıştır; böylece Python ↔ JS olay sırasına göre karşılaştırılabilir.

Ortak sözleşme (pf_core.mjs ile aynı):
  U(k)  : mulberry32 sayaç biçimi — s_k = (seed + (k+1)·0x6D2B79F5) mod 2³², çıkış yalnız s_k'nın fonksiyonu; [0,1)
  Z(c)  : Box–Muller, u1 = U(c), u2 = U(c+1):  z = sqrt(−2 ln(1 − u1)) · cos(2π u2)
  Tüketim sırası: önsel N normal → sayaç 0 … 2N−1;  olay k (0'dan): taban B_k = 2N + k(2N+1);
                   parçacık i'nin gürültüsü Z(B_k + 2i); yeniden örnekleme U(B_k + 2N)
  Ağırlık   : beta = exp(lb·ln10)·ln10;  w = beta·exp(−beta·(M − (Mc − ΔM/2)))
  Toplam    : SIRALI birikimli toplam c; sw = c[N−1] (numpy'nin ikili toplamı KULLANILMAZ)
  Örnekleme : konumlar (U + i)·sw/N; indeks = c[j] ≥ konum olan ilk j (en çok N−1)
  Çeyrekler : sıralanmış lb üzerinde doğrusal ara değer, h = (N−1)q; b = exp(·ln10)
"""
import numpy as np

M32 = np.uint64(0xFFFFFFFF)
INC = 0x6D2B79F5
LN10 = float(np.log(10.0))


def U(seed, k):
    """Sayaç dizisi k (np.uint64 dizisi ya da tamsayı) için mulberry32 [0,1)."""
    k = np.asarray(k, dtype=np.uint64)
    s = (np.uint64(seed & 0xFFFFFFFF) + (k + np.uint64(1)) * np.uint64(INC)) & M32
    t = s
    t = ((t ^ (t >> np.uint64(15))) * (t | np.uint64(1))) & M32
    t = t ^ ((t + (((t ^ (t >> np.uint64(7))) * (t | np.uint64(61))) & M32)) & M32)
    return ((t ^ (t >> np.uint64(14))) & M32).astype(np.float64) / 4294967296.0


def Z(seed, c):
    c = np.asarray(c, dtype=np.uint64)
    u1, u2 = U(seed, c), U(seed, c + np.uint64(1))
    return np.sqrt(-2.0 * np.log(1.0 - u1)) * np.cos(2.0 * np.pi * u2)


def quant_sorted(a, q):
    h = (len(a) - 1) * q
    lo = int(np.floor(h)); hi = min(lo + 1, len(a) - 1)
    return a[lo] + (h - lo) * (a[hi] - a[lo])


def pf_b(mags, Mc=2.0, dM=0.1, sigma=0.005, n_part=2000, b0=1.0, prior_sd=0.1, seed=1):
    N = n_part
    m0 = Mc - dM / 2
    lb = np.log10(b0) + prior_sd * Z(seed, np.arange(0, 2 * N, 2, dtype=np.uint64))
    n = len(mags)
    out = {k: np.empty(n) for k in ('med', 'q25', 'q75', 'q025', 'q975')}
    loglik = 0.0
    two_i = np.arange(0, 2 * N, 2, dtype=np.uint64)
    pos_i = np.arange(N, dtype=np.float64)
    for k in range(n):
        B = np.uint64(2 * N + k * (2 * N + 1))
        lb = lb + sigma * Z(seed, B + two_i)
        beta = np.exp(lb * LN10) * LN10
        w = beta * np.exp(-beta * (mags[k] - m0))
        c = np.cumsum(w)          # numpy cumsum: sıralı birikim
        sw = c[-1]
        loglik += np.log(sw / N)
        u = U(seed, B + np.uint64(2 * N))
        idx = np.minimum(np.searchsorted(c, (u + pos_i) * (sw / N), side='left'), N - 1)
        lb = lb[idx]
        sa = np.sort(lb)
        for key, q in (('q025', 0.025), ('q25', 0.25), ('med', 0.5), ('q75', 0.75), ('q975', 0.975)):
            out[key][k] = np.exp(quant_sorted(sa, q) * LN10)
    out['loglik'] = float(loglik)
    return out
