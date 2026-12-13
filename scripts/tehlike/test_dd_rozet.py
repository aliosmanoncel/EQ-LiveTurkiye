# -*- coding: utf-8 -*-
"""T4 (2026-12-13): TBDY 2018 DD rozeti — yalnız Türkiye içinde ve komşu ülke sınırından ≥ 5 km + seçim belirsizliği uzakta.
JS bloğu (DD-ROZET) node vm içinde Natural Earth çıkarımıyla çalıştırılır."""
import hashlib
import json
import math
import os
import shutil
import subprocess

import pytest

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HTML = os.path.join(KOK, 'index.html')
GJ = os.path.join(KOK, 'data', 'sinirlar', 'turkiye_komsular_ne10m.geojson')
NOKTALAR = {
    'istanbul': (41.015, 28.979), 'ankara': (39.925, 32.837), 'van': (38.501, 43.373), 'edirne': (41.677, 26.556),
    'kilis': (36.716, 37.115), 'sarp_kapi': (41.5155, 41.549), 'sarp_tr': (41.505, 41.545), 'svilengrad_bg': (41.766, 26.199),
    'halep_sy': (36.2, 37.15), 'lefkosa_cyn': (35.19, 33.36), 'karadeniz': (42.5, 34.0), 'rodos_gr': (36.43, 28.22),
    'gokceada': (40.16, 25.84), 'bozcaada': (39.835, 26.07), 'marmara_denizi': (40.75, 28.2), 'kas': (36.2, 29.64),
    'izmir': (38.43, 27.14), 'edirne_trakya_ic': (41.25, 27.0)}
JS = r"""
const fs = require('fs'), vm = require('vm'); const s = fs.readFileSync(process.argv[1], 'utf8');
const a = s.indexOf('/* DD-ROZET-BASLA'), b = s.indexOf('/* DD-ROZET-BITIR */');
const ctx = { Math, Number, JSON, console, Infinity, Object, fetch: null, setInterval: () => 0, window: {}, document: { readyState: 'complete', documentElement: { lang: 'tr' } } };
vm.createContext(ctx); vm.runInContext(s.slice(a, b) + '\nglobalThis.__D = DD_ROZET;', ctx);
const D = ctx.__D; D.ayarla(JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))); const N = JSON.parse(process.argv[3]); const out = { u: {}, k: {}, kara: {} };
for (const z of [6, 8, 10, 12]) out.u['z' + z] = D.dokunmaKm(40, z);
for (const acc of [50, 2000]) out.u['gps' + acc] = D.gpsKm(acc);
out.u.gpsNaN = D.gpsKm(NaN); out.u.gpsNeg = D.gpsKm(-1); out.belirsizYok = D.karar(39.9, 32.8, NaN);
for (const [ad, [lat, lon]] of Object.entries(N)) { out.k[ad] = {};
  for (const z of [6, 8, 10, 12]) out.k[ad]['z' + z] = D.karar(lat, lon, D.dokunmaKm(lat, z));
  for (const acc of [50, 2000]) out.k[ad]['gps' + acc] = D.karar(lat, lon, D.gpsKm(acc)); out.kara[ad] = D.turkiyeKara(lat, lon); }

process.stdout.write(JSON.stringify(out));
"""


@pytest.fixture(scope='module')
def R():
    if not shutil.which('node'):
        pytest.skip('node yok')
    return json.loads(subprocess.check_output(['node', '-e', JS, HTML, GJ, json.dumps(NOKTALAR)], text=True))


def test_sinir_verisi_kaynak_ve_kapsam():
    d = json.load(open(GJ, encoding='utf-8'))
    assert sorted(f['properties']['adm0_a3'] for f in d['features']) == sorted(
        ['TUR', 'GRC', 'BGR', 'GEO', 'ARM', 'AZE', 'IRN', 'IRQ', 'SYR', 'CYP', 'CYN'])
    assert hashlib.sha256(open(GJ, 'rb').read()).hexdigest().startswith('e0ca905f1b16b171')
    k = open(os.path.join(KOK, 'data', 'sinirlar', 'KAYNAK.md'), encoding='utf-8').read()
    assert 'Natural Earth' in k and 'Kamu malı' in k and 'e0ca905f1b16b171' in k


def test_belirsizlik_formulleri(R):
    for z, km in ((6, 37.47), (8, 9.37), (10, 2.34), (12, 0.586)):   # 20 px × 156543,03·cos40° / 2^z
        assert abs(R['u']['z%d' % z] - 20 * 156543.03392 * math.cos(math.radians(40)) / 2 ** z / 1000) < 1e-9
        assert abs(R['u']['z%d' % z] - km) < 0.01
    assert R['u']['gps50'] == 0.05 and R['u']['gps2000'] == 2.0   # GPS: yalnız coords.accuracy (ülke kararı ham GPS konumuyla)
    assert R['u']['gpsNaN'] is None and R['u']['gpsNeg'] is None   # doğruluk yok/geçersiz → NaN → rozet yok
    assert R['belirsizYok'] == {'rozet': False, 'neden': 'belirsizlik-bilinmiyor'}


@pytest.mark.parametrize('ad', ['istanbul', 'ankara', 'van'])
def test_ic_noktalar_her_kosulda_rozetli(R, ad):
    for k, v in R['k'][ad].items():
        assert v['rozet'] and v['ulke'] == 'TUR' and v['komsuKm'] >= v['esikKm'], (ad, k, v)


@pytest.mark.parametrize('ad', ['edirne', 'kilis', 'sarp_tr'])
def test_sinir_kentleri_kaba_secimde_rozetsiz(R, ad):
    r = R['k'][ad]
    assert all(v['ulke'] == 'TUR' for v in r.values())
    assert r['z6']['neden'] == 'sinira-yakin' and r['z8']['neden'] == 'sinira-yakin'   # 37 / 9,4 km belirsizlik
    for v in r.values():   # rozet ancak eşik gerçekten aşıldığında; eşik hiçbir zaman 5 km'nin altında değil
        assert v['rozet'] == (v['komsuKm'] >= v['esikKm']) and v['esikKm'] >= 5


def test_sinir_kentleri_esik_degerleri(R):
    k = R['k']
    assert 6.5 < k['edirne']['z12']['komsuKm'] < 6.8 and 7.2 < k['kilis']['z12']['komsuKm'] < 7.4   # NE 1:10m ile
    assert k['edirne']['z12']['rozet'] and k['kilis']['z12']['rozet']        # 5 + 0,6 km eşiği aşılıyor
    assert not k['edirne']['z10']['rozet'] and not k['kilis']['z10']['rozet']  # 5 + 2,3 km eşiği aşılmıyor
    assert not k['edirne']['gps2000']['rozet'] and k['edirne']['gps50']['rozet']


@pytest.mark.parametrize('ad,kod', [('sarp_kapi', 'GEO'), ('svilengrad_bg', 'BGR'), ('halep_sy', 'SYR'), ('lefkosa_cyn', 'CYN'), ('rodos_gr', 'GRC')])
def test_baska_ulkede_rozet_yok(R, ad, kod):
    for v in R['k'][ad].values():
        assert not v['rozet'] and v['neden'] == 'baska-ulke' and v['ulke'] == kod


def test_denizde_rozet_yok(R):
    for v in R['k']['karadeniz'].values():
        assert not v['rozet'] and v['neden'] == 'deniz-ya-da-kapsam-disi'


def test_kiyi_uzakligi_esige_girmez(R):
    """İstanbul kıyıdadır; kıyı uzaklığı kullanılsaydı rozet bastırılırdı. Yalnız komşu ülke sınırı sayılır."""
    assert R['k']['istanbul']['z12']['komsuKm'] > 100


def test_blok_hesaplama_motoruna_dokunmaz():
    s = open(HTML, encoding='utf-8').read()
    blok = s[s.index('/* DD-ROZET-BASLA'):s.index('/* DD-ROZET-BITIR */')]
    for yasak in ('computeBvalue', 'pLam', 'lam7', 'grPois', 'GMPE', 'HAZARD_URL', 'regionCircleCenter =', 'regionCircleCenter='):
        assert yasak not in blok


@pytest.mark.parametrize('ad', ['gokceada', 'bozcaada'])
def test_adalarda_dd_yok_ama_turkiye_karasi(R, ad):
    """Karar 2026-12-13: DD yalnız ana karada; Türk adaları Türkiye kara alanıdır (AFAD bağlantısı için)."""
    assert R['kara'][ad] == {'durum': 'TUR', 'kara': True}
    for k, v in R['k'][ad].items():
        assert not v['rozet'] and v['neden'] == 'ada', (ad, k, v)


def test_denizde_dd_ve_afad_yok(R):
    for ad in ('marmara_denizi', 'karadeniz'):
        assert R['kara'][ad] == {'durum': 'DENIZ', 'kara': False}
        assert all(not v['rozet'] for v in R['k'][ad].values())


def test_afad_karari_dd_den_bagimsiz(R):
    """Sınıra yakın olduğu için DD gizlenen Türkiye noktasında AFAD bağlantısı açık kalır; yabancı noktada kapanır."""
    assert R['k']['edirne']['z8']['neden'] == 'sinira-yakin' and R['kara']['edirne']['kara'] is True
    assert R['kara']['svilengrad_bg'] == {'durum': 'YABANCI', 'kara': False, 'ulke': 'BGR'}
    assert R['kara']['halep_sy']['kara'] is False


@pytest.mark.parametrize('ad', ['kas', 'izmir', 'edirne_trakya_ic'])
def test_ana_kara_kiyi_ve_trakya_rozetli(R, ad):
    """Ana karadaki kıyı ve Trakya noktaları: DD gösterilir (kara sınırına uzaklık eşiği aşılıyorsa)."""
    v = R['k'][ad]['z12']
    assert v['rozet'] and v['neden'] == 'turkiye-ic', (ad, v)
