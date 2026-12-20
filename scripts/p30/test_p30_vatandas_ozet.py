# -*- coding: utf-8 -*-
"""Rapor 14, Faz F3 (2026-12-20): Konut Çevresi Deprem Etkinliği Özeti (tek sayfa; PNG/JPEG A4 300 dpi, yazdır/PDF).

F3-1  "Etkinlik ≠ bina riski" uyarısı her durumda ve ilk kutuda (TR, EN).
F3-2  Türkiye karasında 3 soru: TBDY 2018 zemin sınıfı (ZA–ZF), deprem yönetmeliği, 6306 sayılı Kanun; başlıkta İmar Müdürlüğü.
F3-3  Türkiye dışında genel 3 soru: 6306, TBDY, İmar Müdürlüğü, AFAD geçmez; kurum adı verilmez.
F3-4  N < 10 → yüzde yok; 10–49 → yalnız aralık ("arasında"); ≥ 50 → yaklaşık değer + aralık.
F3-5  Yuvarlama açık: kesin koordinat yazdırma HTML'inde ve içerikte yok; kapalıysa "kesin konum" ibaresi.
F3-6  Yazdırma HTML'i tek sayfa A4 (@page size:A4); "resmî belge değildir" ve DOI altbilgide.
F3-7  Yasak ifadeler (tehlike analizi, bina güvenli, risk düşük) blokta yok; mevcut P30 bloğu (R1) değişmedi.
"""
import json
import os
import re
import shutil
import subprocess
import sys

import pytest

BURADA = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BURADA)
from test_p30_disa import HTML, KOSUM, g  # noqa: E402

pytestmark = pytest.mark.skipif(shutil.which('node') is None, reason='node yok')
YUZDE = re.compile(r'%\s?\d|\d\s?%')


def oz(tmp, *a, **k):
    x = g(*a, **k)
    x['mod'] = 'ozet'
    y = os.path.join(tmp, 'g.json')
    json.dump(x, open(y, 'w'))
    return json.loads(subprocess.check_output(['node', KOSUM, HTML, y], text=True, timeout=120))


def metin(ic):
    return ' '.join([ic['baslik'], ic['uyari'], *[a + ' ' + b for a, b in ic['satirlar']], *ic['anlam'], ic['soruBaslik'], *ic['sorular'], ic['altbilgi']])


def test_f3_1_uyari_her_durumda(tmp_path):
    for args in [(41.0123, 28.9876), (43.06, 141.35)]:
        o = oz(str(tmp_path), *args)
        assert 'bina riski için zemin etüdü ve yapısal inceleme gerekir' in o['tr']['uyari'] and 'Deprem tahmini değildir' in o['tr']['uyari']
        assert 'structural inspection' in o['en']['uyari']
        assert o['html'].index('class="uyari"') < o['html'].index('<table')


def test_f3_2_turkiye_sorulari(tmp_path):
    o = oz(str(tmp_path), 39.0, 35.0)
    assert o['turkiye'] and len(o['tr']['sorular']) == 3 and 'İmar Müdürlüğüne' in o['tr']['soruBaslik']
    s = ' '.join(o['tr']['sorular'])
    assert 'ZA–ZF' in s and 'Türkiye Bina Deprem Yönetmeliği 2018' in s and 'deprem yönetmeliğine' in s and '6306 sayılı Kanun' in s
    assert 'Law No. 6306' in ' '.join(o['en']['sorular'])


def test_f3_3_turkiye_disi_genel_sorular(tmp_path):
    o = oz(str(tmp_path), 43.06, 141.35)
    assert not o['turkiye'] and len(o['tr']['sorular']) == 3 and 'Yerel yapı otoritesine' in o['tr']['soruBaslik']
    t = metin(o['tr']) + metin(o['en'])
    for y in ('6306', 'TBDY', 'Türkiye Bina Deprem', 'İmar Müdürlüğü', 'AFAD', 'zoning office'):
        assert y not in t, y


@pytest.mark.parametrize('n45,kat', [(3, 'yetersiz'), (20, 'aralik')])
def test_f3_4_kademeler(tmp_path, n45, kat):
    o = oz(str(tmp_path), 43.06, 141.35, n45=n45, kucuk=3)
    assert o['kat'] == kat
    sonuc = dict(o['tr']['satirlar'])['Sonuç (P30)']
    if kat == 'yetersiz':
        assert 'Veri yetersiz' in sonuc and not YUZDE.search(metin(o['tr'])) and not YUZDE.search(metin(o['en']))
    else:
        assert 'arasında' in sonuc and 'tek bir değer verilmez' in sonuc and 'yaklaşık' not in sonuc


def test_f3_4_yeterli_yaklasik_deger(tmp_path):
    o = oz(str(tmp_path), 41.0123, 28.9876)
    assert o['kat'] == 'tam' and dict(o['tr']['satirlar'])['Sonuç (P30)'].startswith('yaklaşık %')


def test_f3_5_kesin_koordinat_yok(tmp_path):
    o = oz(str(tmp_path), 41.0123, 28.9876)
    hepsi = json.dumps([o['tr'], o['en'], o['html'], o['depo']], ensure_ascii=False)
    for k in ('41.0123', '41,0123', '28.9876', '28,9876', '41,01', '41.01', '28,99', '28.99'):
        assert k not in hepsi, k
    assert "41,0° K, 29,0° D (0,1°'ye yuvarlanmış)" in hepsi
    o2 = oz(str(tmp_path), 41.0123, 28.9876, yuv=False)
    assert '(kesin konum)' in dict(o2['tr']['satirlar'])['Konum']


def test_f3_6_yazdirma_a4_ve_altbilgi(tmp_path):
    h = oz(str(tmp_path), 41.0123, 28.9876)['html']
    assert '@page{size:A4' in h and 'Resmî bir belge değildir' in h and 'https://doi.org/10.5281/zenodo.24947010' in h
    assert h.count('<li>') == 3


def test_f3_7_yasak_ifadeler_ve_r1():
    s = open(HTML, encoding='utf-8').read()
    blok = s[s.index('/* P30-VATANDAS-BASLA'):s.index('/* P30-VATANDAS-BITIR */')]
    for y in ('Tehlike Analizi', 'Hazard Analysis', 'Home Seismic Hazard', 'bina güvenli', 'risk düşük', 'güvenlidir', 'olacak', 'bekleniyor', 'AFAD'):
        assert y not in blok, y
    assert 'Konut Çevresi Deprem Etkinliği Özeti' in blok and 'Home Seismic Activity Summary' in blok


def test_f3_8_ulke_karari_kesin_noktayla(tmp_path):
    """Yuvarlanmış merkez denize düşse de (ör. İstanbul 41,0° K 29,0° D) Türkiye soruları kesin noktaya göre seçilir."""
    x = g(41.0123, 28.9876)
    x.update(mod='ozet', karaKesin=[41.0123, 28.9876])
    y = os.path.join(str(tmp_path), 'g.json')
    json.dump(x, open(y, 'w'))
    o = json.loads(subprocess.check_output(['node', KOSUM, HTML, y], text=True, timeout=120))
    assert o['turkiye'] and '6306 sayılı Kanun' in ' '.join(o['tr']['sorular'])
    assert '41,0123' not in json.dumps(o, ensure_ascii=False) and '41.0123' not in json.dumps([o['tr'], o['en'], o['html']])
