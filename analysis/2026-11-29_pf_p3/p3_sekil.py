"""p3_sekil.py — P3 şekilleri (p3_<ad>.json → p3_<ad>.png). Üst: b(t) — pencere 100 (ortalama zaman / nedensel), PF σ (orta %50 sonsal);
alt: M ≥ Mc olayların büyüklük–zaman sapları. Kırmızı kesikli: ana şok."""
import json, sys, datetime as dt
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, matplotlib.dates as md
for nm in sys.argv[1:] or ['izmit_dogu', 'adiyaman']:
    r = json.load(open(f'p3_{nm}.json')); S = r['seri']
    T = lambda ms: [dt.datetime.utcfromtimestamp(x / 1000) for x in ms]
    fig, (a, b) = plt.subplots(2, 1, figsize=(11, 6.5), sharex=True, gridspec_kw={'height_ratios': [3, 1]})
    a.plot(T([s['wTm'] for s in S]), [s['wB'] for s in S], color='#9ca3af', lw=0.9, label='pencere 100 — ortalama zaman (EQ-Live varsayılanı)')
    a.plot(T([s['t'] for s in S]), [s['wB'] for s in S], color='#f59e0b', lw=0.9, label='pencere 100 — nedensel ("Son")')
    for sg, col in [('0.002', '#2563eb'), ('0.005', '#0891b2'), ('0.01', '#dc2626')]:
        k = f'pf{sg}'; a.plot(T([s['t'] for s in S]), [s[k][0] for s in S], color=col, lw=1.1, label=f'PF σ={sg} ortanca (N=2000)')
        if sg == '0.005': a.fill_between(T([s['t'] for s in S]), [s[k][1] for s in S], [s[k][2] for s in S], color=col, alpha=0.22, lw=0, label='PF σ=0,005 orta %50 sonsal')
    if r['ana']:
        for ax in (a, b): ax.axvline(dt.datetime.utcfromtimestamp(r['ana']['T'] / 1000), color='#dc2626', ls='--', lw=0.9)
    a.set_ylabel('b'); a.grid(alpha=0.25); a.legend(fontsize=7, loc='upper right', ncol=2)
    a.set_title(f"{r['katalog']['ad']} · EMSC · Mc = {r['Mc']} · N(M≥Mc) = {r['n']}" + (f" · ana şok M{r['ana']['M']}" if r['ana'] else ''), fontsize=10)
    b.vlines(T([s['t'] for s in S]), r['Mc'], [s['m'] for s in S], color='k', lw=0.6); b.set_ylabel('M'); b.set_ylim(r['Mc'] - 0.1, None); b.grid(alpha=0.25)
    b.xaxis.set_major_formatter(md.DateFormatter('%Y'))
    b.text(0.01, 0.85, 'alt panel: seyreltilmiş (her 10. olay)', transform=b.transAxes, fontsize=7, color='#555')
    fig.tight_layout(); fig.savefig(f'p3_{nm}.png', dpi=125); print('ok', nm)
