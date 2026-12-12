# -*- coding: utf-8 -*-
"""
ftls_ref.py — FTLS Aşama 0 bilimsel referans uygulaması (araştırma kodu, EQ-Live kodu DEĞİLDİR).

İki bölüm:
  ESKI_*  : seismo-report/scripts/ftls_background.py içindeki fonksiyonların birebir kopyası
            (karşılaştırma için; davranış değiştirilmedi).
  YENI_*  : makalelere uygun düzeltilmiş b-positive (van der Elst 2021) ve yardımcılar.

Yalnızca standart kütüphane + numpy. Tarayıcıda (Pyodide) ve sunucuda aynı kod çalışır.
"""
import math
import numpy as np

LOG10E = math.log10(math.e)

# ───────────────────────── ESKİ UYGULAMA (birebir) ─────────────────────────
def eski_to_mw(mag, mag_type):
    mt = (mag_type or '').lower().strip()
    if mt in ('mw', 'mww', 'mwb', 'mwc', 'mwr', 'mwp', ''):
        return mag
    if mt in ('mb',):
        if 3.5 <= mag <= 6.2:
            return 0.85 * mag + 1.03
        return mag
    if mt in ('ml', 'md', 'mc'):
        if 1.0 <= mag <= 6.5:
            return 0.0376 * mag**2 + 0.646 * mag - 0.269
        return mag
    if mt in ('ms', 'ms_20'):
        if 3.0 <= mag <= 6.1:
            return 0.646 * mag + 2.079
        elif mag > 6.1:
            return 0.994 * mag + 0.115
        return mag
    return mag


def eski_estimate_mc(mags, bin_size=0.1):
    if len(mags) < 10:
        return min(mags) if mags else 2.5
    bins = {}
    for m in mags:
        b = round(round(m / bin_size) * bin_size, 1)
        bins[b] = bins.get(b, 0) + 1
    return max(bins, key=bins.get)


def eski_b_mle(mags, mc, bin_size=0.1):
    complete = [m for m in mags if m >= mc]
    if len(complete) < 20:
        return None, 0
    mean_m = sum(complete) / len(complete)
    b = math.log10(math.e) / (mean_m - (mc - bin_size / 2))
    sigma_b = b / math.sqrt(len(complete))
    return round(b, 3), round(sigma_b, 3)


def eski_b_positive(mags_by_time):
    mags = list(mags_by_time)
    diffs = [mags[i+1] - mags[i] for i in range(len(mags)-1) if mags[i+1] > mags[i]]
    if len(diffs) < 10:
        return None
    mean_diff = sum(diffs) / len(diffs)
    if mean_diff <= 0:
        return None
    b = math.log10(math.e) / mean_diff
    if not (0.3 <= b <= 2.5):
        return None
    return round(b, 3)


def eski_ftls_alarm(b_after, b_ref):
    if b_ref is None or b_ref == 0:
        return 'HESAPLANAMADI', 0.0
    ratio = b_after / b_ref
    if ratio < 0.90:
        return 'KIRMIZI', round(ratio, 3)
    elif ratio >= 1.10:
        return 'YEŞİL', round(ratio, 3)
    return 'SARI', round(ratio, 3)


def eski_pipeline(pre_mw_by_time, post_mw_by_time):
    """ftls_background.run_analysis() içindeki b/alarm zinciri (satır 746–774)."""
    pre_s, post_s = sorted(pre_mw_by_time), sorted(post_mw_by_time)
    mc_pre, mc_post = eski_estimate_mc(pre_s), eski_estimate_mc(post_s)
    b_ref_mle, s_ref = eski_b_mle(pre_s, mc_pre)
    b_aft_mle, s_aft = eski_b_mle(post_s, mc_post)
    b_ref_pos = eski_b_positive(pre_mw_by_time)
    b_aft_pos = eski_b_positive(post_mw_by_time)
    b_ref = b_ref_pos or b_ref_mle
    b_aft = b_aft_pos or b_aft_mle
    alarm, ratio = eski_ftls_alarm(b_aft, b_ref)
    return dict(n_pre=len(pre_s), n_post=len(post_s), mc_pre=mc_pre, mc_post=mc_post,
                b_ref_mle=b_ref_mle, b_ref_pos=b_ref_pos, b_aft_mle=b_aft_mle,
                b_aft_pos=b_aft_pos, b_ref=b_ref, b_aft=b_aft, ratio=ratio, alarm=alarm,
                ref_kaynak='pos' if b_ref_pos else 'mle', aft_kaynak='pos' if b_aft_pos else 'mle')

# ───────────────────────── DÜZELTİLMİŞ UYGULAMA ─────────────────────────
def bin_to(m, dm=0.1):
    """Büyüklükleri dm ızgarasına yuvarla (Mw dönüşümü ızgara dışı değer üretir)."""
    return np.round(np.asarray(m, dtype=float) / dm) * dm


def beta_tinti_mulargia(x, xmin, dm):
    """Ayrık üstel dağılım için kesin ML (Tinti & Mulargia 1987).
    x: xmin, xmin+dm, ... değerleri; dm→0 limitinde Aki (1965) olur."""
    mean_ex = float(np.mean(x)) - xmin
    if mean_ex <= 0:
        return float('nan')
    if dm <= 0:
        return 1.0 / mean_ex
    return math.log(1.0 + dm / mean_ex) / dm


def pozitif_farklar(mags_by_time, dm=0.1, dmc=None):
    """van der Elst (2021): ardışık olaylar arası m_i − m_{i−1} ≥ δMc farkları."""
    dmc = dm if dmc is None else dmc
    m = bin_to(mags_by_time, dm)
    d = np.diff(m)
    d = np.round(d / dm) * dm               # kayan nokta artığını temizle
    return d[d >= dmc - dm / 2], dmc


def yeni_b_positive(mags_by_time, dm=0.1, dmc=None):
    """Düzeltilmiş b-positive: δMc eşiği + ayrıklaştırma düzeltmesi.
    Dönüş: (b, n_fark, sigma_ShiBolt-benzeri b/sqrt(n))."""
    d, dmc = pozitif_farklar(mags_by_time, dm, dmc)
    if len(d) < 2:
        return float('nan'), len(d), float('nan')
    b = beta_tinti_mulargia(d, dmc, dm) / math.log(10)
    return b, len(d), b / math.sqrt(len(d))


def yeni_b_more_positive(mags_by_time, dm=0.1, dmc=None):
    """Lippiello & Petrillo (2024) b-more-positive: her olay, kendisinden en az δMc büyük
    olan bir SONRAKİ olayla eşlenir. Karşılaştırma amaçlı, ana tahminci değil."""
    dmc = dm if dmc is None else dmc
    m = bin_to(mags_by_time, dm)
    out = []
    n = len(m)
    for i in range(n - 1):
        thr = m[i] + dmc - dm / 2
        j = np.argmax(m[i+1:] >= thr) if np.any(m[i+1:] >= thr) else -1
        if j >= 0:
            out.append(m[i+1+j] - m[i])
    d = np.round(np.asarray(out) / dm) * dm
    if len(d) < 2:
        return float('nan'), len(d)
    return beta_tinti_mulargia(d, dmc, dm) / math.log(10), len(d)


def aki_utsu(mags, mc, dm=0.1):
    """Klasik ML, Mc üzeri; Tinti–Mulargia ayrık düzeltmesiyle."""
    m = bin_to(mags, dm)
    x = m[m >= mc - dm / 2]
    if len(x) < 2:
        return float('nan'), len(x)
    return beta_tinti_mulargia(x, mc, dm) / math.log(10), len(x)


def mc_maxc(mags, dm=0.1, duzeltme=0.2):
    m = bin_to(mags, dm)
    v, c = np.unique(m, return_counts=True)
    return round(float(v[np.argmax(c)]) + duzeltme, 2)


def bootstrap_b(mags_by_time, nboot=2000, seed=0, dm=0.1, dmc=None):
    """Pozitif farkların yeniden örneklenmesiyle b-positive dağılımı (bağımsızlık varsayımı)."""
    d, dmc = pozitif_farklar(mags_by_time, dm, dmc)
    rng = np.random.default_rng(seed)
    if len(d) < 2:
        return np.full(nboot, np.nan)
    idx = rng.integers(0, len(d), size=(nboot, len(d)))
    mean_ex = d[idx].mean(axis=1) - dmc
    with np.errstate(divide='ignore', invalid='ignore'):
        return np.log1p(dm / mean_ex) / dm / math.log(10)


def yeni_ftls(pre_by_time, post_by_time, nboot=2000, seed=0, dm=0.1, dmc=None):
    """Aynı tahminci iki tarafta; oran için önyükleme dağılımı ve sınıf olasılıkları."""
    b_ref, n_ref, s_ref = yeni_b_positive(pre_by_time, dm, dmc)
    b_aft, n_aft, s_aft = yeni_b_positive(post_by_time, dm, dmc)
    br = bootstrap_b(pre_by_time, nboot, seed, dm, dmc)
    ba = bootstrap_b(post_by_time, nboot, seed + 1, dm, dmc)
    r = ba / br
    ratio = b_aft / b_ref
    sinif = 'KIRMIZI' if ratio < 0.90 else ('YEŞİL' if ratio >= 1.10 else 'SARI')
    q = lambda a, p: float(np.nanpercentile(a, p))
    return dict(b_ref=b_ref, n_ref=n_ref, b_ref_ci=(q(br, 2.5), q(br, 97.5)),
                b_aft=b_aft, n_aft=n_aft, b_aft_ci=(q(ba, 2.5), q(ba, 97.5)),
                ratio=ratio, ratio_ci=(q(r, 2.5), q(r, 97.5)),
                p_kirmizi=float(np.nanmean(r < 0.90)), p_sari=float(np.nanmean((r >= 0.90) & (r < 1.10))),
                p_yesil=float(np.nanmean(r >= 1.10)), sinif=sinif)

# ───────────────────────── YAPAY KATALOG ─────────────────────────
def gr_ornek(n, b, mmin=2.5, dm=0.1, rng=None):
    """Sürekli GR (alt sınır mmin−dm/2) → dm ızgarasına yuvarlanmış büyüklükler."""
    rng = rng or np.random.default_rng()
    beta = b * math.log(10)
    m = (mmin - dm / 2) + rng.exponential(1 / beta, n)
    return bin_to(m, dm)


def stai_uygula(mags, t_gun, m_ana, rng=None, g=4.5, h=0.75, mc0=2.5):
    """Kısa süreli eksiklik (Helmstetter vd. 2006 biçimi): Mc(t)=max(mc0, M−g−h·log10 t[gün])
    altındaki olayları sil. Sıra zamanla korunur."""
    mct = np.maximum(mc0, m_ana - g - h * np.log10(np.maximum(t_gun, 1e-6)))
    keep = mags >= mct - 1e-9
    return mags[keep], t_gun[keep]
