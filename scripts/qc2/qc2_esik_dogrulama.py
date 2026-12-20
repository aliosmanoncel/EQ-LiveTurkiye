#!/usr/bin/env python3
"""QC-2 sürüm 2 kesme kuralının eşik doğrulamasını yeniden üretir (PR #122, C6).

Ne üretir
---------
1) Gerçek katalog pencereleri (238 pencere) — YALNIZ STANDART KÜTÜPHANE:
   - eski kural A (en küçük sınıf = mod) ve v2 kuralı (r = 0,10; s = 0,05 ve s = 0,10),
   - etiketli pencerelerde sayımlar: kesik yakalama 56/60, "kesik değil" yanlış alarm 0/18,
     USGS dinamik işaret 0/45 (A: 48/60, 0/18, 0/45),
   - analysis/2026-12-14_dinamik_katalog_qc/qc2v2_gercek_kataloglar.csv ile satır satır karşılaştırma,
   - fikstürdeki "beklenen" (tarayıcı K2f paritesi) alanıyla karşılaştırma.
2) Simülasyon eşik ızgarası (--simulasyon) — numpy + scipy:
   - r ∈ {0,02; 0,05; 0,10; 0,20; 0,30} × s ∈ {0,01; 0,02; 0,05; 0,10; 0,20}; 160 vaka (5 N × 32 parametre) × 150 tekrar,
     tohum numpy.random.default_rng(2026),
   - qc2v2_esik_izgarasi.csv ve qc2v2_simulasyon_vaka.csv ile karşılaştırma (aynı sürümlerde birebir).

Girdi ve TEKRARLANABİLİRLİK DÜZEYİ (önemli)
-------------------------------------------
Gerçek katalog kısmının girdisi scripts/tarayici/fixtures/qc2_gercek_katalog_histogramlari.json dosyasındaki
0,1 birimlik büyüklük HİSTOGRAMLARIDIR (anahtar = round(M × 10), değer = olay sayısı). Bu histogramlar
2026-12-14'te şu kaynaklardan bir kez çıkarıldı:
  - EMSC FDSN ve USGS FDSN dinamik sorguları (Türkiye; Marmara 150 km; KAF İzmit–Düzce 75 km), yıllık ve çok yıllı;
  - sitenin statik kataloğu data/eq_historical.json (EMSC kısmı) ve data/eq_marmara_catalog.json.
Ham olay listeleri repoda YOKTUR; data/ dosyaları da otomatik güncellenir. Bu nedenle bu betik sonuçları
HİSTOGRAM DÜZEYİNDE yeniden üretir: kural ve sayımlar fikstürden birebir çıkar, ancak ham kataloglar
yeniden üretilmez ve canlı servislerden bugün çekilecek bir katalog farklı histogram verebilir.

Kural (index.html dkKesmeSinifla ile aynı)
------------------------------------------
N ≥ 50 (altında karar yok); sınıf genişliği 0,1; mod = en kalabalık sınıf (eşitlikte küçük olan).
  (i)  basamak : h[mod−1] + h[mod−2] < r × h[mod]      (r = KESME_R = 0,10)
  (ii) sızıntı : mod altındaki olaylar < s × N          (s = KESME_S = 0,05)
İkisi birden sağlanırsa katalog mod değerinde kesilmiştir.

Etiketler (yalnız id'den, belgelenmiş kurala göre)
---------------------------------------------------
  "kesik"       : EMSC dinamik yıllık 2015–2022 ve çok yıllı 2015–2022, 2016–2022, 2017–2021; statik tarihsel (EMSC kısmı) tümü
  "kesik degil" : EMSC dinamik yıllık 2023+ ve çok yıllı 2023–2026, 2024–2026
  "karisik"     : EMSC dinamik 2012–2026, 1998–2026
  "bilinmiyor"  : diğerleri (USGS dinamik tümü, statik Marmara, EMSC 2014 öncesi yıllar)
Sayımlarda payda, N ≥ 50 olan (kararı tanımlı) pencere sayısıdır (ör. 60 kesik pencere; N < 50 olanlar sayılmaz).

Çalıştırma (depo kökünden)
--------------------------
  python3 scripts/qc2/qc2_esik_dogrulama.py                 # gerçek kataloglar, yalnız standart kütüphane
  python3 -m pip install -r scripts/qc2/requirements.txt && python3 scripts/qc2/qc2_esik_dogrulama.py --simulasyon
Çıkış kodu 0: tüm karşılaştırmalar tuttu. 1: en az bir fark (fark yazdırılır).
Seçenekler: --cikti KLASÖR (üretilen CSV'leri yazar), --fikstur-yaz (fikstüre katalog/bolge/donem/etiket alanlarını
ekler; histogram ve beklenen alanları değişmez).
"""
import argparse
import csv
import json
import os
import sys

KOK = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
FIKSTUR = os.path.join(KOK, 'scripts', 'tarayici', 'fixtures', 'qc2_gercek_katalog_histogramlari.json')
ANALIZ = os.path.join(KOK, 'analysis', '2026-12-14_dinamik_katalog_qc')
KESME_R, KESME_S, N_MIN = 0.10, 0.05, 50
TOHUM, TEKRAR = 2026, 150

# ---------------------------------------------------------------- kurallar (sınıf indeksi = round(M × 10))
def mode_of(h):
    return min(h, key=lambda b: (-h[b], b))

def kural_a(h):
    if sum(h.values()) < N_MIN:
        return None
    return min(h) == mode_of(h)

def kural_v2(h, r=KESME_R, s=KESME_S, k=2):
    N = sum(h.values())
    if N < N_MIN:
        return None
    m = mode_of(h)
    yakin = sum(h.get(m - i, 0) for i in range(1, k + 1))
    alt = sum(v for b, v in h.items() if b < m)
    return yakin < r * h[m] and alt < s * N

# ---------------------------------------------------------------- etiket (belgelenmiş kural)
def etiket(katalog, donem):
    if katalog.startswith('USGS'):
        return 'bilinmiyor'
    if katalog.startswith('Statik tarihsel'):
        return 'kesik'
    if katalog.startswith('Statik Marmara'):
        return 'bilinmiyor'
    if '-' in donem:
        return {'2015-2022': 'kesik', '2016-2022': 'kesik', '2017-2021': 'kesik', '2023-2026': 'kesik degil',
                '2024-2026': 'kesik degil', '2012-2026': 'karisik', '1998-2026': 'karisik'}[donem]
    y = int(donem)
    return 'kesik' if 2015 <= y <= 2022 else ('kesik degil' if y >= 2023 else 'bilinmiyor')

def py_round(x, nd):   # pandas/numpy ile aynı (yarıda çifte yuvarlama farkı bu verilerde oluşmaz; CSV ile denetlenir)
    return round(x, nd)

def gercek_kataloglar(fikstur_yaz=False, cikti=None):
    fx = json.load(open(FIKSTUR, encoding='utf-8'))
    satirlar, hata = [], 0
    for f in fx:
        katalog, bolge, donem = f['id'].split('|')
        h = {int(b): int(v) for b, v in f['h'].items()}
        m = mode_of(h); N = sum(h.values())
        satirlar.append(dict(katalog=katalog, bolge=bolge, donem=donem, N=N, min=min(h) / 10, mod=m / 10,
                             etiket=etiket(katalog, donem), A=kural_a(h), C=kural_v2(h),
                             alt2_orani=py_round(sum(h.get(m - i, 0) for i in (1, 2)) / h[m], 3),
                             mod_alti_pay=py_round(sum(v for b, v in h.items() if b < m) / N, 4),
                             C_s5=kural_v2(h, 0.10, 0.05), C_s10=kural_v2(h, 0.10, 0.10), beklenen=f['beklenen']))
        if fikstur_yaz:
            f.update(katalog=katalog, bolge=bolge, donem=donem, etiket=satirlar[-1]['etiket'])
    # 1) fikstür paritesi: beklenen = v2 (N < 50 → None)
    nb = sum(1 for s in satirlar if s['C'] != s['beklenen'])
    print(f'Fikstür "beklenen" alanı ile v2 kararı: {len(satirlar) - nb}/{len(satirlar)} aynı')
    hata += nb > 0
    # 2) sayımlar
    def say(col):
        k = [s[col] for s in satirlar if s['etiket'] == 'kesik' and s[col] is not None]
        d = [s[col] for s in satirlar if s['etiket'] == 'kesik degil' and s[col] is not None]
        u = [s[col] for s in satirlar if s['katalog'].startswith('USGS') and s[col] is not None]
        eb = sum(1 for s in satirlar if s['etiket'] == 'bilinmiyor' and s['katalog'].startswith('EMSC') and s[col])
        return (sum(k), len(k)), (sum(d), len(d)), (sum(u), len(u)), eb
    beklenen_sayim = {'A': ((48, 60), (0, 18), (0, 45), 1), 'C_s5': ((56, 60), (0, 18), (0, 45), 6), 'C_s10': ((56, 60), (0, 18), (0, 45), 6)}
    print('\nKural            kesik yakalama  kesik değil y.alarm  USGS işaret  EMSC bilinmiyor işaret')
    for col, ad in [('A', 'A (eski)'), ('C_s5', 'v2 r=0,10 s=0,05'), ('C_s10', 'v2 r=0,10 s=0,10')]:
        (k, kn), (d, dn), (u, un), eb = sonuc = say(col)
        tut = sonuc == beklenen_sayim[col]
        hata += not tut
        print(f'{ad:16} {k:>3}/{kn:<10} {d:>3}/{dn:<15} {u:>3}/{un:<8} {eb:>3}    {"TUTTU" if tut else "FARK — beklenen " + str(beklenen_sayim[col])}')
    # 3) commit edilmiş CSV ile satır satır
    yol = os.path.join(ANALIZ, 'qc2v2_gercek_kataloglar.csv')
    ref = list(csv.DictReader(open(yol, encoding='utf-8')))
    alanlar = ['katalog', 'bolge', 'donem', 'N', 'min', 'mod', 'etiket', 'A', 'C', 'alt2_orani', 'mod_alti_pay', 'C_s5', 'C_s10']
    def metin(v):
        if v is None: return ''
        if isinstance(v, bool): return str(v)
        return str(v)
    def esit(a, b):
        if a == b: return True
        try: return float(a) == float(b)
        except ValueError: return False
    farklar = []
    if len(ref) != len(satirlar):
        farklar.append(f'satır sayısı {len(satirlar)} ≠ {len(ref)}')
    for i, (s, r) in enumerate(zip(satirlar, ref)):
        for a in alanlar:
            if not esit(metin(s[a]), r[a]):
                farklar.append(f'satır {i + 2} {a}: {metin(s[a])!r} ≠ {r[a]!r}')
    print(f'\n{os.path.relpath(yol, KOK)} ile karşılaştırma: {len(ref)} satır × {len(alanlar)} alan, fark {len(farklar)}')
    for f in farklar[:10]: print('  ', f)
    hata += bool(farklar)
    if cikti:
        os.makedirs(cikti, exist_ok=True)
        with open(os.path.join(cikti, 'qc2v2_gercek_kataloglar.csv'), 'w', newline='', encoding='utf-8') as fh:
            w = csv.writer(fh); w.writerow(alanlar); [w.writerow([metin(s[a]) for a in alanlar]) for s in satirlar]
    if fikstur_yaz:
        with open(FIKSTUR, 'w', encoding='utf-8') as fh:
            json.dump(fx, fh, ensure_ascii=False)
        print(f'Fikstüre katalog/bolge/donem/etiket alanları yazıldı: {os.path.relpath(FIKSTUR, KOK)}')
    return hata

# ---------------------------------------------------------------- simülasyon (numpy + scipy)
def simulasyon(cikti=None):
    import itertools
    import numpy as np
    from scipy.stats import norm
    rng = np.random.default_rng(TOHUM)

    def hist_from_mags(mags):
        k = np.round(np.asarray(mags, float) * 10).astype(int); u, c = np.unique(k, return_counts=True)
        return dict(zip(u.tolist(), c.tolist()))

    def natural(N, mu, sig, b=1.0, grid=0.1):   # doğal katalog: G–R (b) × olasılıksal algılama Φ((M−μ)/σ)
        out = np.empty(0)
        while out.size < N:
            m = (mu - 1.5) + rng.exponential(1 / (b * np.log(10)), size=6 * N)
            m = m[rng.random(m.size) < norm.cdf((m - mu) / sig)]; out = np.concatenate([out, m])
        m = out[:N]; m = np.round(m / grid) * grid; return hist_from_mags(m)

    def cut(N, mc, leak=0.0, b=1.0, cut_below=None):   # kesik katalog: mc'de kesme + "sızıntı" (mc altına düşen pay)
        if cut_below:   # katalog mc'de kesik ama ağın gerçek eşiği cut_below (> mc): kesme etkisiz olmalı
            out = np.empty(0)
            while out.size < N:
                m = (mc - 0.05) + rng.exponential(1 / (b * np.log(10)), size=6 * N)
                m = m[rng.random(m.size) < norm.cdf((m - cut_below) / 0.2)]; out = np.concatenate([out, m])
            m = out[:N]
        else:
            m = (mc - 0.05) + rng.exponential(1 / (b * np.log(10)), size=N)
        nl = rng.binomial(N, leak)
        if nl: m[:nl] = mc - 0.05 - rng.uniform(0, 0.6, nl)
        return hist_from_mags(m)

    cases = []
    for N in [50, 100, 300, 1000, 5000]:
        for sig in [0.05, 0.1, 0.2, 0.3]:
            for b in [0.8, 1.0, 1.3]:
                cases.append(('dogal', N, f'σ={sig},b={b}', lambda N=N, sig=sig, b=b: natural(N, 2.0, sig, b)))
        cases.append(('dogal_0.2izgara', N, 'σ=0.15,0.2 adım', lambda N=N: natural(N, 2.0, 0.15, 1.0, 0.2)))
        cases.append(('kesme_etkisiz', N, 'kesme 1.5, gerçek Mc 2.0', lambda N=N: cut(N, 1.5, 0, 1.0, cut_below=2.0)))
        for leak in [0, 0.005, 0.01, 0.02, 0.03, 0.05]:
            for b in [0.8, 1.0, 1.3]:
                cases.append(('kesik', N, f'sızıntı={leak},b={b}', lambda N=N, leak=leak, b=b: cut(N, 2.0, leak, b)))
    samples = {(t, N, p): [f() for _ in range(TEKRAR)] for t, N, p, f in cases}
    grid = []
    for r, s in itertools.product([0.02, 0.05, 0.1, 0.2, 0.3], [0.01, 0.02, 0.05, 0.1, 0.2]):
        fa, det, det_hard, fa_int = [], [], [], []
        for (t, N, p), hs in samples.items():
            v = np.mean([bool(kural_v2(h, r, s)) for h in hs])
            if t == 'kesik': det.append(v)
            if t == 'kesik' and N >= 300: det_hard.append(v)
            if t in ('dogal', 'dogal_0.2izgara', 'kesme_etkisiz'): fa.append(v)
            if t in ('dogal', 'dogal_0.2izgara', 'kesme_etkisiz') and N >= 300: fa_int.append(v)
        grid.append([r, s] + [float(np.round(x, 3)) for x in (np.mean(det), np.mean(det_hard), np.mean(fa), np.max(fa), np.max(fa_int))])
    vaka = [[t, N, p, float(np.mean([bool(kural_a(h)) for h in hs])), float(np.mean([bool(kural_v2(h)) for h in hs]))] for (t, N, p), hs in samples.items()]
    hata = 0
    for ad, satir, alan in [('qc2v2_esik_izgarasi.csv', grid, ['r', 's', 'yakalama_ort', 'yakalama_N300plus', 'yanlis_alarm_ort', 'yanlis_alarm_max', 'yanlis_alarm_N300plus_max']),
                            ('qc2v2_simulasyon_vaka.csv', vaka, ['tur', 'N', 'param', 'A', 'C'])]:
        ref = list(csv.reader(open(os.path.join(ANALIZ, ad), encoding='utf-8')))
        fark = 0 if ref[0] == alan and len(ref) - 1 == len(satir) else 1
        for a, b in zip(satir, ref[1:]):
            for x, y in zip(a, b):
                if isinstance(x, str): fark += x != y
                else: fark += float(x) != float(y)
        print(f'{ad}: {len(satir)} satır, fark {fark}')
        hata += fark > 0
        if cikti:
            os.makedirs(cikti, exist_ok=True)
            with open(os.path.join(cikti, ad), 'w', newline='', encoding='utf-8') as fh:
                w = csv.writer(fh); w.writerow(alan); w.writerows(satir)
    secili = [g for g in grid if g[0] == 0.10 and g[1] == 0.05][0]
    print(f'Seçilen eşik r=0,10 s=0,05: yakalama ort. {secili[2]}, N≥300 {secili[3]}, yanlış alarm ort. {secili[4]}, en kötü vaka {secili[5]}')
    print(f'(numpy {np.__version__}, scipy {__import__("scipy").__version__}; tohum {TOHUM}, {len(cases)} vaka × {TEKRAR} tekrar)')
    return hata

def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--simulasyon', action='store_true', help='eşik ızgarası simülasyonunu da çalıştır (numpy + scipy)')
    ap.add_argument('--cikti', help='üretilen CSV dosyalarının yazılacağı klasör')
    ap.add_argument('--fikstur-yaz', action='store_true', help='fikstüre katalog/bolge/donem/etiket alanlarını ekle')
    a = ap.parse_args()
    print('== 1. Gerçek katalog pencereleri (histogram düzeyinde; ham kataloglar repoda yok) ==')
    hata = gercek_kataloglar(a.fikstur_yaz, a.cikti)
    if a.simulasyon:
        print('\n== 2. Simülasyon eşik ızgarası ==')
        hata += simulasyon(a.cikti)
    print('\nSONUÇ:', 'TÜM KARŞILAŞTIRMALAR TUTTU' if not hata else f'{hata} karşılaştırmada FARK var')
    sys.exit(1 if hata else 0)

if __name__ == '__main__':
    main()
