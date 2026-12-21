# -*- coding: utf-8 -*-
"""p30-b-karsilastirma (2026-12-21): R = 500 km uzman katmanında b = 1 ile yerel b karşılaştırması.
Ana değer b = 1 ile kalır (D12); eklenenler yalnız bilgi satırlarıdır.

B1  JS (bOzet, bKarsilastir, kumelenme, pAralik) ile Python referansı (p30_ref) aynı sonucu verir.
B2  Gerçek ComCat örneği (2026-12-21 11:55 UTC, R = 500 km, Mc = 4,5): İstanbul b = 1 ile uyumlu; Kahramanmaraş'taki sapma
    6 Şubat sonrası dışlanınca kaybolur; dışlanan–kalan b farkı anlamlı değildir; dışlama b = 1 ana değerini de düşürür.
B3  Delta yöntemi aralığı pivotal Monte Carlo (b ~ b̂·Γ(n,1)/n) ile ≤ 3 puan içinde; çıktı tablosu Tinti–Mulargia ve mb/Mw sayılarını içerir.
B4  "Sabit b = 1 etrafında N duyarlılığı" bandı güven aralığı olarak etiketlenmez; Kahramanmaraş'ta b̂ tahminini dışarıda bırakabilir.
B6  Üst kuyruk kesilmesi: b = 1 altında beklenen b̂ (M < 6: ≈ 1,12; M < 6,5: ≈ 1,04) analitik ve Monte Carlo ile; çakışan pencereler birleştirilir.
B7  Alan–zaman normalizasyonu: log₁₀(N/(T·A)), a_{T,A}, a_T; P30 değişmez; JS ↔ Python.
B5  Kart: N ≥ 50 satırları, kümelenme notu (N küçülmesi, ana değer etkisi), N < 50'de "değerlendirilmez"; T_eff kırpması.
"""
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

HTML = os.path.join(KOK, 'index.html')
node_yok = pytest.mark.skipif(shutil.which('node') is None, reason='node yok')

# ComCat FDSN, R = 500 km sorgusu, M ≥ 3,5, son 10 yıl, bitiş 2026-12-21T11:55:37Z; yalnız round(M, 1) ≥ 4,5.
# Kodlama: <round(M·10)><tür: W = Mw*, b = mb*><bitişten önceki gün>.
BITIS = 1797854137.0
IST = ("53W3605,52W3605,49b3605,53W3604,46b3604,45b3604,45W3603,45W3601,53W3599,45W3595,46W3583,45b3554,50W3539,50b3531,49b3531,51W3495,46b3494,48W3494,49W3494,63W3479,46b3474,52W3474,48W3469,66W3441,47b3441,46b3440,47b3440,50W3440,47b3439,46b3423,53W3422,49W3417,47b3416,45b3382,45b3370,51W3358,46W3345,51W3316,52W3314,45b3312,46b3283,49W3275,45b3221,47b3180,49W3166,49b3073,45b3070,51W3024,45b2989,45b2932,48b2890,48W2869,51W2861,57W2833,51W2822,46b2793,45b2766,46b2764,45W2759,47b2692,59W2692,46b2670,45W2670,47b2655,49b2645,57W2643,45b2643,46b2568,49b2536,56W2525,50W2519,45b2512,49b2512,48b2498,47b2494,46b2492,49b2426,45b2425,52W2369,54W2367,46W2366,45b2349,45b2277,54W2277,47b2276,47b2276,45b2276,48b2275,50b2272,70W2243,49b2243,53W2243,48b2243,49W2242,45b2240,49b2237,46b2231,45b2225,45b2208,48b2161,48b2149,48b2149,48b2149,52W2149,49b2149,48b2149,48b2141,46b2141,46b2138,45b2076,46b2042,51W1938,51W1869,48W1860,51W1847,55W1800,46b1800,45b1794,46W1794,45b1785,46b1722,46b1715,50W1590,47W1573,54W1573,46W1573,45b1558,46W1541,48W1508,46b1494,61W1489,45b1485,46b1483,48W1483,45b1464,50W1454,48W1444,46W1444,49W1441,46b1419,49b1413,48W1376,46W1339,46b1293,48W1238,48W1210,46b1164,51W1113,49b1090,45W1067,51W1059,45W982,45b939,47W910,45W895,45W882,48W820,48W801,52W778,46b778,46W738,50W699,46W686,49W674,62W607,45b607,45b607,50b607,49W607,46W605,50W585,46W581,58W567,46W564,54W562,61W498,46b490,48W484,49W470,50W469,51W456,49W455,47b455,46W454,52W449,46W449,50W445,49W439,60W420,49b419,49b419,45b419,48b414,50W413,47b406,45W406,48W406,46W403,45b401,45W399,51W378,45W375,46W334,45W334,49W332,50W287,49W271,48W254,47W237,48W237,49W52,47b27,54W18")
KM = ("46b3586,56W3581,45b3563,51b3511,48W3174,52W3163,51b3046,46b3002,49b2975,45b2879,48W2869,46b2828,52W2818,45b2807,47b2655,45b2584,49W2551,67W2523,48b2523,45b2522,45b2522,51W2522,47W2516,47b2494,50W2491,46b2489,45b2487,52W2468,47W2453,46b2441,45b2441,51W2390,59W2381,45b2381,45b2381,45b2381,55W2380,45b2380,56W2330,45W2330,48W2327,47W2295,46W2287,51W2283,45W2245,45b2225,46b2220,46W2215,50W2209,53W2207,55W2185,50b2160,49b2155,45W2148,48b2141,46b2141,54W2005,46b1975,51W1869,48W1865,51W1858,47b1855,49b1799,47W1785,46b1785,45b1785,53W1717,50W1655,48W1557,50W1532,46W1464,47b1436,78W1414,57b1414,67W1414,56b1414,47b1414,46b1414,46b1414,49b1414,48b1414,45b1414,47b1414,47b1414,51b1414,45b1414,48b1414,53b1414,50b1414,48b1414,53b1414,45b1414,45b1414,47b1414,47b1414,47b1414,45b1414,48b1414,45b1414,50b1414,45b1414,45b1414,46b1414,46b1414,46b1414,45b1414,46b1414,45b1414,46b1414,45b1414,48W1414,45b1414,45b1414,46b1414,45b1414,48b1414,45b1414,45b1414,46b1414,46b1414,75W1414,60b1414,54b1414,58b1414,45b1414,46b1414,47b1414,47b1414,46b1414,57b1414,46b1414,48b1414,51b1414,49b1414,45b1414,48b1414,45b1414,45b1414,47b1414,60b1414,47b1414,49b1414,46b1414,46b1414,45b1414,46b1414,45b1414,50b1414,46b1414,47b1414,48b1414,45b1414,49b1414,45b1414,53b1414,50b1414,45b1414,45b1414,47b1414,45b1414,45b1414,49W1414,54W1414,45b1414,46b1414,48b1414,47W1414,47b1414,49b1414,50W1414,45b1414,45W1414,45W1414,45b1414,52W1414,45b1414,48W1414,53W1414,49b1414,48W1414,48W1414,45b1414,49W1414,47W1414,45W1414,47W1413,48W1413,55W1413,46b1413,45W1413,45W1413,54W1413,53W1413,46b1413,46b1413,45b1413,45b1413,45b1413,47W1413,50W1413,53W1413,46W1413,47W1413,45b1413,45b1412,50W1412,54W1412,45W1412,51W1412,45b1412,45b1412,45b1411,46W1411,47W1410,47W1410,46b1409,46W1409,45W1409,50W1408,47W1408,45W1407,46W1407,45W1406,48W1404,46W1404,52W1404,46W1403,50W1402,46W1401,47W1400,45W1400,63W1400,55b1400,46b1400,49W1397,45b1396,46W1396,45W1396,52W1395,45W1394,47W1393,52W1393,47b1391,50W1389,48W1387,47W1385,48W1382,46W1379,46W1378,46W1378,46b1374,53W1369,46W1368,45b1367,45b1363,45b1354,46b1332,49b1328,48W1326,47W1324,45b1323,45W1319,49W1310,45W1295,55W1245,48W1238,52W1229,47W1227,47b1223,47W1217,48W1215,48W1210,45W1185,46W1138,45b1127,53W1124,47b1124,45W1116,46b1103,49b1090,46b1089,45b1077,50W1061,47W996,46W978,56W977,46W866,52W861,45W860,48W857,50W835,45b808,60W796,45W795,45b793,49W785,51W773,49W766,46b746,45W717,46b712,47W674,45b668,48W617,47W603,45b588,50W585,48b546,47b455,53W404,46b404,45W352,47W318,46W298,53W283,54W215,49W211,46W192,50W156,49W91,52W88,47W78,47W78,51W78,47W42,54W18,45W5")
MERKEZ = {'İstanbul': (41.0, 28.6, IST), 'Kahramanmaraş': (37.6, 37.0, KM)}


def olaylar(kod, lat, lon):
    r = [(int(x[:2]) / 10, x[2], int(x[3:])) for x in kod.split(',')]
    n = len(r)
    return dict(t=np.array([BITIS - g * 86400.0 - 1.0 for _, _, g in r]), lat=np.full(n, lat), lon=np.full(n, lon),
                mag=np.array([m for m, _, _ in r]), mt=np.array(['mww' if t == 'W' else 'mb' for _, t, _ in r]))


def ornek(ad, yil):
    lat, lon, kod = MERKEZ[ad]
    return P.b_karsilastirma(olaylar(kod, lat, lon), lat, lon, BITIS, 4.5, R=500.0, tobs_gun=yil * 365.25)


# ── B2: gerçek örnek, Python referansı ──
def test_b2_istanbul_b1_ile_uyumlu():
    for yil, n, b, p in ((5, 98, 1.141, 0.184), (10, 213, 1.081, 0.231)):
        o = ornek('İstanbul', yil)
        assert o['n'] == n and o['bU'] == pytest.approx(b, abs=5e-4) and o['p'] == pytest.approx(p, abs=5e-3)
        assert o['p'] > 0.05 and o['dAIC'] < 0


def test_b2_kahramanmaras_sapma_kumelenmeden():
    o = ornek('Kahramanmaraş', 5)
    assert o['n'] == 265 and o['bU'] == pytest.approx(1.221, abs=5e-4) and o['p'] < 0.005 and o['dAIC'] > 5
    k65 = next(k for k in o['kume'] if k['m_esik'] == 6.5)
    assert k65['n_kal'] == 54 and k65['gun_eff'] == pytest.approx(4 * 365.25, abs=1.5)
    assert k65['kal']['p'] > 0.3 and k65['pz'] > 0.3                   # kalan b = 1 ile uyumlu; dışlanan–kalan farkı anlamlı değil
    assert k65['p30_kal'] < 0.75 < 0.98 < P.p_lambda(P.lam_b(265, 5 * 365.25, 4.5, 1.0))   # dışlama b = 1 ana değerini de düşürür


def test_b4_b1_bandi_bhat_i_disarida_birakabilir():
    o = ornek('Kahramanmaraş', 5)
    assert o['bhat']['p'] < o['b1']['alt']        # b̂ ile P30, "b = 1 etrafında N duyarlılığı" bandının altında


def test_b5_teff_kirpma_pencere_basinda():
    # bitişten 100 gün önce M 6,5: 365 günlük dışlama pencere sonuna kırpılır (yalnız 100 gün düşülür)
    T = 365.0
    d = dict(t=np.array([BITIS - 300 * 86400.0, BITIS - 100 * 86400.0, BITIS - 10 * 86400.0]), mag=np.array([4.6, 6.5, 4.7]))
    k = P.kumelenme_duyarlilik(d, BITIS, T, 4.5, 6.5)
    assert k['gun_eff'] == pytest.approx(T - 100.0) and k['n_cik'] == 2 and k['n_kal'] == 1


# ── B3: delta ↔ pivotal ve çıktı tablosu ──
def test_b3_delta_pivotal_ve_tablo(capsys):
    satir = []
    for ad in MERKEZ:
        for yil in (5, 10):
            o = ornek(ad, yil)
            d, pv = o['bhat'], o['bhat_pivotal']
            assert abs(d['alt'] - pv['alt']) < 0.03 and abs(d['ust'] - pv['ust']) < 0.03
            satir.append(f"{ad:14s} {yil:2d}y N={o['n']:3d} mb/Mw={o['mb']['n']}/{o['Mw']['n']} b̂={o['bU']:.3f}±{o['sigma']:.3f} "
                         f"TM={o['bTM']:.3f} b_mb={o['mb']['b']:.2f} b_Mw={o['Mw']['b']:.2f} p={o['p']:.3g} ΔAIC={o['dAIC']:.2f} | "
                         f"P30(b̂)={100 * d['p']:.1f} delta {100 * d['alt']:.1f}–{100 * d['ust']:.1f} pivotal {100 * pv['alt']:.1f}–{100 * pv['ust']:.1f} | "
                         f"b=1 N-duyarlılığı {100 * o['b1']['alt']:.1f}–{100 * o['b1']['ust']:.1f}")
            for k in o['kume']:
                satir.append(f"    M≥{k['m_esik']}: {k['n_ana']} olay, T_eff={k['gun_eff'] / 365.25:.2f} y, kalan N={k['n_kal']} b̂={k['kal']['bU']:.3f} "
                             f"p={k['kal']['p']:.3g}, P30(b=1)={100 * k['p30_kal']:.1f}, z={k['z']:.2f} p_z={k['pz']:.2f}")
    with capsys.disabled():
        print('\n' + '\n'.join(satir))


def test_b3_gr_dogrusu_mc_eff_den_baslar():
    assert P.gr_dogrusu(4.45, 212, 1.0, 4.5) == pytest.approx(212)
    assert P.gr_dogrusu(5.45, 212, 1.0, 4.5) == pytest.approx(21.2)


# ── B1 ve B5: JS ──
KOSUM = r"""
const fs=require('fs'),vm=require('vm');const s=fs.readFileSync(process.argv[1],'utf8');const g=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const a=s.indexOf('/* P30-BASLA'),b=s.indexOf('/* P30-R500-BITIR */');
const c={Math,Date,Map,Set,Number,JSON,Promise,String,Array,Object,Error,console,setTimeout,clearTimeout,localStorage:{getItem:()=>null,setItem:()=>{}}};
c.window=c;vm.createContext(c);vm.runInContext(s.slice(a,b),c);const R=c.eqP30R500;const o={};
for(const [ad,d] of Object.entries(g.durumlar)){
  const ev=d.t.map((t,i)=>({t,lat:d.lat[i],lon:d.lon[i],mag:d.mag[i],mt:d.mt[i],net:'us'}));
  const v={olaylar:ev,tam:true,sayim:ev.length,alinan:ev.length,sayimTum:0,bitis:g.bitis,url:'',R:500,tobsGun:d.gun};
  const S=R.hesaplaS(v,d.c[0],d.c[1],g.bitis,d.tr);
  o[ad]={bk:S.bk,kume:S.kume,norm:S.norm,p30:S.r.p30,html:R.html(S),n:S.r.n};}
process.stdout.write(JSON.stringify(o));
"""
# Örnek yalnız M ≥ 4,5 olayları taşır: sayimTum = 0 yerel MAXC'yi kapatır, Mc = 4,5 tabanı kullanılır (canlıda MAXC + 0,2 = 4,3–4,4 < 4,5).


def js(durumlar, tmp):
    yol = os.path.join(tmp, 'g.json')
    json.dump(dict(bitis=BITIS, durumlar=durumlar), open(yol, 'w'))
    return json.loads(subprocess.check_output(['node', '-e', KOSUM, HTML, yol], text=True, timeout=120))


def durum(ad, yil):
    lat, lon, kod = MERKEZ[ad]
    e = olaylar(kod, lat, lon)
    return dict(t=e['t'].tolist(), lat=e['lat'].tolist(), lon=e['lon'].tolist(), mag=e['mag'].tolist(), mt=e['mt'].tolist(),
                gun=yil * 365.25, c=[lat, lon], tr=True)


@node_yok
def test_b1_js_python_ayni(tmp_path):
    ds = {f'{ad}_{y}': durum(ad, y) for ad in MERKEZ for y in (5, 10)}
    o = js(ds, str(tmp_path))
    for k, d in ds.items():
        ad, y = k.split('_')
        py, j = ornek(ad, int(y)), o[k]['bk']
        for a in ('n', 'bU', 'sigma', 'bTM', 'D', 'dAIC', 'lamOran'):
            assert j[a] == pytest.approx(py[a if a != 'lamOran' else 'lam_oran'], rel=1e-9, abs=1e-12), (k, a)
        assert j['p'] == pytest.approx(py['p'], rel=1e-5)
        for a in ('p', 'alt', 'ust'):
            assert j['bhat'][a] == pytest.approx(py['bhat'][a], rel=1e-9) and j['b1'][a] == pytest.approx(py['b1'][a], rel=1e-9)
        assert j['mb']['n'] == py['mb']['n'] and j['Mw']['n'] == py['Mw']['n'] and j['mb']['b'] == pytest.approx(py['mb']['b'], rel=1e-9)
        assert len(o[k]['kume']) == len(py['kume'])
        for kj, kp in zip(o[k]['kume'], py['kume']):
            assert kj['nAna'] == kp['n_ana'] and kj['nKal'] == kp['n_kal'] and kj['nCik'] == kp['n_cik']
            assert kj['gunEff'] == pytest.approx(kp['gun_eff'], rel=1e-12) and kj['p30Kal'] == pytest.approx(kp['p30_kal'], rel=1e-9)
            assert kj['z'] == pytest.approx(kp['z'], rel=1e-9) and kj['pz'] == pytest.approx(kp['pz'], rel=1e-5)
            assert kj['bBeklenen'] == pytest.approx(kp['b_beklenen'], rel=1e-12)
            for a in ('logYog', 'aTA', 'aTA4', 'aT', 'A'):
                assert kj['normKal'][a] == pytest.approx(kp['norm_kal'][a], rel=1e-12)
        for a in ('logYog', 'aTA', 'aTA4', 'aT', 'A'):
            assert o[k]['norm'][a] == pytest.approx(py['norm'][a], rel=1e-12)


@node_yok
def test_b5_kart_satirlari(tmp_path):
    o = js({'km': durum('Kahramanmaraş', 5), 'ist1': durum('İstanbul', 1)}, str(tmp_path))
    h = o['km']['html']
    for k in ('Yerel b (Mc üstü)', 'Tinti–Mulargia', 'yalnız mb', 'yalnız Mw', 'olabilirlik oranı testi', 'ΔAIC', "b = 1'den sapma işareti",
              'Sabit b = 1 etrafında N duyarlılığı', 'güven aralığı değildir', 'Kümelenme duyarlılığı', 'M ≥ 6,0', 'M ≥ 6,5', 'T_eff',
              "N'in küçülmesi", 'ana b = 1 değerini de değiştirir', 'Tanıdır', 'Alan–zaman normalize oran', 'log₁₀(N/(T·A))',
              'küresel başlık', 'adil kıyaslamaya yetmez', 'Üst kuyruk kesilmesi', 'kesilme altında b = 1 için beklenen', 'iki kez düşülmez'):
        assert k in h, k
    assert o['ist1']['n'] < 50 and 'değerlendirilmez' in o['ist1']['html'] and 'Kümelenme duyarlılığı' not in o['ist1']['html']
    assert 'Alan–zaman normalize oran' in o['ist1']['html']        # normalizasyon N < 50'de de gösterilir


# ── B6: üst kuyruk kesilmesi ve pencere birleştirme ──
def test_b6_kesilme_beklentisi_analitik_ve_mc():
    assert P.kesilme_beklenen_b(4.5, 6.0) == pytest.approx(1.1216, abs=2e-4)
    assert P.kesilme_beklenen_b(4.5, 6.5) == pytest.approx(1.0440, abs=2e-4)
    r = np.random.default_rng(1)
    m = P.bin_to(4.45 + r.exponential(1 / math.log(10), 2_000_000))
    for esik, b_bek in ((6.0, P.kesilme_beklenen_b(4.5, 6.0)), (6.5, P.kesilme_beklenen_b(4.5, 6.5))):
        x = m[(m >= 4.5 - 1e-9) & (m < esik - 1e-9)]
        assert P.b_ozet(x, 4.5)['bU'] == pytest.approx(b_bek, abs=3e-3)
    q = 10 ** -0.1                                     # kesilmesiz: ayrık beklenti log10(e)/(ΔM/2 + ΔM·q/(1−q)) ≈ 0,9957 (Utsu düzeltmesinin
    b_sonsuz = math.log10(math.e) / (0.05 + 0.1 * q / (1 - q))   # ikili kutulama kalıntısı; kesilme yanlılığının yanında küçük)
    assert P.b_ozet(m[m >= 4.5 - 1e-9], 4.5)['bU'] == pytest.approx(b_sonsuz, abs=3e-3) and b_sonsuz == pytest.approx(0.9957, abs=1e-4)


def test_b6_cakisan_pencereler_birlestirilir():
    T = 1000.0
    d = dict(t=np.array([BITIS - 600 * 86400.0, BITIS - 500 * 86400.0, BITIS - 50 * 86400.0]), mag=np.array([6.2, 6.1, 4.6]))
    k = P.kumelenme_duyarlilik(d, BITIS, T, 4.5, 6.0)
    assert k['dusulen_gun'] == pytest.approx(465.0) and k['gun_eff'] == pytest.approx(T - 465.0)   # 365 + 100, 730 değil
    o = ornek('İstanbul', 10)
    k6 = next(k for k in o['kume'] if k['m_esik'] == 6.0)
    assert k6['n_ana'] == 7 and k6['dusulen_gun'] / 365.25 == pytest.approx(4.61, abs=0.01)
    assert k6['dusulen_gun'] < 7 * 365.0      # birleşim: 7 × 365 gün değil


# ── B7: alan–zaman normalizasyonu ──
def test_b7_normalize_oran_istanbul():
    for yil, ly, ata, ata4, at in ((10, -4.566, -0.116, 3.884, 5.778), (5, -4.603, -0.153, 3.847, 5.742)):
        nm = ornek('İstanbul', yil)['norm']
        assert nm['A'] == pytest.approx(784995, rel=1e-5) and nm['A'] == pytest.approx(math.pi * 500 ** 2, rel=6e-4)
        assert (nm['logYog'], nm['aTA'], nm['aTA4'], nm['aT']) == pytest.approx((ly, ata, ata4, at), abs=1e-3)


@node_yok
def test_b7_p30_normalizasyondan_bagimsiz(tmp_path):
    o = js({'ist10': durum('İstanbul', 10)}, str(tmp_path))
    assert o['ist10']['p30'] == pytest.approx(P.p_lambda(P.lam_b(213, 10 * 365.25, 4.5, 1.0)), rel=1e-12)
