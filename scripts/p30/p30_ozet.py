# -*- coding: utf-8 -*-
"""P30 örnek şehir özeti (Markdown). Kullanım: python scripts/p30/p30_ozet.py data/eq_annual_tr.json"""
import json
import os
import sys
from datetime import datetime

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import p30_ref as P  # noqa: E402

SEHIRLER = [('İstanbul', 41.01, 28.98), ('İzmir', 38.42, 27.14), ('Ankara', 39.93, 32.86), ('Bursa', 40.19, 29.06),
            ('Kahramanmaraş', 37.58, 36.93), ('Malatya', 38.35, 38.31), ('Van', 38.50, 43.38), ('Antalya', 36.90, 30.70),
            ('Erzincan', 39.75, 39.49), ('Muğla', 37.22, 28.36)]


def ts(s):
    return datetime.fromisoformat(s.replace('Z', '+00:00')).timestamp()


def main(yol):
    d = json.load(open(yol, encoding='utf-8'))
    ev = d['events']
    o = dict(t=np.array([ts(e['time']) for e in ev]), lat=np.array([e['lat'] for e in ev]),
             lon=np.array([e['lon'] for e in ev]), mag=np.array([e['mag'] for e in ev]))
    b = d['bounds']
    kap = (b['minlat'], b['maxlat'], b['minlon'], b['maxlon'])
    print(f"\n## P30 örnek şehirler ({d['starttime'][:10]} → {d['endtime'][:10]}, Mc_bölge {d['mc_bolge']}, "
          f"katalog tam: {d['rapor']['tam']})\n")
    print('| Şehir | N(≥Mc) | Mc | a | λ₇ (1/yıl) | P30 | %95 aralık | Güvenilirlik |')
    print('|---|---|---|---|---|---|---|---|')
    for ad, la, lo in SEHIRLER:
        r = P.p30(o, la, lo, ts(d['endtime']), d['mc_bolge'], kapsam=kap, katalog_tam=d['rapor']['tam'])
        if r['durum'] == 'KAPSAM DIŞI':
            print(f'| {ad} | — | — | — | — | kapsam dışı | — | — |')
            continue
        f = lambda p: '—' if p != p else f'{100 * p:.1f}%'
        print(f"| {ad} | {r['n']} | {r['mc']:.1f} | {r['a']:.2f} | {r['lam7']:.2e} | {f(r['p30'])} | "
              f"{f(r['p30_aralik'][0])} – {f(r['p30_aralik'][1])} | {r['guven']} |")
    print('\n_Deprem tahmini değildir: son 1 yıllık etkinlik, b = 1, sabit oranlı Poisson; ham büyüklük, kümelenme giderilmemiş._')


if __name__ == '__main__':
    main(sys.argv[1])
