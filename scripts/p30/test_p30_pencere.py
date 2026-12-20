# -*- coding: utf-8 -*-
"""p30-window-5y10y (2026-12-21): R = 500 km kartında 1 / 5 / 10 yıllık gözlem penceresi, otomatik parçalı ComCat çekimi,
yıllık Mc denetimi ve CSV üstbilgi düzeltmeleri.

W1  Varsayılan pencere 1 yıl (365 gün): sorgu aralığı ve λ₇ mevcut hesapla aynı; geçersiz kayıt → 1 yıl.
W2  5 yıl: sorgu başlangıcı bitiş − 5 × 365,25 gün; λ₇ = (N / 5 yıl) · 10^(−(7 − (Mc − 0,05))); b/Mc duyarlılığı aynı süreyi kullanır.
W3  20 000 < N ≤ 60 000: otomatik parçalı çekim; her parça ≤ 18 000; olay kimliğiyle tekilleştirme; çekim tam.
W4  60 000 < N ≤ 200 000: onaysız çekim yok (yalnız /count), kartta "Parçalı indir" düğmesi; onayla tam çekim.
W5  N > 200 000: çekim yok, değer yok, kısa pencere önerisi.
W6  Yıllık Mc denetimi: ilk yıllarda tamlık daha kötüyse uyarı; tek tip katalogda uyarı yok.
W7  CSV: '#' üstbilgilerinde virgül/sekme yok; pencere, T_obs, tüm N ölçek dağılımı ve ComCat eşik notu yazılır; dosya adı _5y.
W8  Kart: pencere düğmeleri yalnız 500 km'de; seçili pencere metinlere yansır.
W9  Özyinelemeli bölme: yoğun artçı döneminde (ör. 3 günde 25 000 olay) her parça ≤ 18 000 olana dek yeniden bölünür.
W11 Uyarı veren dilimde M ≥ 6 varsa 'olası artçı dönemi tamlık kaybı' notu (kart, Not., CSV); yoksa not yok.
W10 Parçalı istekler ardışık (eşzamanlı en çok 1); HTTP 429'da Retry-After ile yeniden deneme; 3 denemeden sonra hata.
"""
import json
import math
import os
import re
import shutil
import subprocess

import numpy as np
import pytest

BURADA = os.path.dirname(os.path.abspath(__file__))
KOK = os.path.dirname(os.path.dirname(BURADA))
HTML = os.path.join(KOK, 'index.html')
pytestmark = pytest.mark.skipif(shutil.which('node') is None, reason='node yok')

KOSUM = r"""
const fs=require('fs'),vm=require('vm');const s=fs.readFileSync(process.argv[1],'utf8');const g=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const a=s.indexOf('/* P30-BASLA'),b=s.indexOf('/* P30-DISA-BITIR */');
const fa=s.indexOf('function computeBvalue(mags, Mc, dm = 0.1) {'),fb=s.indexOf('\n}\n',fa)+3;
const E=g.ev.t.map((t,i)=>({id:'ev'+i,t,lat:g.ev.lat[i],lon:g.ev.lon[i],mag:g.ev.mag[i],mt:g.ev.mt?g.ev.mt[i]:'mb'})).sort((x,y)=>x.t-y.t);
const urls=[];const yan=d=>Promise.resolve({ok:true,status:200,json:()=>Promise.resolve(d)});
const par=u=>{const q={};for(const kv of u.split('?')[1].split('&')){const [k,v]=kv.split('=');q[k]=v;}return q;};
const sec=q=>{const t0=Date.parse(q.starttime+'Z')/1000,t1=Date.parse(q.endtime+'Z')/1000,mm=q.minmagnitude!==undefined?+q.minmagnitude:-9;
  return E.filter(e=>e.t>=t0&&e.t<=t1&&e.mag>=mm-1e-9);};
const depo=Object.assign({},g.depo||{});let say429=0,ucus=0,maxUcus=0;
const c={Math,Date,Map,Set,Number,JSON,Promise,String,Array,Object,Error,console,setTimeout,clearTimeout,AbortController,
  localStorage:{getItem:k=>k in depo?depo[k]:null,setItem:(k,v)=>{depo[k]=String(v)}},
  eqDdRozet:{yukle:()=>Promise.resolve(),turkiyeKara:()=>({durum:'OK',kara:false})},
  fetch:u=>{urls.push(u);const q=par(u),parca=/minmagnitude=3\.5&starttime/.test(u);
    if(g.n429&&/orderby=time-asc/.test(u)&&say429<g.n429){say429++;return Promise.resolve({ok:false,status:429,headers:{get:k=>k==='Retry-After'?'1':null},json:()=>Promise.resolve({})});}
    let d;if(/count\?/.test(u))d={count:g.sabitSayim&&q.minmagnitude?g.sabitSayim:sec(q).length};
    else{const lim=+q.limit,f=sec(q);if(q.orderby==='time')f.reverse();
      d={features:f.slice(0,lim).map(e=>({id:e.id,properties:{time:e.t*1000,mag:e.mag,magType:e.mt,net:'us'},geometry:{coordinates:[e.lon,e.lat,10]}}))};}
    if(!parca)return yan(d);
    ucus++;maxUcus=Math.max(maxUcus,ucus);return new Promise(r=>setTimeout(()=>{ucus--;r({ok:true,status:200,json:()=>Promise.resolve(d)});},5));}};
c.window=c;vm.createContext(c);vm.runInContext(s.slice(fa,fb)+'\n;this.computeBvalue=computeBvalue;\n'+s.slice(a,b),c);
const R=c.eqP30R500,D=c.eqP30Disa;
(async()=>{const o={};
 if(g.mod==='sorgu'){const v=await R.sorgu(g.lat,g.lon,g.simdi,500,g.yil,!!g.onay);const sn=R.hesaplaS(v,g.lat,g.lon,g.simdi,false);
   o.v={tam:v.tam,sayim:v.sayim,alinan:v.alinan,yil:v.yil,tobsGun:v.tobsGun,parcaGerekli:!!v.parcaGerekli,onayVar:!!v.onayVar,nOlay:v.olaylar.length,
     tekil:new Set(v.olaylar.map(e=>e.id)).size,plan:v.parca?v.parca.plan:null};
   o.r={n:sn.r.n,mc:sn.r.mc,lam7:sn.r.lam7,tobsGun:sn.r.tobsGun,tBas:sn.r.tBas,tBit:sn.r.tBit,kat:sn.kat,mcD:sn.mcD,olcekTum:sn.olcekTum,yillikMc:sn.yillikMc};
   o.bD=[0.9,1,1.1].map(b=>R.pB(sn.r,b));o.html=R.html(sn);}
 if(g.mod==='kart'){const kap={innerHTML:'',querySelector(q){return q==='.p30r-kart'?(this._k||(this._k={innerHTML:''})):null},querySelectorAll(){return []}};
   await R.guncelle(kap,g.lat,g.lon,g.simdi);o.html=(kap._k?kap._k.innerHTML:'');o.dis=kap.innerHTML;o.pencere=R.pencere();}
 if(g.mod==='csv'){const m=await D.model(g.lat,g.lon,500,true,g.simdi);o.csv=D.csv(m,g.dil||'tr');o.tablo=D.tablo(m,'tr').duz;o.not=D.notMetni(m,'tr');o.ad=D.dosyaAdi(m,'csv');
   o.ozet={kat:m.kat,n:m.r.n,tobsGun:m.r.tobsGun,bD:m.duyar?m.duyar.bD.map(x=>x.p):null};}
 o.urls=urls;o.maxUcus=maxUcus;o.say429=say429;process.stdout.write(JSON.stringify(o));})().catch(e=>{process.stdout.write(JSON.stringify({hata:String(e&&e.message||e),say429}));});
"""
SIMDI = 1.8e9
LAT, LON = 40.0, 30.0


def kos(g, tmp, hata_bekle=False):
    yol = os.path.join(tmp, 'g.json')
    json.dump(g, open(yol, 'w'))
    o = json.loads(subprocess.check_output(['node', '-e', KOSUM, HTML, yol], text=True, timeout=170))
    if not hata_bekle:
        assert 'hata' not in o, o.get('hata')
    return o


def katalog(n, yil, seed, mc=4.0, b=1.0, ilk_kotu_yil=0, ilk_mc=4.6, kucuk=0):
    """Pencere içinde düzgün zaman, G–R büyüklük; 0,1'e yuvarlanmış; merkeze ≤ 300 km. 'kucuk' kadar M 2–3,4 olay (yalnız kesmesiz /count)."""
    r = np.random.default_rng(seed)
    gun = 365.0 if yil == 1 else yil * 365.25
    t = SIMDI - r.uniform(0, gun * 86400, n)
    m = np.round(mc - 0.05 + r.exponential(1 / (b * math.log(10)), n), 1)
    if ilk_kotu_yil:
        sinir = SIMDI - (yil - ilk_kotu_yil) * 365.25 * 86400
        tut = ~((t < sinir) & (m < ilk_mc - 1e-9))
        t, m = t[tut], m[tut]
    if kucuk:
        t = np.concatenate([t, SIMDI - r.uniform(0, gun * 86400, kucuk)])
        m = np.concatenate([m, np.round(r.uniform(2.0, 3.4, kucuk), 1)])
    k = len(t)
    return dict(t=t.tolist(), lat=(LAT + r.uniform(-1.5, 1.5, k)).tolist(), lon=(LON + r.uniform(-1.5, 1.5, k)).tolist(), mag=m.tolist())


def hav(la1, lo1, la2, lo2):
    p = math.pi / 180
    a = math.sin((la2 - la1) * p / 2) ** 2 + math.cos(la1 * p) * math.cos(la2 * p) * math.sin((lo2 - lo1) * p / 2) ** 2
    return 6371 * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def test_w1_varsayilan_1_yil(tmp_path):
    ev = katalog(300, 1, 1)
    for depo in ({'eqliveP30R': '500'}, {'eqliveP30R': '500', 'eqliveP30RW': '3'}, {'eqliveP30R': '500', 'eqliveP30RW': 'x'}):
        o = kos(dict(mod='kart', depo=depo, lat=LAT, lon=LON, simdi=SIMDI, ev=ev), str(tmp_path))
        assert o['pencere'] == 1 and 'aria-pressed="true">1 yıl' in o['dis'] and 'son 365 gün' in o['html']
    o = kos(dict(mod='sorgu', lat=LAT, lon=LON, simdi=SIMDI, yil=1, ev=ev), str(tmp_path))
    assert o['v']['tobsGun'] == 365 and o['r']['tBit'] - o['r']['tBas'] == 365 * 86400
    q = [u for u in o['urls'] if '/query?' in u][0]
    assert 'starttime=2026-01-15T08:00:00' in q and 'endtime=2027-01-15T08:00:00' in q
    n, mc = o['r']['n'], o['r']['mc']
    assert o['r']['lam7'] == pytest.approx((n / (365 / 365.25)) * 10 ** (-(7 - (mc - 0.05))), rel=1e-12)
    assert o['r']['yillikMc'] is None


@pytest.mark.parametrize('yil', [5, 10])
def test_w2_uzun_pencere_orani(tmp_path, yil):
    ev = katalog(120 * yil, yil, 2, kucuk=50)
    o = kos(dict(mod='sorgu', lat=LAT, lon=LON, simdi=SIMDI, yil=yil, ev=ev), str(tmp_path))
    gun = yil * 365.25
    assert o['v']['tam'] and o['v']['tobsGun'] == gun and o['r']['tobsGun'] == gun
    assert o['r']['tBit'] - o['r']['tBas'] == pytest.approx(gun * 86400)
    sec = [m for t, la, lo, m in zip(ev['t'], ev['lat'], ev['lon'], ev['mag']) if t > SIMDI - gun * 86400 and m >= 3.5 and hav(LAT, LON, la, lo) <= 500]
    mc = o['r']['mc']
    n = sum(1 for m in sec if round(m * 10) >= round(mc * 10))
    assert o['r']['n'] == n
    lam = (n / yil) * 10 ** (-(7 - (mc - 0.05)))
    assert o['r']['lam7'] == pytest.approx(lam, rel=1e-9)
    assert o['bD'][1] == pytest.approx(1 - math.exp(-30 * lam), rel=1e-9)
    assert o['r']['mcD'][1]['p'] == pytest.approx(1 - math.exp(-30 * lam), rel=1e-9)
    assert f'son {yil} yıl' in o['html'] and f'Son {yil} yıllık' in o['html'] and 'Yıllık Mc (MAXC + 0,2)' in o['html']
    assert 'Büyüklük türleri (tüm N)' in o['html'] and 'raporlama eşiği' in o['html']
    assert len(o['r']['yillikMc']['dilimler']) == yil


def test_w3_otomatik_parcali(tmp_path):
    ev = katalog(30000, 10, 3, mc=3.5)
    o = kos(dict(mod='sorgu', lat=LAT, lon=LON, simdi=SIMDI, yil=10, ev=ev), str(tmp_path))
    v = o['v']
    assert v['sayim'] == 30000 and v['tam'] and v['nOlay'] == 30000 and v['tekil'] == 30000
    assert len(v['plan']) >= 2 and all(p['n'] <= 18000 for p in v['plan'])
    assert sum(p['n'] for p in v['plan']) >= 30000
    assert all('limit=20000' in u and 'orderby=time-asc' in u for u in o['urls'] if '/query?' in u)
    assert 'parçalı çekim' in o['html']


def test_w4_onay_gerekli(tmp_path):
    ev = katalog(70000, 10, 4, mc=3.5)
    o = kos(dict(mod='sorgu', lat=LAT, lon=LON, simdi=SIMDI, yil=10, ev=ev), str(tmp_path))
    assert o['v']['parcaGerekli'] and o['v']['onayVar'] and not o['v']['tam'] and o['v']['nOlay'] == 0
    assert not any('/query?' in u for u in o['urls'])
    assert 'data-p30r-parca="1"' in o['html'] and not re.search(r'%\s?\d', o['html'].split('Uzman')[0])
    o2 = kos(dict(mod='sorgu', lat=LAT, lon=LON, simdi=SIMDI, yil=10, onay=True, ev=ev), str(tmp_path))
    assert o2['v']['tam'] and o2['v']['nOlay'] == 70000 and all(p['n'] <= 18000 for p in o2['v']['plan'])


def test_w5_guvenli_ust_sinir(tmp_path):
    ev = katalog(200, 10, 5)
    o = kos(dict(mod='sorgu', lat=LAT, lon=LON, simdi=SIMDI, yil=10, onay=True, sabitSayim=250000, ev=ev), str(tmp_path))
    assert o['v']['parcaGerekli'] and not o['v']['onayVar'] and not any('/query?' in u for u in o['urls'])
    assert 'güvenli üst sınır' in o['html'] and 'data-p30r-parca' not in o['html']


def test_w6_yillik_mc_uyarisi(tmp_path):
    kotu = kos(dict(mod='sorgu', lat=LAT, lon=LON, simdi=SIMDI, yil=10, ev=katalog(3000, 10, 6, ilk_kotu_yil=3, ilk_mc=4.7)), str(tmp_path))
    y = kotu['r']['yillikMc']
    assert y['uyari'] and y['asan'] >= 2 and 'Tamlık zamanla değişiyor olabilir' in kotu['html']
    iyi = kos(dict(mod='sorgu', lat=LAT, lon=LON, simdi=SIMDI, yil=10, ev=katalog(3000, 10, 7)), str(tmp_path))
    assert not iyi['r']['yillikMc']['uyari']


@pytest.mark.parametrize('dil', ['tr', 'en'])
def test_w7_csv_ustbilgi(tmp_path, dil):
    ev = katalog(600, 5, 8, kucuk=30)
    o = kos(dict(mod='csv', dil=dil, depo={'eqliveP30R': '500', 'eqliveP30RW': '5', 'eqliveP30Dil': dil}, lat=LAT, lon=LON, simdi=SIMDI, ev=ev), str(tmp_path))
    sat = o['csv'].rstrip('\n').split('\n')
    bas = [x for x in sat if x.startswith('#')]
    assert bas and all(',' not in x and '\t' not in x for x in bas)
    veri = sat[len(bas):]
    assert veri[0] == 'M,N_incremental,N_cumulative' and all(len(x.split(',')) == 3 for x in veri)
    tum = '\n'.join(bas)
    assert 'T_obs = 5.000 yr' in tum and '5 years' in tum and 'ComCat' in tum and ('mb ' in tum)
    assert o['ad'].startswith('konut_cevresi_deprem_etkinligi_R500_5y_') and o['ad'].endswith('.csv')
    assert 'Son 5 Yıl' in o['tablo'] and 'gözlem penceresi son 5 yıl' in o['not']
    n = o['ozet']['n']
    assert o['ozet']['tobsGun'] == 5 * 365.25 and n >= 50


def test_w8_kart_pencere_dugmeleri(tmp_path):
    ev = katalog(1200, 10, 9)
    o = kos(dict(mod='kart', depo={'eqliveP30R': '500', 'eqliveP30RW': '10'}, lat=LAT, lon=LON, simdi=SIMDI, ev=ev), str(tmp_path))
    assert 'aria-pressed="true">10 yıl' in o['dis'] and 'son 10 yıl' in o['html'] and '10 yıl · Mc' in o['html']
    o = kos(dict(mod='kart', depo={'eqliveP30R': '100', 'eqliveP30RW': '10'}, lat=LAT, lon=LON, simdi=SIMDI, ev=ev), str(tmp_path))
    assert 'data-w=' not in o['dis'] and o['urls'] == []


def test_w_blok_kurallari():
    s = open(HTML, encoding='utf-8').read()
    blok = s[s.index('/* P30-R500-BASLA'):s.index('/* P30-R500-BITIR */')]
    assert 'PENCERE_YIL = [1, 5, 10]' in blok and 'OTO_UST = 60000' in blok and 'ONAY_UST = 200000' in blok and 'PARCA_GUVENLI = 18000' in blok
    assert "'\\uFEFF' + csv(m, a.dil)" in s


def test_w9_ozyinelemeli_bolme(tmp_path):
    """10 yılda 30 000 olay; bunların 25 000'i 3 günlük bir 'artçı' döneminde: tek bölme yetmez, dilim yeniden bölünmeli."""
    r = np.random.default_rng(10)
    taban = katalog(5000, 10, 11, mc=3.5)
    t0 = SIMDI - 3.2 * 365.25 * 86400
    ev = dict(t=taban['t'] + (t0 + r.uniform(0, 3 * 86400, 25000)).tolist(),
              lat=taban['lat'] + (LAT + r.uniform(-1, 1, 25000)).tolist(),
              lon=taban['lon'] + (LON + r.uniform(-1, 1, 25000)).tolist(),
              mag=taban['mag'] + np.round(3.45 + r.exponential(0.43, 25000), 1).tolist())
    o = kos(dict(mod='sorgu', lat=LAT, lon=LON, simdi=SIMDI, yil=10, ev=ev), str(tmp_path))
    v = o['v']
    assert v['sayim'] == 30000 and v['tam'] and v['tekil'] == 30000
    assert all(p['n'] <= 18000 for p in v['plan']) and len(v['plan']) >= 3
    sure = sorted(p['t1'] - p['t0'] for p in v['plan'])
    assert sure[0] < 10 * 86400 < sure[-1]     # yoğun dönem kısa, sakin dönem uzun parçalarla


def test_w10_ardisik_ve_429(tmp_path):
    ev = katalog(30000, 10, 12, mc=3.5)
    o = kos(dict(mod='sorgu', lat=LAT, lon=LON, simdi=SIMDI, yil=10, ev=ev, n429=2), str(tmp_path))
    assert o['v']['tam'] and o['v']['tekil'] == 30000 and o['say429'] == 2
    assert o['maxUcus'] == 1                      # parçalı count ve query istekleri eşzamanlı değil
    o = kos(dict(mod='sorgu', lat=LAT, lon=LON, simdi=SIMDI, yil=10, ev=ev, n429=99), str(tmp_path), hata_bekle=True)
    assert 'HTTP 429' in o['hata'] and o['say429'] == 4   # ilk deneme + 3 yeniden deneme


def kirp(ev, ust=5.9):
    ev['mag'] = [min(m, ust) for m in ev['mag']]
    return ev


def test_w11_artci_notu(tmp_path):
    ev = kirp(katalog(3000, 10, 6, ilk_kotu_yil=3, ilk_mc=4.7))
    t6 = SIMDI - 9.5 * 365.25 * 86400                      # ilk (tamlığı kötü) yıllardan birinde M 6,4
    for k, v in (('t', t6), ('lat', LAT), ('lon', LON), ('mag', 6.4)):
        ev[k].append(v)
    o = kos(dict(mod='sorgu', lat=LAT, lon=LON, simdi=SIMDI, yil=10, ev=ev), str(tmp_path))
    y = o['r']['yillikMc']
    assert y['uyari'] and len(y['artci']) == 1 and y['artci'][0]['M'] == 6.4
    assert 'olası artçı dönemi tamlık kaybı' in o['html'] and 'M 6,4' in o['html']
    o = kos(dict(mod='sorgu', lat=LAT, lon=LON, simdi=SIMDI, yil=10, ev=kirp(katalog(3000, 10, 6, ilk_kotu_yil=3, ilk_mc=4.7))), str(tmp_path))
    assert o['r']['yillikMc']['uyari'] and o['r']['yillikMc']['artci'] == [] and 'artçı dönemi' not in o['html']
    ev2 = kirp(katalog(2000, 5, 13, ilk_kotu_yil=2, ilk_mc=4.7, kucuk=30))
    t6 = SIMDI - 4.5 * 365.25 * 86400
    for k, v in (('t', t6), ('lat', LAT), ('lon', LON), ('mag', 6.1)):
        ev2[k].append(v)
    c = kos(dict(mod='csv', depo={'eqliveP30R': '500', 'eqliveP30RW': '5'}, lat=LAT, lon=LON, simdi=SIMDI, ev=ev2), str(tmp_path))
    assert 'UYARI' in c['csv']
    assert 'olası artçı dönemi tamlık kaybı' in c['csv'] and 'olası artçı dönemi tamlık kaybı' in c['not']
    assert all(',' not in x for x in c['csv'].split('\n') if x.startswith('#'))
