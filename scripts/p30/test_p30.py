# -*- coding: utf-8 -*-
"""P30 referans uygulaması — birim, yapay katalog ve JS↔Python eşitlik testleri (pytest)."""
import json
import math
import os
import shutil
import subprocess
import sys

import numpy as np
import pytest

BURADA = os.path.dirname(os.path.abspath(__file__))
KOK = os.path.dirname(os.path.dirname(BURADA))
sys.path.insert(0, BURADA)
import p30_ref as P  # noqa: E402

BITIS = 1.80e9
KAPSAM = (33.0, 44.0, 23.5, 47.5)


def yapay(n_yil, b=1.0, mmin=2.0, lat=39.0, lon=35.0, R=100.0, seed=0, gun=365.0):
    """Daire içinde, gun boyunca düzgün zamanlı, GR(b) büyüklüklü olaylar (0.1 ızgara)."""
    rng = np.random.default_rng(seed)
    n = rng.poisson(n_yil * gun / 365.25)
    r = R * np.sqrt(rng.random(n)); th = rng.random(n) * 2 * math.pi
    la = lat + r * np.cos(th) / 111.32
    lo = lon + r * np.sin(th) / (111.32 * math.cos(math.radians(lat)))
    m = P.bin_to((mmin - 0.05) + rng.exponential(1 / (b * math.log(10)), n))
    t = BITIS - rng.random(n) * gun * 86400
    return dict(t=t, lat=la, lon=lo, mag=m)


# ── Poisson aralığı (Garwood) ─────────────────────────────────────────────
@pytest.mark.parametrize('n,alt,ust', [(0, 0.0, 3.6889), (1, 0.0253, 5.5716), (10, 4.7954, 18.3904)])
def test_poisson_garwood_tablo(n, alt, ust):
    a, u = P.poisson_ga(n)
    assert a == pytest.approx(alt, abs=2e-4) and u == pytest.approx(ust, abs=2e-4)


def test_poisson_scipy_ile_ayni():
    st = pytest.importorskip('scipy.stats')
    for n in (1, 3, 17, 120):
        a, u = P.poisson_ga(n)
        assert a == pytest.approx(st.chi2.ppf(0.025, 2 * n) / 2, rel=1e-8)
        assert u == pytest.approx(st.chi2.ppf(0.975, 2 * n + 2) / 2, rel=1e-8)


# ── Formül ve Tobs ≠ T ayrımı ─────────────────────────────────────────────
def test_formul_elle():
    # N = 40 olay (M = 3.0; < 50 olduğundan yerel Mc yok), Tobs = 365 gün, b = 1 → a = log10(40/(365/365.25)) + 2.95
    ev = dict(t=np.full(40, BITIS - 10.0), lat=np.full(40, 39.0), lon=np.full(40, 35.0), mag=np.full(40, 3.0))
    r = P.p30(ev, 39.0, 35.0, BITIS, mc_bolge=3.0)
    assert r['mc_yerel'] is None and r['n'] == 40
    a = math.log10(40 / (365 / 365.25)) + 2.95
    assert r['a'] == pytest.approx(a)
    assert r['lam7'] == pytest.approx(10 ** (a - 7))
    assert r['p30'] == pytest.approx(1 - math.exp(-30 * 10 ** (a - 7)))


def test_T_yalniz_olasiligi_degistirir():
    ev = yapay(400, seed=1)
    r30 = P.p30(ev, 39.0, 35.0, BITIS, 2.2)
    r10 = P.p30(ev, 39.0, 35.0, BITIS, 2.2, T=10.0)
    assert r30['lam7'] == r10['lam7'] and r30['a'] == r10['a']
    assert r30['p30'] > r10['p30']


def test_eski_olaylar_tobs_disinda():
    ev = yapay(400, seed=2)
    eski = dict(t=np.full(500, BITIS - 400 * 86400.0), lat=np.full(500, 39.0), lon=np.full(500, 35.0), mag=np.full(500, 4.0))
    ev2 = {k: np.concatenate([ev[k], eski[k]]) for k in ev}
    assert P.p30(ev2, 39.0, 35.0, BITIS, 2.2)['n'] == P.p30(ev, 39.0, 35.0, BITIS, 2.2)['n']


# ── Yapay katalogda doğruluk ──────────────────────────────────────────────
def test_bilinen_oran_geri_kazanilir():
    # gerçek: yılda 2000 olay M ≥ 1.95 (Mc ızgara alt sınırı), b = 1 → λ7 = 2000·10^-(7-1.95)
    gercek = 2000 * 10 ** -(7 - 1.95)
    icinde = 0
    for s in range(200):
        r = P.p30(yapay(2000, seed=100 + s), 39.0, 35.0, BITIS, 2.0)
        lo, hi = r['lam7_aralik']
        # Mc yerel MAXC+0.2 (≈2.2) olacağından eşleşen gerçek oran:
        g = 2000 * 10 ** -(r['mc'] - 0.05 - 1.95) * 10 ** -(7 - (r['mc'] - 0.05))
        icinde += lo <= g <= hi
        assert abs(math.log10(r['lam7'] / gercek)) < 0.2
    assert 0.90 <= icinde / 200 <= 0.99    # %95 aralığının kapsama oranı


def test_guvenilirlik_esikleri():
    for n_yil, beklenen in ((3000, 'yeterli'), (80, 'düşük'), (8, 'güvenilir değil')):
        r = P.p30(yapay(n_yil, seed=7, mmin=3.0), 39.0, 35.0, BITIS, 3.0)
        assert r['guven'] == beklenen, (n_yil, r['n'])


def test_sifir_olay_ve_ust_sinir():
    ev = dict(t=np.array([]), lat=np.array([]), lon=np.array([]), mag=np.array([]))
    r = P.p30(ev, 39.0, 35.0, BITIS, 3.0)
    assert r['durum'] == 'GÜVENİLİR DEĞİL' and r['n'] == 0 and math.isnan(r['p30'])
    assert r['p30_aralik'][0] == 0.0 and r['p30_aralik'][1] > 0


def test_katalog_eksikse_guvenilir_degil():
    r = P.p30(yapay(3000, seed=8), 39.0, 35.0, BITIS, 2.2, katalog_tam=False)
    assert r['guven'] == 'güvenilir değil' and r['uyarilar']


def test_kapsam_disi():
    r = P.p30(yapay(100, seed=9), 33.5, 35.0, BITIS, 2.2, kapsam=KAPSAM)   # daire güney sınırını aşar
    assert r['durum'] == 'KAPSAM DIŞI'
    assert P.p30(yapay(100, seed=9), 39.0, 35.0, BITIS, 2.2, kapsam=KAPSAM)['durum'] != 'KAPSAM DIŞI'


def test_mc_bolgeden_kucuk_olamaz():
    r = P.p30(yapay(3000, seed=10, mmin=2.0), 39.0, 35.0, BITIS, 3.5)
    assert r['mc'] == 3.5


def test_uyari_metni():
    assert 'tahmini değildir' in P.UYARI
    assert 'tehlikesinin düşük olduğu anlamına gelmez' in P.UYARI


def test_eski_veri_guncelmis_gibi_gosterilmez():
    ev = yapay(3000, seed=14)
    taze = P.p30(ev, 39.0, 35.0, BITIS, 2.2, simdi_s=BITIS + 1.9 * 86400)
    bayat = P.p30(ev, 39.0, 35.0, BITIS, 2.2, simdi_s=BITIS + 2.1 * 86400)
    assert taze['durum'] == 'HESAPLANDI' and math.isfinite(taze['p30'])
    assert bayat['durum'] == 'VERİ GÜNCEL DEĞİL' and 'p30' not in bayat and 'gündür güncellenmedi' in bayat['neden']


def test_arayuz_metni_dogrudan_karsilastirma_icermez():
    s = open(os.path.join(KOK, 'index.html'), encoding='utf-8').read()
    blok = s[s.index('/* P30-BASLA'):s.index('/* P30-BITIR */')]
    assert 'Güncel Deprem Etkinliği Göstergesi' in blok
    assert 'Parsons' not in blok and 'Marmara' not in blok
    assert 'deprem tehlikesinin düşük olduğu anlamına gelmez' in blok
    assert 'VERİ GÜNCEL DEĞİL' in blok and 'Date.now() / 1000' in blok
    # "Ortalama dönüş" ifadesi tahmin gibi okunabilir; yerine açıklamalı istatistiksel ifade (2026-12-13 kararı)
    assert 'Ortalama dönüş' not in blok
    assert 'İstatistiksel ortalama aralık' in blok
    assert 'belirli aralıklarla gerçekleşeceği anlamına gelmez' in blok


# ── JS ↔ Python eşitliği (index.html'deki blok) ────────────────────────────
@pytest.mark.skipif(shutil.which('node') is None, reason='node yok')
def test_js_python_esitligi(tmp_path):
    ev = {k: np.concatenate([yapay(1500, seed=11)[k], yapay(40, seed=12, lat=40.5, lon=29.0)[k],
                             yapay(5, seed=13, lat=37.0, lon=43.0, mmin=3.0)[k]]) for k in ('t', 'lat', 'lon', 'mag')}
    durumlar = [dict(lat=39.0, lon=35.0, tam=True), dict(lat=40.5, lon=29.0, tam=True), dict(lat=37.0, lon=43.0, tam=True),
                dict(lat=38.0, lon=26.0, tam=True), dict(lat=39.0, lon=35.0, tam=False), dict(lat=33.4, lon=35.0, tam=True),
                dict(lat=39.0, lon=35.0, tam=True, simdi=BITIS + 1.5 * 86400),      # taze: hesaplanır
                dict(lat=39.0, lon=35.0, tam=True, simdi=BITIS + 3.0 * 86400)]      # bayat: değer yok
    fik = dict(olaylar={k: [float(x) for x in v] for k, v in ev.items()}, bitis=BITIS, mc_bolge=2.2,
               kapsam=dict(minlat=KAPSAM[0], maxlat=KAPSAM[1], minlon=KAPSAM[2], maxlon=KAPSAM[3]), durumlar=durumlar)
    f = tmp_path / 'fik.json'; f.write_text(json.dumps(fik))
    out = json.loads(subprocess.run(['node', os.path.join(BURADA, 'p30_parite.mjs'), os.path.join(KOK, 'index.html'), str(f)],
                                    capture_output=True, text=True, check=True).stdout)
    for d, js in zip(durumlar, out['out']):
        py = P.p30(ev, d['lat'], d['lon'], BITIS, 2.2, kapsam=KAPSAM, katalog_tam=d['tam'], simdi_s=d.get('simdi'))
        assert js['durum'] == py['durum']
        if py['durum'] in ('KAPSAM DIŞI', 'VERİ GÜNCEL DEĞİL'):
            assert js['p30'] is None and js['n'] is None
            continue
        assert js['n'] == py['n'] and js['nTum'] == py['n_tum'] and js['mc'] == pytest.approx(py['mc'])
        assert js['guven'] == py['guven']
        for k_js, k_py in (('a', 'a'), ('lam7', 'lam7'), ('p30', 'p30')):
            if js[k_js] is None:
                assert math.isnan(py[k_py])
            else:
                assert js[k_js] == pytest.approx(py[k_py], rel=1e-9)
        assert js['p30Aralik'][0] == pytest.approx(py['p30_aralik'][0], rel=1e-6, abs=1e-12)
        assert js['p30Aralik'][1] == pytest.approx(py['p30_aralik'][1], rel=1e-6)
    for n, (a, u) in zip([0, 1, 10, 50, 200], out['ga']):
        pa, pu = P.poisson_ga(n)
        assert a == pytest.approx(pa, rel=1e-6, abs=1e-9) and u == pytest.approx(pu, rel=1e-6)
