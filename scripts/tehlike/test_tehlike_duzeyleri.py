# -*- coding: utf-8 -*-
"""T3 (2026-12-13): deprem tehlike düzeyleri paneli — matematik, TR/EN metin ve 'EQ-Live hesaplamaz' denetimi.
JS bloğu (TEHLIKE-DUZEY) node vm içinde çalıştırılır; Python ile bağımsız Poisson hesabı karşılaştırılır."""
import json
import math
import os
import shutil
import subprocess

import pytest

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HTML = os.path.join(KOK, 'index.html')
S = open(HTML, encoding='utf-8').read()
BLOK = S[S.index('/* TEHLIKE-DUZEY-BASLA'):S.index('/* TEHLIKE-DUZEY-BITIR */')]
NOMINAL = [(0.01, 4975), (0.02, 2475), (0.05, 975), (0.10, 475), (0.20, 224), (0.50, 72)]

JS = r"""
const fs = require('fs'), vm = require('vm'); const s = fs.readFileSync(process.argv[1], 'utf8');
const a = s.indexOf('/* TEHLIKE-DUZEY-BASLA'), b = s.indexOf('/* TEHLIKE-DUZEY-BITIR */');
const ctx = { Math, Number, JSON, console, document: { documentElement: { lang: 'tr' }, getElementById: () => null } }; vm.createContext(ctx);
vm.runInContext(s.slice(a, b) + '\nglobalThis.__T = TEHLIKE;', ctx);
const T = ctx.__T, ts = [1, 10, 30, 50, 100, 475, 500];
process.stdout.write(JSON.stringify({ D: T.DUZEYLER, DD4: T.DD4, P: T.DUZEYLER.map(d => ts.map(t => T.olasilik(d, t))), ts, M: T.METIN }));
"""


@pytest.fixture(scope='module')
def J():
    if not shutil.which('node'):
        pytest.skip('node yok')
    return json.loads(subprocess.check_output(['node', '-e', JS, HTML], text=True))


def test_alti_duzey_ve_donus_periyodu_poisson_ile_tutarli(J):
    assert [(d['p50'], d['tr']) for d in J['D']] == NOMINAL
    for p, tr in NOMINAL:   # T_R = −50/ln(1−p); gösterim yuvarlanmış (±1 yıl)
        assert abs(-50 / math.log(1 - p) - tr) < 1.0, (p, tr)


def test_referans_sure_degisince_olasilik_poisson(J):
    for d, satir in zip(J['D'], J['P']):
        for t, v in zip(J['ts'], satir):
            beklenen = d['p50'] if t == 50 else 1 - math.exp(-t / d['tr'])
            assert abs(v - beklenen) < 1e-15, (d, t)
    i475 = [d['tr'] for d in J['D']].index(475)
    assert abs(J['P'][i475][J['ts'].index(30)] - 0.06123) < 1e-4    # 475 yıl, 30 yıl → %6,1
    assert abs(J['P'][i475][J['ts'].index(100)] - 0.18986) < 1e-4   # 475 yıl, 100 yıl → %19,0


def test_dd4_yaklasik_43_ve_aciklama(J):
    assert J['DD4'] == {'p50': 0.68, 'tr': 43, 'dd': 'DD-4', 'yaklasik': True}
    assert abs(-50 / math.log(1 - 0.68) - 43.9) < 0.05 and abs(-30 / math.log(0.5) - 43.3) < 0.05
    assert '≈ 43 yıl (TBDY 2018)' in J['M']['tr']['dd4'] and 'yaklaşık ve yuvarlanmıştır' in J['M']['tr']['dd4']
    assert '43.9' in J['M']['en']['dd4'] and 'approximate and rounded' in J['M']['en']['dd4']


def test_yalniz_kaynagin_sundugu_duzey_etkin(J):
    etkin = [d['tr'] for d in J['D'] if d.get('katman')]
    assert etkin == [475]   # AFAD TSTH_PGA_475 ve ESHM20 yalnız 50 yılda %10 sunuyor
    assert 'pasif' in BLOK and "M.yok" in BLOK


def test_tr_en_metinleri_tam_ve_yasak_ifade_yok(J):
    tr, en = J['M']['tr'], J['M']['en']
    assert set(tr) == set(en)
    assert 'hesaplamaz' in tr['aciklama'] and 'does not compute PGA/SA' in en['aciklama']
    assert 'oluşma olasılığı değildir' in tr['aciklama'] and 'not the probability that an earthquake' in en['aciklama']
    assert 'evrensel ya da zorunlu bir sınıflama değildir' in tr['alt'] and 'not a universal or mandatory' in en['alt']
    for m in (json.dumps(tr, ensure_ascii=False), json.dumps(en)):
        for yasak in ('olacak.', 'bekleniyor', 'her 475 yılda', 'every 475 years', 'will occur', 'predicted'):
            assert yasak not in m


def test_eqlive_pga_hesaplamaz():
    """Blokta yer hareketi modeli, ivme hesabı ya da HAZARD_URL kullanımı yok."""
    for yasak in ('GMPE', 'gmpe', 'HAZARD_URL', 'hazard_grid', 'pgaHesap', 'Math.log10(pga'):
        assert yasak not in BLOK
