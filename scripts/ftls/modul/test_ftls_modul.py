# -*- coding: utf-8 -*-
"""FTLS deneysel modülü: şema, değişmezler, yalıtım ve yeniden üretilebilirlik testleri."""
import json
import os
import sys

import pytest

BURADA = os.path.dirname(os.path.abspath(__file__))
KOK = os.path.dirname(os.path.dirname(os.path.dirname(BURADA)))
sys.path.insert(0, BURADA)
SONUC = os.path.join(KOK, 'data', 'ftls', 'ftls_sonuclar.json')
SAYFA = os.path.join(KOK, 'lab', 'ftls', 'index.html')
URETILEMEDI = {'UYGULANAMAZ', 'BEKLENİYOR', 'VERİ YETERSİZ'}
SINIFLAR = {'KIRMIZI', 'TURUNCU', 'SARI', 'YEŞİL'}


@pytest.fixture(scope='module')
def D():
    return json.load(open(SONUC, encoding='utf-8'))


def test_uyari_ve_durum(D):
    assert D['durum'] == 'deneysel araştırma'
    assert 'DEĞİLDİR' in D['uyari'] and 'tahmin' in D['uyari']


def test_iki_kaynak_ayri(D):
    assert set(D['kaynaklar']) == {'EMSC', 'USGS'}
    assert D['kaynaklar']['EMSC']['meta']['tur'] == 'bölgesel' and D['kaynaklar']['USGS']['meta']['tur'] == 'küresel'


@pytest.mark.parametrize('k', ['EMSC', 'USGS'])
def test_performans_tutarli(D, k):
    K = D['kaynaklar'][k]
    if K.get('durum') == 'VERİ YOK':
        pytest.skip('USGS anlık görüntüsü yok')
    P, ol = K['performans'], K['olaylar']
    assert P['olay'] == len(ol) == 37
    assert sum(P['durumlar'].values()) == 37
    assert set(P['durumlar']) <= URETILEMEDI | SINIFLAR
    assert P['durum_uretilen'] == sum(1 for o in ol if o['durum'] not in URETILEMEDI)
    kk = P['karisiklik']
    assert sum(kk.values()) == P['durum_uretilen']
    assert P['gercek_oncu'] == sum(1 for o in ol if o['gercek'] == 'öncü')
    for o in ol:  # sorunlu durumların gerekçesi her zaman yazılı
        if o['durum'] in URETILEMEDI:
            assert o['neden_aciklama']
        assert len(o['erken_artci_50km']) == 4


def test_arsiv_korunuyor(D):
    A = D['arsiv_testleri']
    assert A['rapor'].endswith('ftls_turkiye_katalog_testi.md') and os.path.exists(os.path.join(KOK, A['rapor']))
    assert len(A['duyarlilik']) == 18 and 'yanlış alarm' in A['ozet']


def test_yalitim_listesi(D):
    assert any('GK74' in x for x in D['etkilenmeyen']) and any('P30' in x for x in D['etkilenmeyen'])


def test_emsc_yeniden_uretilebilir(D):
    import ftls_modul as M
    import turkiye_test as T
    ev, meta = M.emsc_katalog()
    K = M.calistir_kaynak(ev, meta, T.gcmt())
    eski = D['kaynaklar']['EMSC']
    assert K['mc_genel'] == eski['mc_genel'] == 3.2
    assert [o['durum'] for o in K['olaylar']] == [o['durum'] for o in eski['olaylar']]
    assert K['meta']['sha256'] == eski['meta']['sha256']


def test_sayfa_operasyonel_renk_kullanmaz():
    s = open(SAYFA, encoding='utf-8').read()
    assert 'deneysel' in s and 'uyarı değildir' in s
    for renk in ('#ef4444', '#22c55e', '#eab308', '#f97316', '#dc2626'):  # trafik ışığı renkleri
        assert renk not in s.lower()


def test_gk74_degismedi():
    sys.path.insert(0, os.path.join(KOK, 'scripts'))
    from decluster_gk74 import gk_window
    t, d = gk_window(7.0)
    assert abs(t - 10 ** (0.032 * 7 + 2.7389)) < 1e-9 and abs(d - 10 ** (0.1238 * 7 + 0.983)) < 1e-9


USGS = os.path.join(KOK, 'data', 'ftls', 'usgs_turkiye_ftls.csv.gz')


def test_usgs_sabit_veriyle_yeniden_uretilebilir(D):
    """USGS kolu ağ kullanmadan, depodaki sabit anlık görüntüden birebir yeniden üretilir."""
    import ftls_modul as M
    import turkiye_test as T
    assert os.path.exists(USGS), 'sabit USGS anlık görüntüsü depoda olmalı'
    ev, meta = M.usgs_katalog(USGS)
    K = M.calistir_kaynak(ev, meta, T.gcmt())
    eski = D['kaynaklar']['USGS']
    assert K['meta']['sha256'] == eski['meta']['sha256']
    assert K['mc_genel'] == eski['mc_genel']
    assert [o['durum'] for o in K['olaylar']] == [o['durum'] for o in eski['olaylar']]
    assert K['performans'] == eski['performans']
    m = json.load(open(USGS.replace('.csv.gz', '.meta.json'), encoding='utf-8'))
    assert m['sha256'] == eski['meta']['sha256'] and m['eksik_parca'] == []


def test_hesap_ag_kullanmaz():
    """Sonuç üreticisi ve testler ağ modülü içe aktarmaz; ağ yalnız usgs_katalog.py'de (aylık/elle)."""
    for f in ('ftls_modul.py', os.path.join('..', 'turkiye', 'turkiye_test.py'), os.path.join('..', 'ftls_asama1.py')):
        s = open(os.path.join(BURADA, f), encoding='utf-8').read()
        for yasak in ('urllib', 'requests', 'http.client', 'socket'):
            assert f'import {yasak}' not in s and f'from {yasak}' not in s, (f, yasak)
