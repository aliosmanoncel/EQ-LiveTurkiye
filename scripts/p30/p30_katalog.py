# -*- coding: utf-8 -*-
"""
p30_katalog.py — P30 göstergesi için son 365 günlük Türkiye (+100 km tampon) EMSC kataloğu.

  python scripts/p30/p30_katalog.py --cikti data/eq_annual_tr.json [--gun 365] [--minmag 2.0]

- Kaynak: EMSC FDSN (metin biçimi), 5 günlük parçalar, parça başına limit 5000; kimlikle tekilleştirilir.
- Büyüklük dönüşümü YOK (veri hattı kuralı, scripts/eq_fetch_turkey.to_mw): ham 'mag' ve 'mtype' korunur.
- Çıktıda çekim raporu: parça sayısı, başarısız / sınırda parçalar, 'tam' bayrağı.
- Bölge Mc'si (MAXC + 0.2) dosyaya yazılır; P30 hesabı bu değeri alt sınır olarak kullanır.
Mevcut eq_*.json dosyalarına ve eq-update iş akışına dokunmaz.
"""
import json
import os
import sys
import time
import urllib.request
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from eq_fetch_turkey import parse_fdsn_line  # noqa: E402  (mevcut ayrıştırıcı, değiştirilmeden)

EMSC = 'https://www.seismicportal.eu/fdsnws/event/1/query'
KAPSAM = dict(minlat=33.0, maxlat=44.0, minlon=23.5, maxlon=47.5)   # TR_BOUNDS + ~100 km tampon
PARCA_GUN = 5
LIMIT = 5000


def _istek(t0, t1, minmag, deneme=3):
    f = lambda d: d.strftime('%Y-%m-%dT%H:%M:%S')
    q = (f'?format=text&starttime={f(t0)}&endtime={f(t1)}&minlat={KAPSAM["minlat"]}&maxlat={KAPSAM["maxlat"]}'
         f'&minlon={KAPSAM["minlon"]}&maxlon={KAPSAM["maxlon"]}&minmagnitude={minmag}&limit={LIMIT}&nodata=404')
    for k in range(deneme):
        try:
            with urllib.request.urlopen(urllib.request.Request(EMSC + q, headers={'User-Agent': 'EQ-LiveTurkiye/p30'}),
                                        timeout=90) as r:
                return r.read().decode('utf-8', 'replace')
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return ''
            hata = e
        except Exception as e:  # noqa: BLE001
            hata = e
        time.sleep(3 * (k + 1))
    raise RuntimeError(f'EMSC isteği başarısız: {hata}')


def mc_maxc(mags, dm=0.1, duzeltme=0.2):
    say = {}
    for m in mags:
        k = round(round(m / dm) * dm, 1)
        say[k] = say.get(k, 0) + 1
    return round(max(sorted(say), key=say.get) + duzeltme, 2) if say else None  # eşitlikte en küçük kutu


def topla(gun=365, minmag=2.0, simdi=None):
    simdi = simdi or datetime.now(timezone.utc).replace(microsecond=0)
    bas = simdi - timedelta(days=gun)
    olaylar, basarisiz, sinirda, parcalar = {}, [], [], 0
    t = bas
    while t < simdi:
        u = min(simdi, t + timedelta(days=PARCA_GUN))
        parcalar += 1
        try:
            metin = _istek(t, u, minmag)
            satir = [s for s in metin.splitlines() if s.strip() and not s.startswith('#')]
            if len(satir) >= LIMIT:
                sinirda.append([t.isoformat(), u.isoformat()])
            for s in satir:
                e = parse_fdsn_line(s)
                if e:
                    olaylar[e['id']] = e
        except RuntimeError as e:
            basarisiz.append([t.isoformat(), u.isoformat(), str(e)[:120]])
        t = u
        time.sleep(1.0)
    ev = sorted(olaylar.values(), key=lambda e: e['time'])
    ev = [dict(id=e['id'], time=e['time'], lat=e['lat'], lon=e['lon'], dep=e['dep'], mag=e['mag'], mtype=e['mtype'])
          for e in ev]
    return dict(generated=simdi.strftime('%Y-%m-%dT%H:%M:%SZ'), source='EMSC SeismicPortal FDSN',
                starttime=bas.strftime('%Y-%m-%dT%H:%M:%SZ'), endtime=simdi.strftime('%Y-%m-%dT%H:%M:%SZ'),
                days=gun, minmag=minmag, bounds=KAPSAM, magnitude_note='ham büyüklük; dönüşüm yok',
                mc_bolge=mc_maxc([e['mag'] for e in ev]),
                rapor=dict(parca=parcalar, parca_gun=PARCA_GUN, limit=LIMIT, basarisiz=basarisiz, sinirda=sinirda,
                           tam=not basarisiz and not sinirda),
                count=len(ev), events=ev)


def main():
    a = sys.argv
    cikti = a[a.index('--cikti') + 1] if '--cikti' in a else 'data/eq_annual_tr.json'
    gun = int(a[a.index('--gun') + 1]) if '--gun' in a else 365
    minmag = float(a[a.index('--minmag') + 1]) if '--minmag' in a else 2.0
    d = topla(gun, minmag)
    os.makedirs(os.path.dirname(cikti) or '.', exist_ok=True)
    with open(cikti, 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, separators=(',', ':'))
    r = d['rapor']
    print(f"P30 kataloğu: {d['count']} olay · {d['starttime']} → {d['endtime']} · Mc_bölge {d['mc_bolge']} · "
          f"parça {r['parca']} · başarısız {len(r['basarisiz'])} · sınırda {len(r['sinirda'])} · tam={r['tam']}")
    return 0 if d['count'] > 0 else 1


if __name__ == '__main__':
    sys.exit(main())
