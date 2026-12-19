# -*- coding: utf-8 -*-
"""Rapor 14, Faz F1 (2026-12-19): isteğe bağlı R = 500 km (USGS ComCat, Mc 4,5) — mevcut P30 ve R = 100 varsayılanı değişmeden.

F1-1  hesaplaR(R = 100) mevcut P30.hesapla() ile tüm alanlarda birebir aynı (kapsam yok; farklı Mc tabanı, eksik katalog, bayat veri).
F1-2  hesaplaR(R = 500) Python referansı p30_ref.p30(R = 500) ile aynı.
F1-3  M ≥ 3,5 sorgu kesmesi Mc = max(4,5; MAXC + 0,2) değerini değiştirmez (nMaxcTum ile).
F1-4  Gösterim: N < 10 → yüzde yok; 10–49 → önce aralık + λ₇; ≥ 50 → tek değer + λ₇; 500 km uyarıları her zaman.
F1-5  Türkiye noktasında 100 km (EMSC) ile karşılaştırılamazlık notu; Türkiye dışında genel not; AFAD yok.
F1-6  Varsayılan seçim 100 km; geçersiz kayıt → 100; seçim 100 iken ComCat isteği yok.
F1-7  Sorgu: maxradiuskm=500, minmagnitude=3.5, eventtype=earthquake; kesmesiz /count da istenir.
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
sys.path.insert(0, BURADA)
import p30_ref as P  # noqa: E402

HTML = os.path.join(KOK, 'index.html')
pytestmark = pytest.mark.skipif(shutil.which('node') is None, reason='node yok')

KOSUM = r"""
const fs=require('fs'),vm=require('vm');const s=fs.readFileSync(process.argv[1],'utf8');const g=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const a=s.indexOf('/* P30-BASLA'),b=s.indexOf('/* P30-R500-BITIR */');
const urls=[];const yan=d=>Promise.resolve({ok:true,status:200,json:()=>Promise.resolve(d)});
const depo={};if(g.depo!==undefined)depo.eqliveP30R=g.depo;
const c={Math,Date,Map,Number,JSON,Promise,String,Array,Object,console,setTimeout,clearTimeout,AbortController,
  localStorage:{getItem:k=>k in depo?depo[k]:null,setItem:(k,v)=>{depo[k]=String(v)}},
  fetch:u=>{urls.push(u);if(g.red)return Promise.reject(new Error('x'));if(/count\?/.test(u))return yan({count:/minmagnitude/.test(u)?g.cc.count:(g.cc.countTum??g.cc.count)});return yan({features:g.cc.features});}};
c.window=c;vm.createContext(c);vm.runInContext(s.slice(a,b),c);
const R=c.eqP30R500,H=c.eqP30;
(async()=>{const o={};
 if(g.mod==='parite'){o.v=g.durumlar.map(d=>{const ev=g.ev.t.map((t,i)=>({t,lat:g.ev.lat[i],lon:g.ev.lon[i],mag:g.ev.mag[i]}));
   const x=H.hesapla(ev,d.lat,d.lon,g.bitis,d.mc,null,d.tam,d.simdi??null), y=R.hesaplaR(ev,d.lat,d.lon,g.bitis,d.mc,d.R,d.tam,d.simdi??null,d.nMaxcTum??null);
   return {x,y};});}
 if(g.mod==='kart'){const kap={innerHTML:'',querySelector(q){return q==='.p30r-kart'?(this._k||(this._k={innerHTML:''})):null},querySelectorAll(){return []}};
   kap.innerHTML='';const r=await R.guncelle(kap,g.lat,g.lon,g.simdi);
   o.html=(kap._k?kap._k.innerHTML:'')||kap.innerHTML; o.dis=kap.innerHTML; o.urls=urls; o.secim=R.secim(); o.son=!!R.sonSonuc(); o.r=r?{n:r.r.n,mc:r.r.mc,kat:r.kat}:null;}
 process.stdout.write(JSON.stringify(o));})();
"""


def kos(g, tmp):
    yol = os.path.join(tmp, 'g.json')
    json.dump(g, open(yol, 'w'))
    return json.loads(subprocess.check_output(['node', '-e', KOSUM, HTML, yol], text=True, timeout=120))


def yapay(n, seed, lat=40.0, lon=30.0, yay=3.0, mmin=2.0, bitis=1.8e9):
    r = np.random.default_rng(seed)
    return dict(t=list(bitis - r.uniform(0, 380, n) * 86400), lat=list(lat + r.uniform(-yay, yay, n)),
                lon=list(lon + r.uniform(-yay, yay, n)), mag=list(np.round(mmin + r.exponential(1 / math.log(10), n), 1)))


ALANLAR = ['durum', 'n', 'nTum', 'mc', 'mcYerel', 'a', 'lam7', 'p30', 'p30Aralik', 'lam7Aralik', 'guven', 'tBas', 'tBit']


def test_f1_1_r100_mevcut_hesapla_ile_birebir(tmp_path):
    ev = yapay(6000, 1)
    d = [dict(lat=40.0, lon=30.0, mc=2.2, R=100, tam=True), dict(lat=41.5, lon=31.2, mc=4.5, R=100, tam=True),
         dict(lat=40.0, lon=30.0, mc=2.2, R=100, tam=False), dict(lat=38.0, lon=28.0, mc=3.0, R=100, tam=True),
         dict(lat=40.0, lon=30.0, mc=2.2, R=100, tam=True, simdi=1.8e9 + 3 * 86400), dict(lat=60.0, lon=60.0, mc=2.2, R=100, tam=True)]
    out = kos(dict(mod='parite', ev=ev, bitis=1.8e9, durumlar=d), str(tmp_path))['v']
    for o in out:
        for k in ALANLAR:
            assert o['x'].get(k) == o['y'].get(k), k


def test_f1_2_r500_python_referansi(tmp_path):
    ev = yapay(8000, 2, yay=6.0)
    d = [dict(lat=40.0, lon=30.0, mc=4.5, R=500, tam=True), dict(lat=40.0, lon=30.0, mc=2.2, R=500, tam=True)]
    out = kos(dict(mod='parite', ev=ev, bitis=1.8e9, durumlar=d), str(tmp_path))['v']
    evn = {k: np.array(v) for k, v in ev.items()}
    for dd, o in zip(d, out):
        p = P.p30(evn, dd['lat'], dd['lon'], 1.8e9, dd['mc'], R=500)
        assert o['y']['n'] == p['n'] and o['y']['nTum'] == p['n_tum'] and abs(o['y']['mc'] - p['mc']) < 1e-9
        assert math.isclose(o['y']['p30'], p['p30'], rel_tol=1e-9)


@pytest.mark.parametrize('mmin', [0.5, 1.5, 2.8, 3.4, 3.6, 4.1, 4.4])
def test_f1_3_kesme_mc_degistirmez(tmp_path, mmin):
    ev = yapay(3000, 3, mmin=mmin, yay=4.0)
    kes = {k: [v for v, m in zip(ev[k], ev['mag']) if m >= 3.5] for k in ev}
    tam = kos(dict(mod='parite', ev=ev, bitis=1.8e9, durumlar=[dict(lat=40.0, lon=30.0, mc=4.5, R=500, tam=True)]), str(tmp_path))['v'][0]['y']
    nt = tam['nTum']
    k = kos(dict(mod='parite', ev=kes, bitis=1.8e9, durumlar=[dict(lat=40.0, lon=30.0, mc=4.5, R=500, tam=True, nMaxcTum=nt)]), str(tmp_path))['v'][0]['y']
    assert k['mc'] == tam['mc'] and k['n'] == tam['n'] and k['p30'] == tam['p30']


def cc(n45, simdi, lat=43.06, lon=141.35, tur="mb", kucuk=5, seed=5, ek_tum=0):
    r = np.random.default_rng(seed)
    m = list(np.round(4.5 + r.exponential(1 / math.log(10), n45), 1)) + list(np.round(r.uniform(3.5, 4.3, kucuk), 1))
    f = [dict(properties=dict(mag=float(x), magType=tur, net='us', time=int((simdi - r.uniform(1, 360) * 86400) * 1000)),
              geometry=dict(coordinates=[lon + float(r.uniform(-2, 2)), lat + float(r.uniform(-2, 2)), 20])) for x in m]
    return dict(count=len(f), countTum=len(f) + ek_tum, features=f)


@pytest.mark.parametrize('n45', [0, 3, 9])
def test_f1_4_n10_alti_yuzde_yok(tmp_path, n45):
    simdi = time.time()
    o = kos(dict(mod='kart', depo='500', lat=43.06, lon=141.35, simdi=simdi, cc=cc(n45, simdi)), str(tmp_path))
    h = o['html']
    assert 'Veri yetersiz' in h and 'p30k-deger' not in h and 'p30r-lam' not in h
    assert not re.search(r'%\s?\d|<\s?%', h)
    assert 'R = 500 km' in h and '25 kat' in h and 'artçı' in h


@pytest.mark.parametrize('n45,beklenen', [(20, 'aralik'), (200, 'tam')])
def test_f1_4_lam7_ve_kademeler(tmp_path, n45, beklenen):
    simdi = time.time()
    o = kos(dict(mod='kart', depo='500', lat=43.06, lon=141.35, simdi=simdi, cc=cc(n45, simdi, kucuk=0)), str(tmp_path))
    assert o['r']['kat'] == beklenen and 'p30r-lam' in o['html'] and 'yıl⁻¹' in o['html']
    ana = re.sub(r'<details>.*?</details>', '', o['html'], flags=re.S)
    if beklenen == 'aralik':
        assert re.search(r'class="p30k-deger"[^>]*>[^<]*–', ana)
    else:
        assert not re.search(r'class="p30k-deger"[^>]*>[^<]*–', ana)


def test_f1_5_karsilastirma_notu_ve_afad_yok(tmp_path):
    simdi = time.time()
    h = kos(dict(mod='kart', depo='500', lat=43.06, lon=141.35, simdi=simdi, cc=cc(20, simdi)), str(tmp_path))['html']
    assert 'karşılaştırma için kullanılmamalıdır' in h and 'EMSC' not in h
    assert 'afad' not in h.lower() and 'tdth' not in h.lower() and 'mb baskın' in h


@pytest.mark.parametrize('depo', [None, '', '250', 'abc', '100'])
def test_f1_6_varsayilan_100_ve_istek_yok(tmp_path, depo):
    simdi = time.time()
    g = dict(mod='kart', lat=41.01, lon=28.98, simdi=simdi, cc=cc(20, simdi))
    if depo is not None:
        g['depo'] = depo
    o = kos(g, str(tmp_path))
    assert o['secim'] == 100 and o['urls'] == [] and o['son'] is False
    assert 'aria-pressed="true">100 km' in o['dis']


def test_f1_7_sorgu_parametreleri(tmp_path):
    simdi = time.time()
    o = kos(dict(mod='kart', depo='500', lat=43.06, lon=141.35, simdi=simdi, cc=cc(20, simdi)), str(tmp_path))
    q = [u for u in o['urls'] if '/query?' in u][0]
    assert 'maxradiuskm=500' in q and 'minmagnitude=3.5' in q and 'eventtype=earthquake' in q
    assert any('/count?' in u and 'minmagnitude' not in u for u in o['urls'])
    assert o['son'] is True


def test_f1_ag_hatasi_deger_yok(tmp_path):
    simdi = time.time()
    o = kos(dict(mod='kart', depo='500', red=True, lat=43.06, lon=141.35, simdi=simdi, cc=cc(20, simdi)), str(tmp_path))
    assert 'ulaşılamadı' in o['html'] and not re.search(r'%\s?\d', o['html'])


def test_f1_blok_yasak_ifadeler():
    s = open(HTML, encoding='utf-8').read()
    blok = s[s.index('/* P30-R500-BASLA'):s.index('/* P30-R500-BITIR */')]
    for y in ('Tehlike Analizi', 'Hazard', 'olacak', 'bekleniyor', 'AFAD', 'TDTH'):
        assert y not in blok, y
    assert 'Konut Çevresi Deprem Etkinliği' in blok
    assert 'deprem tehlikesinin düşük olduğu anlamına gelmez' in blok


def test_f1_kesmeli_sorguda_dogrulandi_etiketi_yok(tmp_path):
    simdi = time.time()
    h = kos(dict(mod='kart', depo='500', lat=43.06, lon=141.35, simdi=simdi, cc=cc(300, simdi, kucuk=300, ek_tum=500)), str(tmp_path))['html']
    assert 'doğrulandı' not in h.replace('doğrulanmadı', '') and 'kesme denetimi) yapılamaz' in h


def test_f1_stil_yalniz_lpP30R_kapsaminda():
    s = open(HTML, encoding='utf-8').read()
    blok = s[s.index('/* P30-R500-BASLA'):s.index('/* P30-R500-BITIR */')]
    css = ''.join(re.findall(r"'([^']*)'", blok[blok.index("const STIL = "):blok.index("function stilEkle")]))
    css = re.sub(r'@media[^{]*\{', '', css)
    seciciler = [x.strip() for blokx in re.findall(r'([^{}]+)\{', css) for x in blokx.split(',')]
    assert len(seciciler) > 10 and all(x.startswith('#lpP30R') for x in seciciler), seciciler
