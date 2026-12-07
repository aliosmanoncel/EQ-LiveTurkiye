"""p1_sentetik.py — P1: sabit σ ile sentetik duyarlılık (parçacık süzgeci Model 1 ↔ sabit olay sayılı pencere).

Senaryolar (olay indisi üzerinden; b olay sırasına göre tanımlı, zaman ölçeği = olay sayısı):
  sabit   : b = 1,0                         (5.000 olay)
  basamak : b = 1,0 → 0,7 (olay 2.500)      (5.000 olay)
  rampa   : b = 1,2 → 0,8 doğrusal          (5.000 olay)
  gecici  : b = 1,0; olay 2.500–2.800 arası 0,6 (300 olaylık kısa düşüş) (5.000 olay)
Kestiriciler: PF (σ ∈ {0,002; 0,005; 0,01; 0,02}, N_parçacık ∈ {500; 2.000; 10.000}); pencere N=100 nedensel ('end') ve ortalı ('mean').
Her yapılandırma R katalogda (farklı tohum) tekrarlanır.
Ölçütler (ilk 200 olay ısınma dışı): yanlılık, RMSE, basamak/geçici tepki gecikmesi, orta %50 ve %95 kapsama, PF Monte Carlo yayılımı, süre.
Çıktılar: p1_sonuc.json, p1_*.png.  Kullanım: python3 p1_sentetik.py [--hizli]
"""
import json, sys, time
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from pf_ref import synth_mags, pf_b, window_b

HIZLI = '--hizli' in sys.argv
n = 5000; Mc = 2.0; BURN = 200
R = 3 if HIZLI else 10
SIGMAS = [0.002, 0.005, 0.01, 0.02]
NPARTS = [500, 2000] if HIZLI else [500, 2000, 10000]
i = np.arange(n)
SCEN = {
    'sabit': np.full(n, 1.0),
    'basamak': np.where(i < 2500, 1.0, 0.7),
    'rampa': 1.2 - 0.4 * i / (n - 1),
    'gecici': np.where((i >= 2500) & (i < 2800), 0.6, 1.0),
}


def metrics(est, idx, truth, lo50=None, hi50=None, lo95=None, hi95=None):
    """est: tahmin dizisi, idx: tahminin atandığı olay indisi (ondalıklı olabilir)."""
    ok = idx >= BURN
    t = np.interp(idx[ok], i, truth); e = est[ok]
    r = {'bias': float(np.mean(e - t)), 'rmse': float(np.sqrt(np.mean((e - t) ** 2)))}
    if lo50 is not None: r['kap50'] = float(np.mean((t >= lo50[ok]) & (t <= hi50[ok])))
    if lo95 is not None: r['kap95'] = float(np.mean((t >= lo95[ok]) & (t <= hi95[ok])))
    return r


def lag_step(est, idx, at, thr, below=True):
    """'at' olayından sonra tahminin ilk kez eşiği geçtiği olay sayısı."""
    ok = idx >= at
    hit = (est[ok] < thr) if below else (est[ok] > thr)
    return float(idx[ok][np.argmax(hit)] - at) if hit.any() else None


def onceden(est, idx, at=2500, w=50):
    """Değişimden ÖNCEKİ w olaylık aralıkta ortalama tahmin (gerçek b = 1,0). Nedensel kestiricide ≈ 1,0 olmalı;
    ortalı pencere değişim sonrasındaki olayları gördüğünden burada düşük çıkar (sahte öncül riski)."""
    ok = (idx >= at - w) & (idx < at)
    return float(est[ok].mean())


def gecici_min(est, idx):
    ok = (idx >= 2500) & (idx < 3100)
    return float(est[ok].min())


res = {'ayar': {'n': n, 'Mc': Mc, 'R': R, 'sigmas': SIGMAS, 'nparts': NPARTS, 'burn': BURN}, 'sonuc': {}}
examples = {}
t_all = time.time()
for sname, truth in SCEN.items():
    rows = {}
    for r in range(R):
        mags = synth_mags(truth, Mc=Mc, rng=np.random.default_rng(1000 + r))
        for anc in ('end', 'mean'):
            ix, b, err = window_b(mags, Mc=Mc, N=100, anchor=anc)
            mt = metrics(b, ix, truth, lo95=b - err, hi95=b + err)
            if sname == 'basamak': mt['gecikme'] = lag_step(b, ix, 2500, 0.85); mt['onceden50'] = onceden(b, ix)
            if sname == 'gecici': mt['gecici_min'] = gecici_min(b, ix)
            rows.setdefault(f'pencere100_{anc}', []).append(mt)
            if r == 0: examples.setdefault(sname, {})[f'pencere100_{anc}'] = (ix, b, err)
        for sg in SIGMAS:
            for npart in NPARTS:
                if npart == 10000 and r >= 3: continue   # büyük N yalnız 3 katalogda (süre)
                t0 = time.time()
                o = pf_b(mags, Mc=Mc, sigma=sg, n_part=npart, seed=r)
                dt = time.time() - t0
                mt = metrics(o['med'], i.astype(float), truth, o['q25'], o['q75'], o['q025'], o['q975'])
                mt['sure_s'] = dt; mt['loglik'] = o['loglik']
                if sname == 'basamak': mt['gecikme'] = lag_step(o['med'], i.astype(float), 2500, 0.85); mt['onceden50'] = onceden(o['med'], i.astype(float))
                if sname == 'gecici': mt['gecici_min'] = gecici_min(o['med'], i.astype(float))
                rows.setdefault(f'pf_s{sg}_N{npart}', []).append(mt)
                if r == 0 and npart == 2000: examples.setdefault(sname, {})[f'pf_s{sg}'] = o
        # PF Monte Carlo yayılımı: aynı katalog, farklı süzgeç tohumları (σ=0,005)
        if r == 0:
            for npart in NPARTS:
                meds = np.array([pf_b(mags, Mc=Mc, sigma=0.005, n_part=npart, seed=s)['med'] for s in range(5)])
                res.setdefault('mc_yayilim', {}).setdefault(sname, {})[f'N{npart}'] = float(np.mean(meds[:, BURN:].std(axis=0)))
    summ = {}
    for k, lst in rows.items():
        keys = set().union(*[d.keys() for d in lst])
        summ[k] = {kk: (float(np.mean([d[kk] for d in lst if d.get(kk) is not None])) if any(d.get(kk) is not None for d in lst) else None) for kk in keys}
        summ[k]['R'] = len(lst)
    res['sonuc'][sname] = summ
    print(f'{sname}: tamam ({time.time() - t_all:.0f} s)', flush=True)

# Şekiller: her senaryo, R=0 katalog; PF N=2000, σ = 0,002 / 0,005 / 0,02 ve pencere 100 (nedensel / ortalı)
fig, axs = plt.subplots(4, 1, figsize=(11, 13), sharex=True)
for ax, (sname, truth) in zip(axs, SCEN.items()):
    ex = examples[sname]
    ax.plot(i, truth, color='k', lw=2, label='gerçek b')
    ix, b, _ = ex['pencere100_mean']; ax.plot(ix, b, color='#9ca3af', lw=0.8, label='pencere 100, ortalı (EQ-Live varsayılanı)')
    ix, b, _ = ex['pencere100_end']; ax.plot(ix, b, color='#f59e0b', lw=0.8, label='pencere 100, nedensel ("Son")')
    for sg, col in [(0.002, '#2563eb'), (0.005, '#0891b2'), (0.02, '#dc2626')]:
        o = ex[f'pf_s{sg}']
        ax.plot(i, o['med'], color=col, lw=1.1, label=f'PF σ={sg} (N=2000), ortanca')
        if sg == 0.005: ax.fill_between(i, o['q25'], o['q75'], color=col, alpha=0.25, lw=0, label='PF σ=0,005 orta %50 sonsal')
    ax.set_ylabel('b'); ax.set_title(sname); ax.set_ylim(0.3, 1.7); ax.grid(alpha=0.25)
axs[0].legend(fontsize=7, ncol=2, loc='upper right'); axs[-1].set_xlabel('olay sırası')
fig.suptitle('P1 — Parçacık süzgeci (Model 1, sabit σ) ve sabit olay sayılı pencere: sentetik senaryolar', fontsize=11)
fig.tight_layout(); fig.savefig('p1_senaryolar.png', dpi=130)

# σ duyarlılığı: RMSE ve kapsama (N=2000)
fig, axs = plt.subplots(1, 3, figsize=(13, 3.8))
for sname in SCEN:
    S = res['sonuc'][sname]
    axs[0].plot(SIGMAS, [S[f'pf_s{s}_N2000']['rmse'] for s in SIGMAS], 'o-', label=sname)
    axs[1].plot(SIGMAS, [S[f'pf_s{s}_N2000']['kap50'] for s in SIGMAS], 'o-', label=sname)
    axs[2].plot(SIGMAS, [S[f'pf_s{s}_N2000']['kap95'] for s in SIGMAS], 'o-', label=sname)
for ax, t, ref in zip(axs, ['RMSE (b)', 'orta %50 kapsama', 'orta %95 kapsama'], [None, 0.5, 0.95]):
    ax.set_xscale('log'); ax.set_xticks(SIGMAS); ax.set_xticklabels([str(v) for v in SIGMAS]); ax.minorticks_off(); ax.set_xlabel('σ'); ax.set_title(t); ax.grid(alpha=0.3)
    if ref: ax.axhline(ref, color='k', ls='--', lw=0.8)
axs[0].legend(fontsize=8)
fig.suptitle('σ duyarlılığı (PF, N = 2.000 parçacık; ısınma 200 olay dışı)', fontsize=10)
fig.tight_layout(); fig.savefig('p1_sigma.png', dpi=130)

res['toplam_sure_s'] = time.time() - t_all
json.dump(res, open('p1_sonuc.json', 'w'), indent=1, ensure_ascii=False)
print('bitti', round(res['toplam_sure_s']))
