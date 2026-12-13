# -*- coding: utf-8 -*-
"""Depodaki FTLS sonucu ile sabit veriden yeniden üretilen sonuç birebir aynı mı? (uretim_utc ve kod_commit hariç)
Kullanım: python karsilastir.py <depodaki.json> <yeni.json>. Fark varsa çıkış 1."""
import json
import sys

YOK = {'uretim_utc', 'kod_commit'}


def temiz(d):
    return {k: v for k, v in d.items() if k not in YOK}


a, b = (json.load(open(p, encoding='utf-8')) for p in sys.argv[1:3])
if temiz(a) == temiz(b):
    print('Yeniden üretilebilirlik: AYNI (EMSC ve USGS, sabit veri)')
    sys.exit(0)
for k in sorted(set(a) | set(b)):
    if k not in YOK and a.get(k) != b.get(k):
        print('FARK:', k)
sys.exit(1)
