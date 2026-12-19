# -*- coding: utf-8 -*-
"""P30 küresel yol (2026-12-19, Rapor 13; kararlar D1–D5): Türkiye yolunun sıfır regresyonu ve küresel gösterim kuralları.

R1  P30 bloğu (onaylı tek kanca satırı çıkarılınca) main ile bayt bayt aynı (SHA-256 dondurma).
R2  Türkiye noktalarında panel çıktısı, küresel blok ve kanca hiç yokmuş gibi birebir aynı.
R3  Türkiye noktalarında ComCat'e hiç istek gitmez.
R4  Kutu dışı noktalar küresel yola gider; "şimdilik Türkiye" metni görünmez.
R5  N < 10 → olasılık değeri yok; 10–49 → önce aralık; ≥ 50 → tek değer + aralık.
R6  Eksik çekim ve ağ hatası → değer yok.
R7  Yerel Mc kapısı JS ↔ Python eşit.
R8  mb baskın → ana satırda vurgulu rozet + uzman bölümünde uzun uyarı; Mw baskın → uyarı yok.
R9  Küresel yolda AFAD bağlantısı yok.
R11 window.eqP30 API'si değişmedi; window.eqP30Kuresel var.
"""
import hashlib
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
sys.path.insert(0, BURADA)
import p30_ref as P  # noqa: E402

HTML = os.path.join(KOK, 'index.html')
KOSUM = os.path.join(BURADA, 'p30_kuresel_kosum.js')
S = open(HTML, encoding='utf-8').read()
P30_MAIN_SHA256 = '0969b19fd43727d4da7f7a2c312a5312f6288427b8cc7cba028ca38adcf1dc02'   # main bc979dad, 2026-12-19
KANCA_RE = re.compile(r"^.*// KURESEL-KANCA.*\n", re.M)
KAPSAM = dict(minlat=33.0, maxlat=44.0, minlon=23.5, maxlon=47.5)
TR_NOKTALAR = [(41.01, 28.98), (38.42, 27.14), (38.35, 38.31), (37.58, 36.93), (40.84, 31.16), (38.50, 43.40),
               (36.90, 30.70), (41.68, 26.56), (37.57, 43.74), (36.20, 36.16), (40.60, 43.10), (39.93, 32.86)]
SAPPORO = (43.06, 141.35)
node_yok = pytest.mark.skipif(shutil.which('node') is None, reason='node yok')


def p30_blogu(s):
    return s[s.index('/* P30-BASLA'):s.index('/* P30-BITIR */')]


def onceki_surum(s):
    """Kanca satırı ve KURESEL bloğu çıkarılmış hâl = main davranışı."""
    s = KANCA_RE.sub('', s, count=1)
    a, b = s.index('/* KURESEL-P30-BASLA'), s.index('/* KURESEL-P30-BITIR */') + len('/* KURESEL-P30-BITIR */\n')
    return s[:a] + s[b:]


def tr_katalog(simdi):
    rng = np.random.default_rng(7)
    n = 20000
    t = simdi - rng.uniform(0, 364, n) * 86400
    m = np.round(2.0 + rng.exponential(1 / math.log(10), n), 1)
    ev = [dict(time=time.strftime('%Y-%m-%dT%H:%M:%S', time.gmtime(t[i])) + 'Z', lat=float(rng.uniform(34, 43)),
               lon=float(rng.uniform(24.5, 46.5)), mag=float(m[i]), mtype='ml') for i in range(n)]
    return dict(source='EMSC SeismicPortal FDSN (yapay fikstür)', endtime=time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(simdi)),
                mc_bolge=2.2, bounds=KAPSAM, rapor=dict(tam=True), events=ev)


def comcat(simdi, n45, tur='mb', ek_kucuk=0, net='us', seed=1, lat=SAPPORO[0], lon=SAPPORO[1]):
    rng = np.random.default_rng(seed)
    f = []
    mags = list(np.round(4.5 + rng.exponential(1 / math.log(10), n45), 1)) + list(np.round(rng.uniform(3.6, 4.3, ek_kucuk), 1))
    for i, m in enumerate(mags):
        f.append(dict(type='Feature', properties=dict(mag=float(m), magType=tur, net=net, time=int((simdi - rng.uniform(1, 360) * 86400) * 1000)),
                      geometry=dict(type='Point', coordinates=[lon + float(rng.uniform(-0.4, 0.4)), lat + float(rng.uniform(-0.4, 0.4)), 30.0])))
    return dict(count=len(f), features=f)


def kos(senaryo, html_metni=None, tmp=None):
    yol_s = os.path.join(tmp, 'sen.json')
    json.dump(senaryo, open(yol_s, 'w'))
    yol_h = HTML
    if html_metni is not None:
        yol_h = os.path.join(tmp, 'index.html')
        open(yol_h, 'w', encoding='utf-8').write(html_metni)
    return json.loads(subprocess.check_output(['node', KOSUM, yol_h, yol_s], text=True, timeout=120))


def ana(h):
    """Ana gösterim: uzman ve yöntem bölümleri (details) hariç."""
    return re.sub(r'<details>.*?</details>', '', h, flags=re.S)


YUZDE_DEGER = re.compile(r'%\s?\d|<\s?%')


# R1 ─────────────────────────────────────────────────────────────────────────────
def test_r1_p30_blogu_main_ile_ayni():
    blok = p30_blogu(S)
    assert len(KANCA_RE.findall(blok)) == 1, 'tam olarak bir onaylı kanca satırı olmalı'
    assert hashlib.sha256(KANCA_RE.sub('', blok).encode('utf-8')).hexdigest() == P30_MAIN_SHA256


def test_kanca_yalniz_kapsam_disinda():
    satir = KANCA_RE.search(p30_blogu(S)).group(0)
    assert "r.durum === 'KAPSAM DIŞI'" in satir and 'eqP30Kuresel.goster(kutu, lat, lon); return;' in satir


# R2 + R3 ─────────────────────────────────────────────────────────────────────────
@node_yok
def test_r2_r3_turkiye_ciktisi_birebir_ve_comcat_yok(tmp_path):
    sen = dict(noktalar=TR_NOKTALAR, trKatalog=tr_katalog(time.time()), comcat='red')
    yeni = kos(sen, tmp=str(tmp_path))
    eski = kos(sen, html_metni=onceki_surum(S), tmp=str(tmp_path))
    for (lat, lon), y, e in zip(TR_NOKTALAR, yeni, eski):
        assert y['html'] == e['html'], f'Türkiye çıktısı değişti: {lat}, {lon}'
        assert not any('usgs' in u for u in y['urls']), f'Türkiye noktasında ComCat isteği: {lat}, {lon}'
        assert 'Kapsam dışı' not in y['html'] and 'USGS ComCat' not in y['html']


# R4 ─────────────────────────────────────────────────────────────────────────────
@node_yok
def test_r4_kutu_disi_kuresel_yola_gider(tmp_path):
    simdi = time.time()
    noktalar = [SAPPORO, (37.98, 23.73), (22.30, 114.17)]   # Sapporo, Atina (kutu kenarı), Hong Kong
    out = kos(dict(noktalar=noktalar, trKatalog=tr_katalog(simdi), comcat=comcat(simdi, 3)), tmp=str(tmp_path))
    for o in out:
        assert 'USGS ComCat' in o['html'] and 'şimdilik Türkiye' not in o['html']
        assert any('/count?' in u for u in o['urls']) and any('/query?' in u and 'maxradiuskm=100' in u for u in o['urls'])


# R5 ─────────────────────────────────────────────────────────────────────────────
@node_yok
@pytest.mark.parametrize('n45', [0, 3, 9])
def test_r5_n10_alti_deger_yok(tmp_path, n45):
    simdi = time.time()
    h = kos(dict(noktalar=[SAPPORO], trKatalog=tr_katalog(simdi), comcat=comcat(simdi, n45, ek_kucuk=4)), tmp=str(tmp_path))[0]['html']
    assert 'Veri yetersiz' in h and 'p30k-deger' not in h
    assert not YUZDE_DEGER.search(h), 'N < 10 iken hiçbir yüzde (üst sınır dahil) gösterilmemeli'
    assert 'üst sınır' not in h


@node_yok
@pytest.mark.parametrize('n45', [10, 49])
def test_r5_dusuk_once_aralik(tmp_path, n45):
    simdi = time.time()
    h = kos(dict(noktalar=[SAPPORO], trKatalog=tr_katalog(simdi), comcat=comcat(simdi, n45)), tmp=str(tmp_path))[0]['html']
    a = ana(h)
    assert re.search(r'class="p30k-deger"[^>]*>[^<]*–[^<]*<', a), 'ana satırda aralık olmalı'
    assert 'düşük' in a and 'p30-sure' not in a
    assert 'P30 (b = 1, tek değer)' in h          # tek değer yalnız uzman bölümünde


@node_yok
def test_r5_yeterli_tek_deger_ve_sure(tmp_path):
    simdi = time.time()
    h = kos(dict(noktalar=[SAPPORO], trKatalog=tr_katalog(simdi), comcat=comcat(simdi, 150)), tmp=str(tmp_path))[0]['html']
    a = ana(h)
    assert 'yeterli' in a and 'p30-sure' in a
    assert not re.search(r'class="p30k-deger"[^>]*>[^<]*–', a)


@node_yok
def test_r5_sayi_motorla_ayni(tmp_path):
    """Küresel değer, Python referansının MC_TABAN_KURESEL ile aynı çağrısına eşit (motor değişmedi)."""
    simdi = time.time()
    cc = comcat(simdi, 60)
    h = kos(dict(noktalar=[SAPPORO], trKatalog=tr_katalog(simdi), comcat=cc), tmp=str(tmp_path))[0]['html']
    ev = dict(t=np.array([f['properties']['time'] / 1000 for f in cc['features']]),
              lat=np.array([f['geometry']['coordinates'][1] for f in cc['features']]),
              lon=np.array([f['geometry']['coordinates'][0] for f in cc['features']]),
              mag=np.array([f['properties']['mag'] for f in cc['features']]))
    r = P.p30(ev, SAPPORO[0], SAPPORO[1], simdi, P.MC_TABAN_KURESEL)
    assert re.search(rf"N = {r['n']}[;)]", ana(h))


# R6 ─────────────────────────────────────────────────────────────────────────────
@node_yok
def test_r6_eksik_cekim_ve_ag_hatasi(tmp_path):
    simdi = time.time()
    cc = comcat(simdi, 60); cc['count'] += 5
    h = kos(dict(noktalar=[SAPPORO], trKatalog=tr_katalog(simdi), comcat=cc), tmp=str(tmp_path))[0]['html']
    assert 'Veri eksik alındı' in h and 'p30k-deger' not in h and not YUZDE_DEGER.search(ana(h))
    h = kos(dict(noktalar=[SAPPORO], trKatalog=tr_katalog(simdi), comcat='red'), tmp=str(tmp_path))[0]['html']
    assert 'ulaşılamadı' in h and not YUZDE_DEGER.search(h)


# R7 ─────────────────────────────────────────────────────────────────────────────
@node_yok
def test_r7_mc_kapisi_js_python_esit(tmp_path):
    rng = np.random.default_rng(3)
    vakalar = []
    temiz = list(np.round(1.0 + rng.exponential(0.43, 400) + rng.normal(0, 0.15, 400).clip(-0.3, 0), 1))
    vakalar.append((temiz, ['ml'] * 400, ['ci'] * 400))                                    # ABD bölgesel ağı benzeri
    kesme = list(np.round(4.0 + np.floor(rng.exponential(0.43, 300) * 10) / 10, 1))
    vakalar.append((kesme, ['mb'] * 300, ['us'] * 300))                                    # tepe veri tabanında (kesme)
    vakalar.append((temiz[:120], ['mb'] * 60 + ['mww'] * 60, ['us'] * 120))                 # karışık tür, az olay
    vakalar.append(([4.6, 4.9], ['mb', 'mb'], ['us', 'us']))
    js = r"""
    const fs=require('fs'),vm=require('vm');const s=fs.readFileSync(process.argv[1],'utf8');
    const a=s.indexOf('/* P30-BASLA'),b=s.indexOf('/* KURESEL-P30-BITIR */');
    const c={Math,Date,Map,Number,JSON,Promise,String,Array,Object,console};c.window=c;vm.createContext(c);vm.runInContext(s.slice(a,b),c);
    const v=JSON.parse(process.argv[2]);
    process.stdout.write(JSON.stringify(v.map(([m,t,g])=>{const k=c.eqP30Kuresel.mcKapisi(m.map((x,i)=>({mag:x,mt:t[i],net:g[i]})),c.eqP30.mcMaxc);
      return [k.c1,k.c2,k.c3,k.c4,k.c5,k.mcYerel,k.boot,k.gecti];})));"""
    out = json.loads(subprocess.check_output(['node', '-e', js, HTML, json.dumps([[list(map(float, m)), t, g] for m, t, g in vakalar])], text=True))
    for (m, t, g), j in zip(vakalar, out):
        k = P.mc_kapisi(m, t, g)
        assert j == [k['c1'], k['c2'], k['c3'], k['c4'], k['c5'], k['mc_yerel'], list(k['boot']) if k['boot'] else None, k['gecti']]
    assert out[0][-1] is True and out[1][1] is False and out[2][2] is False


# R8 ─────────────────────────────────────────────────────────────────────────────
@node_yok
def test_r8_mb_rozeti_ve_uyari(tmp_path):
    simdi = time.time()
    h = kos(dict(noktalar=[SAPPORO], trKatalog=tr_katalog(simdi), comcat=comcat(simdi, 20, tur='mb')), tmp=str(tmp_path))[0]['html']
    assert re.search(r'p30k-rozet.*mb baskın', ana(h), re.S), 'mb baskınlığı ana satır rozetinde görünmeli'
    assert 'olduğundan düşük çıkmış olabilir' in h and 'olduğundan düşük çıkmış olabilir' not in ana(h)
    h = kos(dict(noktalar=[SAPPORO], trKatalog=tr_katalog(simdi), comcat=comcat(simdi, 20, tur='mww')), tmp=str(tmp_path))[0]['html']
    assert 'mb baskın (' not in h and 'Mw baskın' in ana(h) and 'olduğundan düşük çıkmış olabilir' not in h


# R9 ─────────────────────────────────────────────────────────────────────────────
@node_yok
def test_r9_kuresel_yolda_afad_yok(tmp_path):
    simdi = time.time()
    for n45 in (0, 20, 60):
        h = kos(dict(noktalar=[SAPPORO], trKatalog=tr_katalog(simdi), comcat=comcat(simdi, n45)), tmp=str(tmp_path))[0]['html']
        assert 'afad' not in h.lower() and 'tdth' not in h.lower()
        assert 'deprem tehlikesinin düşük olduğu anlamına' in h


# R11 ────────────────────────────────────────────────────────────────────────────
@node_yok
def test_r11_api(tmp_path):
    js = r"""
    const fs=require('fs'),vm=require('vm');const s=fs.readFileSync(process.argv[1],'utf8');
    const a=s.indexOf('/* P30-BASLA'),b=s.indexOf('/* KURESEL-P30-BITIR */');
    const c={Math,Date,Map,Number,JSON,Promise,String,Array,Object,console};c.window=c;vm.createContext(c);vm.runInContext(s.slice(a,b),c);
    process.stdout.write(JSON.stringify([Object.keys(c.eqP30).sort(),Object.keys(c.eqP30Kuresel).sort()]));"""
    p30, k = json.loads(subprocess.check_output(['node', '-e', js, HTML], text=True))
    assert p30 == sorted(['hesapla', 'bayatMi', 'BAYAT_GUN', 'mcMaxc', 'poissonGA', 'goster', 'yukle', 'pB', 'vatandas',
                          'afadMetni', 'yerelB', 'pSure', 'sureMetni'])
    assert {'goster', 'hesaplaK', 'mcKapisi', 'MC_TABAN'} <= set(k)


def test_yasak_ifadeler_kuresel_blokta_yok():
    blok = S[S.index('/* KURESEL-P30-BASLA'):S.index('/* KURESEL-P30-BITIR */')]
    for y in ('olacak', 'bekleniyor', 'kesin olarak', 'AFAD', 'TDTH'):
        assert y not in blok, y
    assert 'Deprem etkinliğinin düşük olması, deprem tehlikesinin düşük olduğu anlamına gelmez' in blok
