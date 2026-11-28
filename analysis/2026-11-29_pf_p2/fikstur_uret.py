"""fikstur_uret.py — P2 parite fikstürleri: sentetik katalog (büyüklükler) + Python referans çıktısı (pf_ortak.py).

Senaryolar P1 ile aynı tanım (sabit, basamak, rampa, geçici; 5.000 olay, Mc 2,0). Her senaryo AYRI fikstür.
Yapılandırmalar: σ = 0,005, N = 2.000 (karar varsayılanı) her senaryoda; ek olarak basamak'ta σ = 0,02, N = 500.
Çıktı: fixtures/pf_p2_<senaryo>_<yapılandırma>.json  (büyüklükler + olay başına med/q25/q75/q025/q975 + loglik)
"""
import json, os, sys, time
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '2026-11-29_parcacik_suzgeci_b'))
from pf_ref import synth_mags          # P1 sentetik üretici (değişmedi)
from pf_ortak import pf_b

n = 5000; Mc = 2.0
i = np.arange(n)
SCEN = {
    'sabit': np.full(n, 1.0),
    'basamak': np.where(i < 2500, 1.0, 0.7),
    'rampa': 1.2 - 0.4 * i / (n - 1),
    'gecici': np.where((i >= 2500) & (i < 2800), 0.6, 1.0),
}
CONFIGS = [('s0.005_N2000', dict(sigma=0.005, n_part=2000, seed=11))]
os.makedirs(os.path.join(os.path.dirname(__file__), 'fixtures'), exist_ok=True)
for sname, truth in SCEN.items():
    mags = synth_mags(truth, Mc=Mc, rng=np.random.default_rng(2000 + list(SCEN).index(sname)))
    cfgs = CONFIGS + ([('s0.02_N500', dict(sigma=0.02, n_part=500, seed=12))] if sname == 'basamak' else [])
    for cname, cfg in cfgs:
        t0 = time.time(); o = pf_b(mags, Mc=Mc, **cfg); dt = time.time() - t0
        rec = {'senaryo': sname, 'yapilandirma': cname, 'Mc': Mc, 'dM': 0.1, 'b0': 1.0, 'prior_sd': 0.1, **cfg,
               'gercek_b': [round(float(x), 6) for x in truth], 'mags': [round(float(x), 1) for x in mags],
               'python_sure_s': dt, 'loglik': o['loglik'],
               **{k: [float(x) for x in o[k]] for k in ('med', 'q25', 'q75', 'q025', 'q975')}}
        p = os.path.join(os.path.dirname(__file__), 'fixtures', f'pf_p2_{sname}_{cname}.json')
        json.dump(rec, open(p, 'w'))
        print(f'{sname} {cname}: {dt:.1f} s → {os.path.basename(p)}', flush=True)
