# -*- coding: utf-8 -*-
"""Rapor 14, Faz F2 (2026-12-20): APA 7 tablo + şekil + Not. (P30-DISA). Mevcut P30 kartları ve hesap motorları değişmeden.

F2-1  Tablo APA 7: yalnız yatay çizgiler (üst, başlık altı, alt), dikey çizgi yok; "Tablo 1" kalın, başlık italik, "Not." italik.
F2-2  Not. zorunlu alanları (katalog, sorgu zamanı, pencere, merkez/yuvarlama, R, Mc, N, karşılaştırma, tahmin değildir, DOI).
F2-3  Küresel (mb baskın) → mb uyarısı ("olduğundan düşük"); R = 500 → 25 kat + Türkiye karşılaştırma notu.
F2-4  N < 10 → tablo, Not. ve TSV'de yüzde yok (TR ve EN).
F2-5  Yuvarlama açık: kesin koordinat hiçbir çıktıda, dosya adında ve localStorage'da yok; hesap yuvarlanmış merkezle.
F2-6  D12: yerel b yüzde değişimi yalnız N ≥ 100 (ve Not.'ta duyarlılık uyarısı); 10–99'da b ± σ ve Δλ₇; P30 için yüzde değişim yok.
F2-7  D13: 1/λ₇ yüzde değişimi yalnız 1–10 000 yıl aralığında, dışında "—".
F2-8  JPEG JFIF yoğunluğu 300 dpi; şekil verisi (FMD kümülatif, G–R çizgisi, P30 paneli) tutarlı.
F2-9  EN: "Table 1", "Note.", ondalık nokta; yasak ifadeler yok.
"""
import json
import math
import os
import re
import shutil
import subprocess
import sys
import time

import numpy as np
import pytest

BURADA = os.path.dirname(os.path.abspath(__file__))
KOK = os.path.dirname(os.path.dirname(BURADA))
HTML = os.path.join(KOK, 'index.html')
KOSUM = os.path.join(BURADA, 'p30_disa_kosum.js')
pytestmark = pytest.mark.skipif(shutil.which('node') is None, reason='node yok')
KAPSAM = dict(minlat=33.0, maxlat=44.0, minlon=23.5, maxlon=47.5)
YUZDE = re.compile(r'%\s?\d|\d\s?%')


def kos(g, tmp):
    y = os.path.join(tmp, 'g.json')
    json.dump(g, open(y, 'w'))
    return json.loads(subprocess.check_output(['node', KOSUM, HTML, y], text=True, timeout=120))


def tr_katalog(simdi, n=20000, seed=7, lat=(34, 43), lon=(24.5, 46.5)):
    r = np.random.default_rng(seed)
    t = simdi - r.uniform(0, 364, n) * 86400
    m = np.round(2.0 + r.exponential(1 / math.log(10), n), 1)
    ev = [dict(time=time.strftime('%Y-%m-%dT%H:%M:%S', time.gmtime(t[i])) + 'Z', lat=float(r.uniform(*lat)), lon=float(r.uniform(*lon)),
               mag=float(m[i]), mtype='ml') for i in range(n)]
    return dict(source='EMSC', endtime=time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(simdi)), mc_bolge=2.2, bounds=KAPSAM, rapor=dict(tam=True), events=ev)


def cc(n45, simdi, lat, lon, tur='mb', kucuk=0, yay=0.6, seed=5):
    r = np.random.default_rng(seed)
    m = list(np.round(4.5 + r.exponential(1 / math.log(10), n45), 1)) + list(np.round(r.uniform(3.6, 4.3, kucuk), 1))
    f = [dict(properties=dict(mag=float(x), magType=tur, net='us', time=int((simdi - r.uniform(1, 360) * 86400) * 1000)),
              geometry=dict(coordinates=[lon + float(r.uniform(-yay, yay)), lat + float(r.uniform(-yay, yay)), 20])) for x in m]
    return dict(count=len(f), countTum=len(f), features=f)


SIMDI = time.time()


def g(lat, lon, R=100, yuv=True, n45=20, tur='mb', depo=None, trk=None, kucuk=0, yay=0.6):
    return dict(mod='model', lat=lat, lon=lon, R=R, yuvarla=yuv, simdi=SIMDI, trKatalog=trk or tr_katalog(SIMDI),
                cc=cc(n45, SIMDI, round(lat, 1), round(lon, 1), tur, kucuk, yay), depo=depo or {})


def test_f2_1_apa_tablo_yapisi(tmp_path):
    o = kos(g(41.0123, 28.9876), str(tmp_path))
    h = o['tr']['html']
    assert o['kaynak'].startswith('EMSC') and o['kat'] == 'tam'
    assert 'border-top:1px solid #000' in h and 'border-bottom:1px solid #000' in h
    assert not re.search(r'border-(left|right)|border:\s*1px', h)
    assert '<b>Tablo 1</b>' in h and '<i>Konut Çevresi Deprem Etkinliği Analizi: 100 km Yarıçap, Son 365 Gün</i>' in h
    assert '<i>Not.</i>' in h and o['tr']['duz'].startswith('Tablo 1\n')


def test_f2_2_not_zorunlu_alanlar(tmp_path):
    n = kos(g(41.0123, 28.9876), str(tmp_path))['tr']['not']
    for k in ('EMSC SeismicPortal FDSN', 'katalog güncellemesi', 'son 365 gün', "0,1°'ye yuvarlanmış", 'R = 100 km', 'Mc = ', 'N = ',
              'karşılaştırılamaz', 'Deprem tahmini veya bina güvenliği değerlendirmesi değildir', 'https://doi.org/10.5281/zenodo.24947010',
              'Kümelenme giderilmemiştir', '%95 aralık yalnız sayım'):
        assert k in n, k


def test_f2_3_kuresel_mb_ve_r500(tmp_path):
    o = kos(g(43.06, 141.35, n45=20, tur='mb'), str(tmp_path))
    assert o['kaynak'].startswith('USGS') and o['mb'] and 'olduğundan düşük çıkmış olabilir' in o['tr']['not']
    assert 'Türkiye içindeki sonuçlar' in o['tr']['not'] and 'underestimated' in o['en']['not']
    o5 = kos(g(41.01, 28.98, R=500, n45=30, yay=3.0), str(tmp_path))
    assert '25 kat' in o5['tr']['not'] and 'EMSC, Mc 2,2, ML' in o5['tr']['not'] and '500 km' in o5['tr']['html']
    assert any('maxradiuskm=500' in u for u in o5['urls'])


@pytest.mark.parametrize('n45', [0, 3, 9])
def test_f2_4_n10_alti_yuzde_yok(tmp_path, n45):
    o = kos(g(43.06, 141.35, n45=n45, kucuk=3), str(tmp_path))
    assert o['kat'] == 'yetersiz'
    for dil in ('tr', 'en'):
        assert not YUZDE.search(o[dil]['duz']) and not YUZDE.search(o[dil]['html'])
    assert 'Veri yetersiz' in o['tr']['duz'] and o['sekil']['p'] is None


def test_f2_5_kesin_koordinat_sizmaz(tmp_path):
    o = kos(g(41.0123, 28.9876, depo={'eqliveP30R': '100'}), str(tmp_path))
    assert o['merkez'] == [41.0, 29.0]
    hepsi = json.dumps([o['tr'], o['en'], o['csv'], o['ad'], o['depo']], ensure_ascii=False)
    for k in ('41.0123', '41,0123', '28.9876', '28,9876', '41.01', '41,01', '28.99', '28,99'):
        assert k not in hepsi, k
    assert '41,0° K, 29,0° D' in o['tr']['duz'] and '41.0° N, 29.0° E' in o['en']['duz']
    assert not re.search(r'\d{2}\.\d', o['ad'])
    o2 = kos(g(41.0123, 28.9876, yuv=False), str(tmp_path))
    assert o2['merkez'] == [41.0123, 28.9876] and 'kesin (yuvarlanmamış) merkez' in o2['tr']['not']


def test_f2_6_d12_yuzde_esigi(tmp_path):
    # N < 100: yalnız b ± σ ve Δλ₇
    o = kos(g(43.06, 141.35, n45=40, tur='mww'), str(tmp_path))
    satir = dict(o['tr']['satirlar'])
    bY = satir.get('Yerel b (Aki–Utsu MLE) ile karşılaştırma', '')
    assert 'b = ' in bY and 'Δλ₇' in bY and 'değişim' not in bY and 'duyarlılık bilgisidir' not in o['tr']['not']
    assert 'değişim' not in satir['P30 (b = 1)']
    # N ≥ 100 (Türkiye yolu, EMSC): yüzde değişim + Not. uyarısı
    o2 = kos(g(39.0, 35.0), str(tmp_path))
    bY2 = dict(o2['tr']['satirlar'])['Yerel b (Aki–Utsu MLE) ile karşılaştırma']
    assert o2['n'] >= 100 and 'değişim: b ' in bY2 and 'λ₇ ' in bY2 and 'duyarlılık bilgisidir' in o2['tr']['not']
    assert 'değişim' not in dict(o2['tr']['satirlar'])['P30 (b = 1)']


def test_f2_7_d13_donus_araligi(tmp_path):
    base = dict(kat='tam', mags=list(np.round(2.2 + np.random.default_rng(1).exponential(0.43, 150), 1)))
    def d(lam7):
        m = dict(base, r=dict(mc=2.2, n=150, lam7=lam7))
        return kos(dict(mod='duyar', m=m, trKatalog={}, cc={'count': 0, 'features': []}), str(tmp_path))['d']['yerel']['yuzde']
    assert d(1e-3)['donus'] is not None          # 1/λ₇ = 1000 yıl
    assert d(1e-5)['donus'] is None              # 1/λ₇ = 100 000 yıl → "—"
    assert d(5.0)['donus'] is None               # 1/λ₇ = 0,2 yıl → "—"


def test_f2_8_jfif_ve_sekil(tmp_path):
    u = [0xFF, 0xD8, 0xFF, 0xE0, 0, 16, 0x4A, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]
    out = kos(dict(mod='jfif', u=u, trKatalog={}, cc={'count': 0, 'features': []}), str(tmp_path))['u']
    assert out[13] == 1 and out[14] * 256 + out[15] == 300 and out[16] * 256 + out[17] == 300
    s = kos(g(39.0, 35.0), str(tmp_path))['sekil']
    cum = [b['cum'] for b in s['bins']]
    assert cum == sorted(cum, reverse=True) and s['gr']['M0'] == s['mc'] and s['p']['alt'] <= s['p']['nokta'] <= s['p']['ust']


def test_f2_9_ingilizce_ve_yasak_ifadeler(tmp_path):
    o = kos(g(39.0, 35.0), str(tmp_path))
    assert o['en']['duz'].startswith('Table 1\n') and '<i>Note.</i>' in o['en']['html'] and re.search(r'\d\.\d', o['en']['duz'])
    s = open(HTML, encoding='utf-8').read()
    blok = s[s.index('/* P30-DISA-BASLA'):s.index('/* P30-DISA-BITIR */')]
    for y in ('Home Seismic Hazard', 'Tehlike Analizi', 'Hazard Analysis', 'AFAD', 'TDTH', 'olacak', 'bekleniyor'):
        assert y not in blok, y
    assert 'Konut Çevresi Deprem Etkinliği Analizi' in blok and 'Home Seismic Activity Analysis' in blok


def test_f2_10_aralik_kademesinde_tek_deger_yok(tmp_path):
    o = kos(g(43.06, 141.35, n45=20), str(tmp_path))
    assert o['kat'] == 'aralik'
    satir = dict(o['tr']['satirlar'])
    assert satir['P30 (b = 1)'].startswith('%95 GA [') and satir['Yıllık oran λ₇ (M ≥ 7), yıl⁻¹'].startswith('%95 GA [')
    assert 'b duyarlılığı (b = 0,9 / 1,0 / 1,1)' not in satir and 'Mc ± 0,2 duyarlılığı' not in satir
    assert o['sekil']['p']['nokta'] is None and o['sekil']['p']['b09'] is None
