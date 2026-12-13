# -*- coding: utf-8 -*-
"""Aşama 1 yapay katalog üreticisi (testler için). Gerçek veri değildir."""
import math
import numpy as np
import ftls_asama1 as F

T_ANA = 1.0e9  # yapay ana şok zamanı (s)


def gr(n, b, mmin, rng, dm=F.DM):
    beta = b * math.log(10)
    return F.bin_to((mmin - dm / 2) + rng.exponential(1 / beta, n), dm)


def duzlemde(n, ana, duzlem, rng, L=None, W=None, kalinlik=1.0):
    """Düzlem üzerinde (±L/2, ±W/2, ±kalinlik) rastgele noktalar → lat/lon/dep."""
    strike, dip, rake = duzlem
    L0, W0 = F.wc94_boyut(ana['mag'], F.kayma_turu(rake))
    L, W = L or L0, W or W0
    a = rng.uniform(-L / 2, L / 2, n)
    w = rng.uniform(-W / 2, W / 2, n)
    h = rng.uniform(-kalinlik, kalinlik, n)
    f, d = math.radians(strike), math.radians(dip)
    s = np.array([math.sin(f), math.cos(f), 0.0])
    u = np.array([math.cos(d) * math.cos(f), -math.cos(d) * math.sin(f), math.sin(d)])
    nn = np.cross(s, u)
    P = np.outer(s, a) + np.outer(u, w) + np.outer(nn, h)
    k = 111.32
    lat = ana['lat'] + P[1] / k
    lon = ana['lon'] + P[0] / (k * math.cos(math.radians(ana['lat'])))
    dep = ana['dep'] + P[2]
    return lat, lon, dep


def omori_t(n, T, rng, p=1.1, c=0.01):
    u = rng.random(n)
    A = c ** (1 - p) - (T + c) ** (1 - p)
    return np.sort((c ** (1 - p) - u * A) ** (1 / (1 - p)) - c)


def senaryo(b_bg=1.0, b_post=1.0, n_bg=1500, n_post=6000, stai=True, m6_arka=None, seed=1,
            ana=None, duzlemler=None, mc0=1.0):
    """Arka plan (20 yıl) + 72 saatlik artçı dizisi. m6_arka=(yil_once, M, b, n): arka planda ayrı dizi."""
    rng = np.random.default_rng(seed)
    ana = ana or dict(t=T_ANA, lat=38.0, lon=35.0, dep=10.0, mag=7.0)
    duzlemler = duzlemler or [(45.0, 80.0, 0.0), (135.0, 90.0, 170.0)]
    yil = 365.25 * 86400
    T0 = T_ANA - 20 * yil
    parcalar = []
    # arka plan
    la, lo, de = duzlemde(n_bg, ana, duzlemler[0], rng)
    parcalar.append((np.sort(rng.uniform(T0, T_ANA - 86400, n_bg)), la, lo, de, gr(n_bg, b_bg, mc0, rng)))
    if m6_arka:
        yon, M6, b6, n6 = m6_arka
        t6 = T_ANA - yon * yil
        la, lo, de = duzlemde(n6 + 1, ana, duzlemler[0], rng)
        tt = t6 + omori_t(n6, 300.0, rng) * 86400
        mm = np.concatenate([[M6], np.minimum(gr(n6, b6, mc0, rng), M6 - 0.1)])
        parcalar.append((np.concatenate([[t6], tt]), la, lo, de, mm))
    # ana şok + artçılar (birinci düzlemde)
    la, lo, de = duzlemde(n_post, ana, duzlemler[0], rng)
    tg = omori_t(n_post, 3.0, rng)  # gün
    m = np.minimum(gr(n_post, b_post, mc0, rng), ana['mag'] - 0.1)
    if stai:
        mct = np.maximum(mc0, ana['mag'] - 4.5 - 0.75 * np.log10(np.maximum(tg, 1e-6)))
        keep = m >= mct - 1e-9
        tg, m, la, lo, de = tg[keep], m[keep], la[keep], lo[keep], de[keep]
    parcalar.append((T_ANA + tg * 86400, la, lo, de, m))
    parcalar.append((np.array([T_ANA]), np.array([ana['lat']]), np.array([ana['lon']]), np.array([ana['dep']]), np.array([ana['mag']])))
    ev = {k: np.concatenate([p[i] for p in parcalar]) for i, k in enumerate(('t', 'lat', 'lon', 'dep', 'mag'))}
    o = np.argsort(ev['t'], kind='stable')
    ev = {k: v[o] for k, v in ev.items()}
    return ev, ana, duzlemler, T0, mc0
