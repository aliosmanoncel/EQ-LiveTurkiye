# -*- coding: utf-8 -*-
"""FTLS Aşama 1 referans uygulaması — birim ve yapay katalog testleri (pytest)."""
import math
import os
import sys

import numpy as np
import pytest

BURADA = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BURADA)
sys.path.insert(0, os.path.dirname(BURADA))
import ftls_asama1 as F  # noqa: E402
import sentetik as S  # noqa: E402


# ── tahminci ──────────────────────────────────────────────────────────────
def test_ayrik_ml_kapali_bicim():
    # Δm=0.1, ortalama fazlalık 0.334 → β=ln(1+0.1/0.334)/0.1
    x = np.array([0.1] * 5 + [0.6] * 3)
    beklenen = math.log1p(0.1 / (x.mean() - 0.1)) / 0.1
    assert F.beta_ayrik(x, 0.1) == pytest.approx(beklenen, rel=1e-12)


@pytest.mark.parametrize('b', [0.7, 1.0, 1.3])
def test_b_positive_sapmasiz(b):
    rng = np.random.default_rng(11)
    tahmin = [F.b_positive(S.gr(4000, b, 2.5, rng))[0] for _ in range(60)]
    assert abs(np.mean(tahmin) / b - 1) < 0.02


def test_seismostats_ile_ayni():
    ss = pytest.importorskip('seismostats.analysis')
    rng = np.random.default_rng(1)
    m = S.gr(5000, 1.0, 2.5, rng)
    e = ss.BPositiveBValueEstimator()
    e.calculate(m, mc=2.5, delta_m=0.1, dmc=0.1)
    assert F.b_positive(m)[0] == pytest.approx(e.b_value, rel=1e-9)


def test_dmc_eslesik_fark_dislanir():
    # sıfır farklar ve negatifler sayılmaz (van der Elst 2021: δMc ≥ 2δ)
    d = F.pozitif_farklar([3.0, 3.0, 2.9, 3.1, 3.1, 3.3])
    assert list(np.round(d, 1)) == [0.2, 0.2]


# ── sınıflama ─────────────────────────────────────────────────────────────
@pytest.mark.parametrize('db,s', [(89.99, 'KIRMIZI'), (90.0, 'TURUNCU'), (99.99, 'TURUNCU'),
                                  (100.0, 'SARI'), (109.99, 'SARI'), (110.0, 'YEŞİL')])
def test_dort_sinif_sinirlari(db, s):
    assert F.sinif(db) == s


def test_kesinlik_bayragi():
    assert F.kesin_mi((80.0, 88.0)) is True
    assert F.kesin_mi((85.0, 95.0)) is False
    assert F.kesin_mi((float('nan'), 95.0)) is False


# ── Wells & Coppersmith ve geometri ───────────────────────────────────────
def test_wc94_katsayilari():
    L, W = F.wc94_boyut(7.0, 'SS')
    assert L == pytest.approx(10 ** (-2.57 + 0.62 * 7.0))
    assert W == pytest.approx(10 ** (-0.76 + 0.27 * 7.0))
    L, W = F.wc94_boyut(6.5, 'R')
    assert L == pytest.approx(10 ** (-2.42 + 0.58 * 6.5))
    assert W == pytest.approx(10 ** (-1.61 + 0.41 * 6.5))


@pytest.mark.parametrize('rake,tur', [(0, 'SS'), (180, 'SS'), (-170, 'SS'), (90, 'R'), (60, 'R'),
                                      (-90, 'N'), (-120, 'N'), (None, 'ALL')])
def test_wc94_kayma_turu(rake, tur):
    assert F.kayma_turu(rake) == tur


def test_kutu_sinirlari():
    ana = dict(t=0.0, lat=38.0, lon=35.0, dep=10.0, mag=7.0)
    duz = (0.0, 90.0, 0.0)  # K–G doğrultulu düşey fay
    L, W = F.wc94_boyut(7.0, 'SS')
    k = 111.32
    lat = 38.0 + np.array([(L / 2 + 2.9), (L / 2 + 3.1), 0, 0]) / k
    lon = 35.0 + np.array([0, 0, 2.9, 3.1]) / (k * math.cos(math.radians(38.0)))
    ev = dict(lat=lat, lon=lon, dep=np.full(4, 10.0))
    assert list(F.kutu_ici(ev, ana, duz)) == [True, False, True, False]


# ── uygulanabilirlik (K5) ─────────────────────────────────────────────────
def _taban():
    return S.senaryo(n_bg=400, n_post=3000, stai=False, seed=5)


@pytest.mark.parametrize('degisiklik,neden', [
    (dict(mag=5.9), 'M <'), (dict(dep=50.0), 'derinlik'),
])
def test_uygulanamaz_kosullar(degisiklik, neden):
    ev, ana, dz, T0, mc0 = _taban()
    ana = dict(ana, **degisiklik)
    r = F.ftls(ev, ana, dz, T0, mc0, True)
    assert r['durum'] == 'UYGULANAMAZ' and any(neden in n for n in r['neden'])


def test_yerel_katalog_ve_parametre_zorunlu():
    ev, ana, dz, T0, mc0 = _taban()
    assert F.ftls(ev, ana, dz, T0, mc0, False)['durum'] == 'UYGULANAMAZ'
    assert F.ftls(ev, ana, dz, None, mc0, True)['durum'] == 'UYGULANAMAZ'
    assert F.ftls(ev, ana, dz, T0, None, True)['durum'] == 'UYGULANAMAZ'
    assert F.ftls(ev, ana, [dz[0]], T0, mc0, True)['durum'] == 'UYGULANAMAZ'


def test_mindanao_uygulanamaz():
    # 2026-06-07 M7.8, 50 km, küresel EMSC kataloğu → K5 dışı
    ana = dict(t=0.0, lat=5.6829, lon=125.0582, dep=50.0, mag=7.8)
    r = F.ftls(dict(t=np.array([]), lat=np.array([]), lon=np.array([]), dep=np.array([]), mag=np.array([])),
               ana, [(0, 45, 90), (180, 45, 90)], None, None, False)
    assert r['durum'] == 'UYGULANAMAZ'
    assert len(r['neden']) >= 3 and 'tahmin' in r['uyari']


# ── referans (K1) ─────────────────────────────────────────────────────────
def test_m6_gk74_penceresinde_referansi_keser():
    # M7.0 için GK74: 915 gün, 70 km. 2 yıl önceki M6.5 dizisi pencere içinde → kesilir.
    ev, ana, dz, T0, mc0 = S.senaryo(n_bg=1500, n_post=3000, stai=False, m6_arka=(2.0, 6.5, 1.5, 3000), seed=7)
    kutu = F.kutu_ici(ev, ana, dz[0])
    r = F.referans(ev, ana, kutu, T0, mc0)
    assert r['m6_kesim'] is not None
    assert np.all(ev['t'][r['idx']] < r['m6_kesim'])
    assert abs(r['bref'] - 1.0) < 0.08          # arka plan b=1.0
    hepsi = np.where(kutu & (ev['t'] < ana['t']) & (ev['t'] >= T0))[0]
    assert F.b_positive(ev['mag'][hepsi])[0] > r['bref'] + 0.15


def test_m6_gk74_penceresi_disinda_kesmez():
    # 5 yıl (> 915 gün) önceki M6.5 yazarların kuralına göre referansı kesmez
    ev, ana, dz, T0, mc0 = S.senaryo(n_bg=1500, n_post=3000, stai=False, m6_arka=(5.0, 6.5, 1.5, 3000), seed=7)
    r = F.referans(ev, ana, F.kutu_ici(ev, ana, dz[0]), T0, mc0)
    assert r['m6_kesim'] is None


def test_gk74_tablo_interpolasyonu():
    assert F.gk74(7.0) == (915.0, 70.0)
    assert F.gk74(6.25) == pytest.approx((650.0, 57.5))


def test_ptb_dalim_ve_tektonik_stil():
    p, t, b = F.ptb_dalim(0, 45, 90)            # saf ters: T düşey
    assert t == pytest.approx(90, abs=1e-6)
    p, t, b = F.ptb_dalim(0, 45, -90)           # saf normal: P düşey
    assert p == pytest.approx(90, abs=1e-6)
    p, t, b = F.ptb_dalim(0, 90, 0)             # düşey doğrultu atımlı: B düşey
    assert b == pytest.approx(90, abs=1e-6)
    assert F.tektonik_stil(0, 45, 90) == 'R'
    assert F.tektonik_stil(0, 45, -90) == 'N'
    assert F.tektonik_stil(0, 90, 0) == 'SS'
    # T dalımı 50–60° arasında: kod2024 → genel; Frohlich 1992 → ters
    dip = 10.0                                  # rake 90, dip δ → T dalımı = 45 + δ
    assert 50 < F.ptb_dalim(0, dip, 90)[1] < 60
    assert F.tektonik_stil(0, dip, 90, 'kod2024') == 'ALL'
    assert F.tektonik_stil(0, dip, 90, 'frohlich1992') == 'R'


def test_kutu_kose_geometrisi():
    ana = dict(t=0.0, lat=38.0, lon=35.0, dep=10.0, mag=7.0)
    duz = (0.0, 90.0, 0.0)
    L, W = F.wc94_boyut(7.0, 'SS')
    k = 111.32
    # köşenin 2.5 km dışında hem doğrultu hem eğim boyunca: uzaklık 3.54 km
    ev = dict(lat=np.array([38.0 + (L / 2 + 2.5) / k]), lon=np.array([35.0]), dep=np.array([10.0 + W / 2 + 2.5]))
    assert not F.kutu_ici(ev, ana, duz)[0]
    assert F.kutu_ici(ev, ana, duz, geometri='dikdortgen')[0]


def test_az_olayda_en_yakin_150():
    ev, ana, dz, T0, mc0 = S.senaryo(n_bg=100, n_post=3000, stai=False, seed=8)
    # kutu dışına 300 arka plan olayı ekle (20 km kuzeydoğu)
    rng = np.random.default_rng(8)
    ek = {k: v for k, v in dict(t=rng.uniform(T0, ana['t'] - 1, 300), lat=np.full(300, 38.2), lon=np.full(300, 35.2),
                                dep=np.full(300, 10.0), mag=S.gr(300, 1.0, mc0, rng)).items()}
    ev = {k: np.concatenate([ev[k], ek[k]]) for k in ev}
    kutu = F.kutu_ici(ev, ana, dz[0])
    r = F.referans(ev, ana, kutu, T0, mc0)
    assert r['yontem'] == 'en_yakin_150' and r['n'] == 150


# ── uçtan uca (adım 5–7) ──────────────────────────────────────────────────
def test_artci_b_yuksek_yesil():
    ev, ana, dz, T0, mc0 = S.senaryo(b_post=1.25, n_post=150000, stai=True, seed=21)
    r = F.ftls(ev, ana, dz, T0, mc0, True, nboot=200)
    assert r['durum'] == 'YEŞİL'


def test_yesil_kurali_olmadan_b_dusuk_kirmizi():
    # karşılaştırma varyantı (yeşil kuralı yok). b %20 düşük: Δb ≈ 80, sınıf kırmızı/turuncu
    # (Monte Carlo: %95 kırmızı, %5 turuncu — A1_sinif_oranlari.csv)
    ev, ana, dz, T0, mc0 = S.senaryo(b_post=0.8, n_post=150000, stai=True, seed=22)
    r = F.ftls(ev, ana, dz, T0, mc0, True, nboot=200, yesil_kurali='yok')
    assert abs(r['db'] - 80) < 12 and r['durum'] in ('KIRMIZI', 'TURUNCU')
    assert 'ci' in r and r['ci'][0] < r['db'] < r['ci'][1]
    # b %30 düşük → kırmızı
    ev, ana, dz, T0, mc0 = S.senaryo(b_post=0.7, n_post=150000, stai=True, seed=22)
    r = F.ftls(ev, ana, dz, T0, mc0, True, nboot=200, yesil_kurali='yok')
    assert r['durum'] == 'KIRMIZI'


def test_ilk_saat_dislanir_ve_pencere_300():
    ev, ana, dz, T0, mc0 = S.senaryo(n_post=150000, stai=True, seed=23)
    kutu = F.kutu_ici(ev, ana, dz[0])
    pen, idx = F.sonrasi_pencereler(ev, ana, kutu, mc0)
    assert np.all(ev['t'][idx] > ana['t'] + 3600)
    assert all(p[5] - p[4] == 300 and p[2] >= 50 for p in pen)


def test_daha_buyuk_olay_ufku_keser():
    ev, ana, dz, T0, mc0 = S.senaryo(b_post=1.0, n_post=150000, stai=True, seed=24)
    ek = dict(t=np.array([ana['t'] + 30 * 3600]), lat=np.array([38.01]), lon=np.array([35.01]),
              dep=np.array([10.0]), mag=np.array([7.3]))
    ev = {k: np.concatenate([ev[k], ek[k]]) for k in ev}
    o = np.argsort(ev['t'], kind='stable')
    ev = {k: v[o] for k, v in ev.items()}
    r = F.ftls(ev, ana, dz, T0, mc0, True, nboot=100, yesil_kurali='yok')
    assert r['ikinci_olay_s'] == pytest.approx(30 * 3600)
    assert all(a['n_pencere'] == 0 for a in r['araliklar'][3:])
