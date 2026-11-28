"""p1_katalog_dok.py — istatistik_esdeger.mjs girdisi: P1'in 10 sentetik kataloğu (tohum 1000…1009, P1 üreticisi).
Kullanım: python3 p1_katalog_dok.py /tmp/p1_kataloglar.json && node istatistik_esdeger.mjs /tmp/p1_kataloglar.json"""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '2026-11-29_parcacik_suzgeci_b'))
from pf_ref import synth_mags
n = 5000; i = np.arange(n)
SCEN = {'sabit': np.full(n, 1.0), 'basamak': np.where(i < 2500, 1.0, 0.7), 'rampa': 1.2 - 0.4 * i / (n - 1),
        'gecici': np.where((i >= 2500) & (i < 2800), 0.6, 1.0)}
out = {s: {'truth': [float(x) for x in t], 'cats': [[float(x) for x in synth_mags(t, Mc=2.0, rng=np.random.default_rng(1000 + r))] for r in range(10)]} for s, t in SCEN.items()}
json.dump(out, open(sys.argv[1] if len(sys.argv) > 1 else '/tmp/p1_kataloglar.json', 'w'))
