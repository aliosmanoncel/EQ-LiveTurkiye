# -*- coding: utf-8 -*-
"""FTLS deneysel modülü: USGS ComCat (küresel kaynak) anlık görüntüsü.

GCMT test kümesindeki her ana şok için 300 km içinde, 1998-01-01 → ana şok + 4 gün aralığındaki olaylar FDSN
event servisinden çekilir (M ≥ 2.0, format=csv). Kayıtlar USGS kimliğine göre tekilleştirilir ve tek bir gzip'li CSV olarak yazılır.
Bu dosya bir ANLIK GÖRÜNTÜDÜR: çekim zamanı ve sorgu parametreleri yanındaki .meta.json dosyasındadır.
Ağ gerekir (GitHub Actions). Kullanım: python usgs_katalog.py <cikti.csv.gz>
"""
import csv
import gzip
import hashlib
import io
import json
import os
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

BURADA = os.path.dirname(os.path.abspath(__file__))
URL = 'https://earthquake.usgs.gov/fdsnws/event/1/'
YARICAP_KM = 300
MINMAG = 2.0
BAS = '1998-01-01T00:00:00'
ALANLAR = ('id', 'time', 'latitude', 'longitude', 'depth', 'mag', 'magType', 'net')


def _get(yol, q, deneme=4):
    u = URL + yol + '?' + urllib.parse.urlencode(q)
    for k in range(deneme):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'EQ-Live-FTLS-arastirma'}), timeout=120) as r:
                return r.read().decode('utf-8')
        except Exception as e:  # noqa: BLE001
            if k == deneme - 1:
                raise
            time.sleep(5 * (k + 1))
            print('yeniden deneniyor:', e, file=sys.stderr)


def _parcalar(q, bas, bit):
    """20 000 sınırını aşmamak için zaman aralığını gerekirse ikiye böler."""
    n = int(_get('count', dict(q, starttime=bas.isoformat(), endtime=bit.isoformat())).strip())
    if n <= 19000 or (bit - bas) < timedelta(days=2):
        if n > 19000:
            print(f'UYARI: {bas}–{bit} aralığında {n} olay; 20 000 sınırı aşılabilir', file=sys.stderr)
        return [(bas, bit, n)]
    orta = bas + (bit - bas) / 2
    return _parcalar(q, bas, orta) + _parcalar(q, orta, bit)


def cek(gcmt_csv, cikti):
    olaylar = {}
    sorgular = []
    with open(gcmt_csv, encoding='utf-8') as f:
        for r in csv.DictReader(f):
            t = datetime.strptime(r['tarih'] + ' ' + r['saat'], '%Y/%m/%d %H:%M:%S.%f').replace(tzinfo=timezone.utc)
            q = dict(latitude=r['lat'], longitude=r['lon'], maxradiuskm=YARICAP_KM, minmagnitude=MINMAG, orderby='time-asc')
            for a, b, n in _parcalar(q, datetime.fromisoformat(BAS).replace(tzinfo=timezone.utc), t + timedelta(days=4)):
                tx = _get('query', dict(q, format='csv', limit=20000, starttime=a.isoformat(), endtime=b.isoformat()))
                satir = list(csv.DictReader(io.StringIO(tx)))
                for s in satir:
                    olaylar[s['id']] = {k: s.get(k, '') for k in ALANLAR}
                sorgular.append(dict(ana=r['tarih'], bas=a.isoformat(), bit=b.isoformat(), sayim=n, alinan=len(satir)))
                time.sleep(1)
    sirali = sorted(olaylar.values(), key=lambda s: s['time'])
    with gzip.open(cikti, 'wt', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, fieldnames=ALANLAR)
        w.writeheader()
        w.writerows(sirali)
    sha = hashlib.sha256(open(cikti, 'rb').read()).hexdigest()
    meta = dict(kaynak='USGS ComCat FDSN event (earthquake.usgs.gov/fdsnws/event/1)', lisans='USGS: kamu malı (public domain)',
                cekim_utc=datetime.now(timezone.utc).isoformat(timespec='seconds'), yaricap_km=YARICAP_KM, minmag=MINMAG,
                baslangic=BAS, olay=len(sirali), sha256=sha, sorgu_sayisi=len(sorgular),
                eksik_parca=[s for s in sorgular if s['alinan'] < min(s['sayim'], 20000)])
    json.dump(meta, open(cikti.replace('.csv.gz', '.meta.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps({k: v for k, v in meta.items() if k != 'eksik_parca'}, ensure_ascii=False), 'eksik parça:', len(meta['eksik_parca']))
    return 0 if not meta['eksik_parca'] else 1


if __name__ == '__main__':
    sys.exit(cek(os.path.join(os.path.dirname(BURADA), 'turkiye', 'gcmt_turkiye_1998_2023.csv'), sys.argv[1]))
