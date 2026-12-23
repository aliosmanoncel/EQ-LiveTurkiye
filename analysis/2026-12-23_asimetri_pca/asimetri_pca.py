#!/usr/bin/env python3
"""Fay koridorlarında asimetri (işaretli dik uzaklık) ve PCA ekseni denetimi.

Tek komut (depo kökünde; ağ gerekmez, yalnız numpy):
    python analysis/2026-12-23_asimetri_pca/asimetri_pca.py             tabloları ve RAPOR.md'yi yeniden üretir
    python analysis/2026-12-23_asimetri_pca/asimetri_pca.py --dogrula   yeniden üretir, depodakilerle karşılaştırır (dosya yazmaz; fark varsa çıkış 1)
    python analysis/2026-12-23_asimetri_pca/asimetri_pca.py --indir     EMSC anlık görüntüsünü yeniden çeker (ağ gerekir; EMSC revizyonları sonucu değiştirebilir)

RAPOR.md elle düzenlenmez: tablolar ve metindeki sayılar bu betikten gelir (metin: rapor() işlevi).
"""
import csv, datetime as dt, glob, gzip, hashlib, io, json, math, os, sys, time
import urllib.parse, urllib.request

BU = os.path.dirname(os.path.abspath(__file__)); KOK = os.path.abspath(os.path.join(BU, '..', '..'))
EMSC_CSV, EMSC_META = 'emsc_anlik_goruntu.csv.gz', 'emsc_anlik_goruntu.json'
FAY = os.path.join(KOK, 'data', 'turkiye_diri_fay_mta2026.geojson')
ESKI = os.path.join(KOK, 'analysis', '2026-12-23_asama2d_fay_uzakligi')
# presets/ koridorlarıyla aynı merkez, fay listesi ve W (scripts/vaka_koridor_preset.cjs); Malatya W'si #240 öncesi değerdir (şimdiki preset: 18 + 11 km)
BOLGE = {
    'Muradiye': dict(m=(39.045, 43.737), W=20, f=['ERCİŞ FAYI']),
    'Sındırgı': dict(m=(39.240, 28.178), W=20, f=['SİMAV FAY ZONU', 'DÜVERTEPE FAY ZONU', 'GELENBE FAY ZONU']),
    'Malatya': dict(m=(38.355, 38.309), W=20, f=['DOĞU ANADOLU FAY ZONU', 'KALE FAYI']),
    'Muğla': dict(m=(37.215, 28.363), W=30, f=['GÖKOVA FAY ZONU'])}
R_KM, D_KM, M_MIN = 50.0, 30.0, 1.0            # merkezden uzaklık, faya uzaklık, büyüklük eşiği
KUME_KM, KUME_GUN = 5.0, 3.0                   # tek bağlantılı küme: iki olay ≤ 5 km VE ≤ 3 gün ise bağlı
UZAMA_ESIK, GA_ESIK = 2.0, 15.0                # PCA yazma ölçütü (onay: 2026-12-23)
EMSC_BAS, EMSC_BIT, YARI = '2025-12-22', '2026-12-23', '2026-06-22'
AFAD_BIT = '2026-12-22T09:36:59'               # önceki tabloların (asama2d) penceresi
AFAD_ALINMA = '2026-12-23T00:00:00Z'           # bu andan sonra arşive alınan AFAD sürümleri okunmaz (rapor dondurulmuştur)
B, TOHUM = 2000, 20261223
TANIMLAR = [(2, 1), (5, 3), (10, 7), (10, 30)]   # küme tanımına ön bakış (km, gün)
PAYLAR = [round(.20 + .05 * i, 2) for i in range(13)]


def indir():
    satir, sorgu = {}, []
    for ad, b in BOLGE.items():
        url = 'https://www.seismicportal.eu/fdsnws/event/1/query?' + urllib.parse.urlencode(dict(
            format='json', lat=b['m'][0], lon=b['m'][1], maxradius=0.47, start=EMSC_BAS, end=EMSC_BIT, minmag=M_MIN, limit=20000))
        for k in range(5):
            try:
                with urllib.request.urlopen(url, timeout=180) as r: o = json.load(r)['features']
                break
            except Exception as e:
                print(ad, 'deneme', k + 1, repr(e)[:120]); time.sleep(20 * (k + 1))
        else: raise SystemExit(f'{ad}: EMSC sorgusu tamamlanamadı')
        if len(o) >= 20000: raise SystemExit(f'{ad}: sorgu üst sınırda, katalog eksik olabilir')
        for f in o:
            p = f['properties']; satir[p['unid']] = [p['unid'], p['time'], p['lat'], p['lon'], p['depth'], p['mag'], p['magtype'], p['auth']]
        sorgu.append(dict(bolge=ad, url=url, olay=len(o))); print(ad, len(o))
    t = io.StringIO(); w = csv.writer(t, lineterminator='\n'); w.writerow('unid time lat lon depth mag magtype auth'.split()); w.writerows(sorted(satir.values(), key=lambda s: (s[1], s[0])))
    ham = t.getvalue().encode()
    with open(os.path.join(BU, EMSC_CSV), 'wb') as g, gzip.GzipFile(filename='', mode='wb', fileobj=g, mtime=0) as z: z.write(ham)
    json.dump(dict(kaynak='EMSC SeismicPortal FDSN', cekim=dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), olay=len(satir), csv_sha256=hashlib.sha256(ham).hexdigest(), sorgular=sorgu),
              open(os.path.join(BU, EMSC_META), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if '--indir' in sys.argv: indir(); sys.exit(0)
import numpy as np


# ── Veri ──
def emsc():
    ham = gzip.open(os.path.join(BU, EMSC_CSV), 'rb').read(); meta = json.load(open(os.path.join(BU, EMSC_META), encoding='utf-8'))
    if hashlib.sha256(ham).hexdigest() != meta['csv_sha256']: raise SystemExit('EMSC anlık görüntüsü bozuk (SHA-256 tutmuyor)')
    s = list(csv.DictReader(io.StringIO(ham.decode())))
    return dict(t=np.array([x['time'][:19] for x in s], 'datetime64[s]'), q=np.array([[float(x['lat']), float(x['lon'])] for x in s]), m=np.array([float(x['mag']) for x in s]), auth=np.array([x['auth'] for x in s])), meta


def afad():
    son = {}
    for f in sorted(glob.glob(os.path.join(KOK, 'data', 'arsiv', 'afad', 'ham', '2026', '2026-12-*.jsonl'))):
        if os.path.basename(f) > '2026-12-22.jsonl': continue        # arşiv büyüse de pencere sabit
        for l in open(f, encoding='utf-8'):
            o = json.loads(l)
            if o['alinma_zamani'] >= AFAD_ALINMA: continue
            if o['kimlik'] not in son or o['surum'] >= son[o['kimlik']]['surum']: son[o['kimlik']] = o
    k = [o['kayit'] for o in son.values()]; k = sorted((r for r in k if r['date'][:19] <= AFAD_BIT), key=lambda r: (r['date'], r['eventID']))
    return dict(t=np.array([r['date'][:19] for r in k], 'datetime64[s]'), q=np.array([[float(r['latitude']), float(r['longitude'])] for r in k]), m=np.array([float(r['magnitude']) for r in k]))


# ── Geometri: yerel düzlem (WGS84 eğrilik yarıçapları; 50 km içinde kullanılır) ──
def izdusum(m):
    a, f = 6378.137, 1 / 298.257223563; e2 = f * (2 - f); s2 = math.sin(math.radians(m[0])) ** 2
    N, M = a / math.sqrt(1 - e2 * s2), a * (1 - e2) / (1 - e2 * s2) ** 1.5
    return lambda q: np.c_[np.radians(q[:, 1] - m[1]) * N * np.cos(np.radians((q[:, 0] + m[0]) / 2)), np.radians(q[:, 0] - m[0]) * M]


def fay_parcalari(b, pr):
    """Listedeki faylardan en az bir köşesi merkeze ≤ 50 km olan parçalar; batı→doğu (ya da güney→kuzey) yönlü: + = sol = kuzey (batı)."""
    S = []
    for f in GEO:
        g = f['geometry']
        if not g or f['properties'].get('fay_adi') not in b['f']: continue
        for c in (g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]):
            P = pr(np.array([[y, x] for x, y in (k[:2] for k in c)], float))
            if len(P) < 2 or not (np.hypot(*P.T) <= R_KM).any(): continue
            d = P[-1] - P[0]
            if (d[0] if abs(d[0]) >= abs(d[1]) else d[1]) < 0: P = P[::-1]
            S.append(np.c_[P[:-1], P[1:]])
    S = np.vstack(S); return S[np.hypot(S[:, 2] - S[:, 0], S[:, 3] - S[:, 1]) > 0]


def isaretli(X, S):
    a, v = S[:, :2], S[:, 2:] - S[:, :2]; L = (v ** 2).sum(1); o = np.empty(len(X))
    for i, x in enumerate(X):
        w = x - a; t = np.clip((w * v).sum(1) / L, 0, 1); d = np.hypot(*(w - t[:, None] * v).T); j = d.argmin()
        o[i] = math.copysign(d[j], v[j, 0] * w[j, 1] - v[j, 1] * w[j, 0])
    return o


def pca(X):
    w, V = np.linalg.eigh(np.cov(X.T)); return math.degrees(math.atan2(V[0, 1], V[1, 1])) % 180, math.sqrt(w[1] / max(w[0], 1e-12))


def kumele(X, t, km=KUME_KM, gun=KUME_GUN):
    """Tek bağlantılı kümeler; X zamana göre sıralı."""
    g = (t - t[0]) / np.timedelta64(86400, 's'); n = len(X); lab = np.full(n, -1); c = 0
    for i in range(n):
        if lab[i] >= 0: continue
        lab[i] = c; yigin = [i]
        while yigin:
            j = yigin.pop(); lo, hi = np.searchsorted(g, [g[j] - gun, g[j] + gun], 'left'); hi = np.searchsorted(g, g[j] + gun, 'right')
            q = np.arange(lo, hi); q = q[lab[q] < 0]; q = q[np.hypot(*(X[q] - X[j]).T) <= km]; lab[q] = c; yigin += q.tolist()
        c += 1
    return lab


def olc(X, d, t, km=KUME_KM, gun=KUME_GUN, lab=None):
    """Medyan ve PCA ekseni için küme önyüklemesi: olaylar değil kümeler yinelemeli çekilir (olay ağırlıkları = kümenin çekilme sayısı)."""
    if lab is None: lab = kumele(X, t, km, gun)
    n = np.bincount(lab); rng = np.random.default_rng(TOHUM); az, uz = pca(X); M, A = [], []
    s = np.argsort(d, kind='stable'); ds, ls = d[s], lab[s]
    XX = np.c_[np.ones(len(X)), X, X[:, 0] ** 2, X[:, 1] ** 2, X[:, 0] * X[:, 1]]; K = np.array([np.bincount(lab, XX[:, i]) for i in range(6)])
    for _ in range(B):
        w = np.bincount(rng.integers(0, len(n), len(n)), minlength=len(n)); cw = np.cumsum(w[ls]); N = cw[-1]
        M.append((ds[np.searchsorted(cw, (N - 1) // 2, 'right')] + ds[np.searchsorted(cw, N // 2, 'right')]) / 2)
        k, x, y, xx, yy, xy = K @ w; xx, yy, xy = xx / k - (x / k) ** 2, yy / k - (y / k) ** 2, xy / k - x * y / k ** 2
        A.append(((90 - math.degrees(math.atan2(2 * xy, xx - yy) / 2)) - az + 90) % 180 - 90)
    km_ = np.array([np.median(d[lab == i]) for i in range(len(n))]); y = lambda v, a=(2.5, 97.5): [float(z) for z in np.percentile(v, a)]
    return dict(N=len(d), kume=len(n), enb=100 * n.max() / n.sum(), neff=n.sum() ** 2 / (n ** 2).sum(), med=float(np.median(d)), mga=y(M), kmed=float(np.median(km_)), kpoz=int((km_ > 0).sum()), az=az, uz=uz, aga=y(A), asd=eksenel(A)[1])


def eksenel(a):
    """Eksenel (180° dönemli) ortalama ve standart sapma, derece."""
    z = np.exp(2j * np.radians(np.asarray(a, float))).mean(); return math.degrees(np.angle(z)) / 2 % 180, math.degrees(math.sqrt(max(0., -2 * math.log(max(abs(z), 1e-12))))) / 2
def kapsama(d, W, p): return 100 * float(np.mean((d <= W * p) & (d >= -W * (1 - p))))
def eniyi(d, W):
    v = [kapsama(d, W, p) for p in PAYLAR]; e = max(v); return min((p for p, x in zip(PAYLAR, v) if x >= e - 1e-9), key=lambda p: abs(p - .5))
def olcut(o): return o['uz'] >= UZAMA_ESIK and max(map(abs, o['aga'])) <= GA_ESIK
def uzunluk_az(S):
    """Fay parçalarının uzunluk ağırlıklı ortalama doğrultusu (eksenel ortalama)."""
    v = S[:, 2:] - S[:, :2]; L = np.hypot(*v.T); a = 2 * np.arctan2(v[:, 0], v[:, 1]); return math.degrees(math.atan2((L * np.sin(a)).sum(), (L * np.cos(a)).sum()) / 2) % 180


# ── Hesap ──
def hesapla():
    E, meta = emsc(); A = afad(); T = {}; O = {}
    for kat, K in (('EMSC 1 yıl', E), ('AFAD 17 gün', A)):
        for ad, b in BOLGE.items():
            pr = izdusum(b['m']); X = pr(K['q']); k = (np.hypot(*X.T) <= R_KM) & (K['m'] >= M_MIN); S = fay_parcalari(b, pr); d = isaretli(X[k], S); y = abs(d) <= D_KM
            o = O[kat, ad] = olc(X[k][y], d[y], K['t'][k][y]); o.update(N50=int(k.sum()), W=b['W'], fay_az=uzunluk_az(S), d=d[y], t=K['t'][k][y], X=X[k][y])
    f = lambda x, n=1: f'{x:+.{n}f}'
    T['tablo1_asimetri'] = [['katalog', 'bolge', 'N_50km', 'N', 'medyan_km', 'medyan_kume_GA95_alt', 'medyan_kume_GA95_ust', 'kume_sayisi', 'etkin_kume_sayisi', 'en_buyuk_kume_yuzde', 'kume_medyanlarinin_medyani_km', 'arti_yandaki_kume']] + [
        [k, a, o['N50'], o['N'], f(o['med']), f(o['mga'][0]), f(o['mga'][1]), o['kume'], f"{o['neff']:.1f}", f"{o['enb']:.0f}", f(o['kmed']), o['kpoz']] for (k, a), o in O.items()]
    t2 = T['tablo2_kapsama'] = [['bolge', 'W_km', 'secim_yarisi', 'sinama_yarisi', 'N_secim', 'N_sinama', 'secilen_ust_pay', 'sinama_kapsama_yuzde', 'simetrik_kapsama_yuzde', 'fark_yuzde_puan']]
    for a, b in BOLGE.items():
        o = O['EMSC 1 yıl', a]; h = o['t'] < np.datetime64(YARI)
        for s, i, j in ((o['d'][h], '1', '2'), (o['d'][~h], '2', '1')):
            q = o['d'][~h] if i == '1' else o['d'][h]; p = eniyi(s, b['W']); x, y = kapsama(q, b['W'], p), kapsama(q, b['W'], .5); o['fark' + i] = x - y
            t2.append([a, b['W'], i, j, len(s), len(q), f'{p:.2f}', f'{x:.1f}', f'{y:.1f}', f(x - y)])
    T['tablo3_pca'] = [['katalog', 'bolge', 'eksen_derece', 'uzama', 'kume_GA95_alt', 'kume_GA95_ust', 'fay_dogrultusu_derece', 'fark_derece', 'olcut']] + [
        [k, a, f"{o['az']:.0f}", f"{o['uz']:.2f}", f(o['aga'][0], 0), f(o['aga'][1], 0), f"{o['fay_az']:.0f}", f((o['az'] - o['fay_az'] + 90) % 180 - 90, 0) if olcut(o) else '', 'yazılır' if olcut(o) else 'yazılmaz'] for (k, a), o in O.items()]
    e1 = {s['bolge']: s for s in csv.DictReader(open(os.path.join(ESKI, 'asama2d_isaretli_uzaklik.csv'), encoding='utf-8'))}; e2 = {s['bolge']: s for s in csv.DictReader(open(os.path.join(ESKI, 'asama2d_kume_ekseni.csv'), encoding='utf-8'))}
    T['tablo4_onceki_tabloyla'] = [['bolge', 'N_50km_onceki', 'N_50km_bu', 'medyan_onceki_km', 'medyan_bu_km', 'eksen_onceki', 'eksen_bu', 'uzama_onceki', 'uzama_bu']] + [
        [a, e1[a]['N_50km'], o['N50'], f(float(e1[a]['medyan_km']), 2), f(o['med'], 2), e2[a]['kume_dogrultu_az'], f"{o['az']:.1f}", e2[a]['uzama_sqrt_l1_l2'], f"{o['uz']:.2f}"] for (k, a), o in O.items() if k[0] == 'A']
    # Bağımlılık: ortak pencerede EMSC olayının en yakın AFAD karşılığı (≤ 10 s) ve konum farkı
    t5 = T['tablo5_bagimlilik'] = [['bolge', 'N_EMSC_ortak_pencere', 'auth_AFAD_yuzde', 'AFAD_ile_ayni_konum_yuzde', 'auth_EMSC_olanlarda_ayni_konum_yuzde', 'auth_AFAD_1_yil_yuzde']]
    for a, b in BOLGE.items():
        pr = izdusum(b['m']); X, XA = pr(E['q']), pr(A['q']); ic = (np.hypot(*X.T) <= R_KM) & (E['m'] >= M_MIN); k = np.where(ic & (E['t'] >= A['t'].min()) & (E['t'] <= np.datetime64(AFAD_BIT)))[0]
        es = np.array([bool(((abs((A['t'] - E['t'][i]) / np.timedelta64(1, 's')) <= 10) & (np.hypot(*(XA - X[i]).T) < .1)).any()) for i in k]); au = E['auth'][k]
        O['bag', a] = dict(auth=100 * np.mean(au == 'AFAD'), ayni=100 * np.mean(es), ayni_e=100 * np.mean(es[au == 'EMSC'])); q = O['bag', a]
        t5.append([a, len(k), f"{q['auth']:.0f}", f"{q['ayni']:.0f}", f"{q['ayni_e']:.0f}", f"{100 * np.mean(E['auth'][ic] == 'AFAD'):.0f}"])
    t6 = T['tablo6_kume_tanimi'] = [['bolge', 'kume_km', 'kume_gun', 'kume_sayisi', 'etkin_kume_sayisi', 'medyan_GA95_alt', 'medyan_GA95_ust', 'eksen_GA95_alt', 'eksen_GA95_ust', 'pca_olcutu']]
    for a in BOLGE:
        o = O['EMSC 1 yıl', a]; o['tanim'] = {}
        for km, g in TANIMLAR:
            q = o if (km, g) == (KUME_KM, KUME_GUN) else olc(o['X'], o['d'], o['t'], km, g); o['tanim'][km, g] = q
            t6.append([a, km, g, q['kume'], f"{q['neff']:.1f}", f(q['mga'][0]), f(q['mga'][1]), f(q['aga'][0], 0), f(q['aga'][1], 0), 'yazılır' if olcut(q) else 'yazılmaz'])
    return T, O, meta


def md(t, ad): return '\n'.join(['| ' + ' | '.join(map(str, s)) + ' |' for s in (t[0], ['---'] * len(t[0]), *t[1:])]) + f'\n\nVeri: [`{ad}.csv`]({ad}.csv)'
def tr(x, n=1, isaret=True): return (f'{x:+.{n}f}' if isaret else f'{x:.{n}f}').replace('.', ',').replace('-', '−')


def eksen_yazimi(sec, a):
    """Eksenin raporlarda kullanılacak yazımı (karar: 2026-12-23); sayılar duyarlilik4_secim tablosundan."""
    s = {r['secim']: r for r in sec if r['bolge'] == a}; f = lambda M, R: s[f'M ≥ {M}, R {R} km, D 30 km']; az = f('1.0', 50)['eksen']
    if a == 'Malatya': v = [int(r['eksen']) for r in s.values()]; return f'**{az}°, seçime göre {min(v)}–{max(v)}°**'
    u = lambda R: f('1.0', R)['uzama'].replace('.', ',')
    assert f('1.0', 50)['pca_olcutu'] == 'yazılır' and all(f('1.0', R)['pca_olcutu'] == 'yazılmaz' for R in (30, 40))
    return f'**{az}° (koşullu)**: yalnız R = 50 km\'de ölçütü karşılıyor (uzama 40 km\'de {u(40)}; 30 km\'de {u(30)})'


def rapor(T, O, meta):
    y = os.path.join(BU, 'duyarlilik4_secim.csv')
    if not os.path.exists(y): raise SystemExit('duyarlilik4_secim.csv yok: önce kume_duyarlilik.py çalıştırılmalı')
    sec = list(csv.DictReader(open(y, encoding='utf-8')))
    E = {a: O['EMSC 1 yıl', a] for a in BOLGE}; A = {a: O['AFAD 17 gün', a] for a in BOLGE}; v = md
    yaz = [a for a in BOLGE if olcut(E[a])]; g = E['Muğla']; ma = E['Malatya']; t4 = {s[0]: s for s in T['tablo4_onceki_tabloyla'][1:]}
    kay = lambda o: o['mga'][0] > 0 or o['mga'][1] < 0
    bg = [O['bag', a] for a in BOLGE]; ara = lambda k: f'%{min(q[k] for q in bg):.0f}–{max(q[k] for q in bg):.0f}'
    deg = [a for a in BOLGE if len({olcut(q) for q in E[a]['tanim'].values()}) > 1]; degm = [a for a in BOLGE if len({kay(q) for q in E[a]['tanim'].values()}) > 1]
    return f'''<!-- Bu dosya asimetri_pca.py tarafından üretilir; elle düzenlemeyin. -->
# Fay koridorlarında asimetri ve PCA ekseni denetimi

**Karar (2026-12-23, [#240](https://github.com/aliosmanoncel/EQ-LiveTurkiye/pull/240) ile güncellendi):** Malatya koridoru asimetriktir: fay izinin kuzeyinde 18 km, güneyinde 11 km (toplam 29 km; önceki simetrik koridor 10 + 10 km). Muradiye, Sındırgı ve Muğla simetrik kalır. PCA ekseni yalnız uzama ≥ {UZAMA_ESIK:.0f} ve küme bazlı %95 güven aralığı (GA) ±{GA_ESIK:.0f}° içindeyse yazılır; 1 yıllık EMSC kataloğunda ölçütü karşılayan bölgeler: **{', '.join(yaz) or 'yok'}**. Eksenler şu notlarla yazılır:

- **Malatya:** {eksen_yazimi(sec, 'Malatya')}.
- **Muğla:** {eksen_yazimi(sec, 'Muğla')}.

> **Okumadan önce üç sınır**
>
> 1. **Kataloglar bağımsız değil.** EMSC'nin Türkiye kayıtlarının çoğu AFAD aktarımıdır: ortak pencerede EMSC olaylarının {ara('ayni')}'i AFAD'la aynı konumdadır (< 0,1 km; Tablo 5). `auth` alanı bunu eksik gösterir ({ara('auth')}). İki katalogda aynı kaymayı görmek bağımsız doğrulama sayılmaz; ortak bir konum hatası ikisinde de görünür. EMSC bölgesel omurga olarak kullanılır, bağımsız konum referansı olarak değil. Bu tercihin gerekçesi ve Malatya kaymasının KOERI konumlarıyla sınanması: **[KOERI.md](KOERI.md)**.
> 2. **Sonuç küme tanımına ({KUME_KM:.0f} km, {KUME_GUN:.0f} gün) bağlıdır.** Bütün güven aralıkları ve etkin küme sayıları bu tanımla hesaplandı. Tanım ayrıca sınandı (42 tanımlı ızgara, GK74 ve en yakın komşu): **[DUYARLILIK.md](DUYARLILIK.md)**. PCA eksenleri o belgedeki kayıtlarla birlikte okunmalıdır.
> 3. **Malatya olay sayısı farkı açıklanmadı.** Önceki tablo {t4['Malatya'][1]}, bu hesap {t4['Malatya'][2]} olay buluyor. Olası neden AFAD'ın sonradan yaptığı revizyonlardır; bu **doğrulanmamış bir hipotezdir** ve ileride bakılacaktır.

## Yeniden üretme

```
python analysis/2026-12-23_asimetri_pca/asimetri_pca.py             # tablolar + bu rapor
python analysis/2026-12-23_asimetri_pca/asimetri_pca.py --dogrula   # depodakilerle aynı mı
```

Ağ gerekmez; yalnız `numpy` gerekir. Eksen notlarındaki sayılar `duyarlilik4_secim.csv` dosyasından okunur (üreten: `kume_duyarlilik.py`); her şeyi sıfırdan üretmek için önce o betik çalıştırılır. Tablolar ve metindeki ölçüm sayıları betikten gelir. Girdiler:
- **EMSC:** `{EMSC_CSV}`, {meta['olay']} olay, çekim {meta['cekim']}; sorgu adresleri ve SHA-256 `{EMSC_META}` içinde.
- **AFAD:** depodaki ham arşiv (`data/arsiv/afad/ham`), 2026-12-05 – {AFAD_BIT.replace('T', ' ')} UTC, her olayın {AFAD_ALINMA[:10]} 00:00 UTC'den önce arşive alınmış son sürümü (`alinma_zamani`). Sonradan eklenen kayıt ve sürümler bilerek okunmaz; rapor böylece arşiv büyüse de aynı kalır.
- **Fay izleri:** MTA TDFH-2026 (`data/turkiye_diri_fay_mta2026.geojson`).

## Yöntem

- **Seçim:** M ≥ {M_MIN:.1f}, bölge merkezine ≤ {R_KM:.0f} km, seçili faya ≤ {D_KM:.0f} km. Merkez ve fay listesi koridor presetleriyle aynıdır. W (toplam genişlik) da aynıdır; tek fark Malatya'dır: buradaki sınama [#240](https://github.com/aliosmanoncel/EQ-LiveTurkiye/pull/240) öncesindeki W = 20 km ile yapıldı.
- **İşaretli uzaklık:** en yakın fay parçasına dik uzaklık; + izin kuzeyi (K–G izlerde batısı).
- **Küme GA'sı:** Artçılar bağımsız olmadığından olaylar değil kümeler yinelemeli çekilir ({B} tekrar, tohum {TOHUM}). Küme: iki olay ≤ {KUME_KM:.0f} km ve ≤ {KUME_GUN:.0f} gün ise bağlı (tek bağlantı). Etkin küme sayısı = N² / Σnᵢ².
- **Kapsama sınaması:** Üst pay yılın bir yarısında seçilir, öteki yarısında W değişmeden sınanır (bölünme {YARI}).
- **PCA:** olay konumlarının asal ekseni; uzama = √(λ₁/λ₂). Fay doğrultusu, parçaların uzunluk ağırlıklı eksenel ortalamasıdır; birden çok fay varsa hepsinin ortalamasıdır.

## 1. Asimetri

{v(T['tablo1_asimetri'], 'tablo1_asimetri')}

- 1 yıllık EMSC'de medyan kayması küme GA'sına göre sıfırdan ayrılan bölgeler: {', '.join(a for a in BOLGE if kay(E[a])) or 'yok'}. Ayrılmayanlar: {', '.join(a for a in BOLGE if not kay(E[a])) or 'yok'}.
- **Muradiye ve Sındırgı** tek bir dizinin ağırlığındadır (etkin küme {tr(E['Muradiye']['neff'], 1, False)} ve {tr(E['Sındırgı']['neff'], 1, False)}); sonuç bölgenin değil o dizinin özelliği olabilir. Bu kadar az etkin kümede önyükleme aralığı da güvenilir değildir.
- **Malatya:** kayma çok sayıda kümede görülür ({ma['kpoz']}/{ma['kume']} küme + yanda; etkin küme {tr(ma['neff'], 0, False)}).
- **Muğla:** olay medyanı {tr(g['med'])} km, küme medyanlarının medyanı yalnız {tr(g['kmed'])} km; en büyük küme olayların %{g['enb']:.0f}'i. Kayma Gökova Fay Zonu'nun asimetrisinden çok kuzeydeki ayrı bir kaynağı yansıtıyor olabilir; bu bir yorumdur, sınanmadı.

## 2. Asimetrik koridor daha çok olay kapsar mı?

{v(T['tablo2_kapsama'], 'tablo2_kapsama')}

- İki yönde fark (yüzde puan): {'; '.join(f"{a} {tr(E[a]['fark1'])} / {tr(E[a]['fark2'])}" for a in BOLGE)}.
- **Karar:** Malatya asimetrik (kuzey 18 / güney 11 km, [#240](https://github.com/aliosmanoncel/EQ-LiveTurkiye/pull/240)); Muradiye, Sındırgı ve Muğla simetrik kalır. En büyük kazanç Muğla'dadır, ancak tek küme baskınlığı nedeniyle pay kaydırılmaz.
- **Malatya kararının dayanağı bu tablo değildir.** W = 20 km sabitken payı kaydırmanın Malatya'da kazancı küçüktür ({tr(E['Malatya']['fark1'])} / {tr(E['Malatya']['fark2'])} puan). Karar, kuzeye kaymaya ve olayların en dar %90 aralığına (−11,2 … +18,3 km; 1 yıllık EMSC, bütün büyüklükler; [#240](https://github.com/aliosmanoncel/EQ-LiveTurkiye/pull/240)) dayanır; koridor yalnız kaydırılmadı, toplam genişliği de 20 km'den 29 km'ye çıkarıldı. Yeni genişlik bu raporda ayrıca sınanmadı.

## 3. PCA ekseni

{v(T['tablo3_pca'], 'tablo3_pca')}

- **Ölçüt:** uzama ≥ {UZAMA_ESIK:.0f} **ve** GA'nın iki ucu da ±{GA_ESIK:.0f}° içinde. Karşılanmayan satırda eksen yorumlanmaz ve fay farkı yazılmaz.
- **Yazım:** Malatya {eksen_yazimi(sec, 'Malatya')}; Muğla {eksen_yazimi(sec, 'Muğla')}. Dayanak: [DUYARLILIK.md](DUYARLILIK.md).
- 17 günlük AFAD penceresinde ölçütü karşılayanlar: {', '.join(a for a in BOLGE if olcut(A[a])) or 'yok'}. Karar 1 yıllık veriye göre verilir.
- Eksen, {R_KM:.0f} km'lik daire ve ≤ {D_KM:.0f} km fay uzaklığı içindeki bütün kaynakların ortak eksenidir; tek bir fayın doğrultusu olarak okunmamalıdır.

## 4. Katalog bağımlılığı

{v(T['tablo5_bagimlilik'], 'tablo5_bagimlilik')}

- EMSC olayı, AFAD'da ≤ 10 s ve < 0,1 km içinde bir karşılık varsa "aynı konum" sayılır. 17 günlük ortak pencere içindir; yılın tamamına genellenmesi varsayımdır.
- `auth` = EMSC olan kayıtların da {ara('ayni_e')}'i AFAD'la aynı konumdadır; yalnız `auth` alanına bakmak bağımlılığı olduğundan küçük gösterir.

## 5. Küme tanımına ön bakış (tam sınama: [DUYARLILIK.md](DUYARLILIK.md))

{v(T['tablo6_kume_tanimi'], 'tablo6_kume_tanimi')}

- PCA kararı tanıma göre değişen: {', '.join(deg) or 'yok'}. Medyan kaymasının sıfırdan ayrılması tanıma göre değişen: {', '.join(degm) or 'yok'}.
- Geniş tanımlarda (10 km) tek bağlantı komşu kümeleri zincirleme birleştirir: Malatya'da etkin küme sayısı {tr(ma['tanim'][5, 3]['neff'], 0, False)}'ten {tr(ma['tanim'][10, 7]['neff'], 1, False)}'e iner. Etkin küme 1'e yaklaşınca önyükleme aralığı anlamını yitirir; değişimin ne kadarının gerçek, ne kadarının zincirlenme olduğu bu tabloyla ayrılamaz.

## 6. Önceki tabloyla karşılaştırma

Aynı AFAD penceresi; önceki değerler `analysis/2026-12-23_asama2d_fay_uzakligi`. O tabloların üretici betiği depoda yoktur; buradaki hesap bağımsız bir uygulamadır.

{v(T['tablo4_onceki_tabloyla'], 'tablo4_onceki_tabloyla')}

## Açık maddeler

- [x] Küme tanımının duyarlılık sınaması: [DUYARLILIK.md](DUYARLILIK.md).
- [ ] Malatya {t4['Malatya'][1]} / {t4['Malatya'][2]} farkının nedeni (hipotez: AFAD revizyonları; doğrulanmadı).
- [ ] Muğla'da kuzeydeki baskın kümenin hangi yapıyla ilişkili olduğu.
- [x] Malatya kaymasının KOERI konumlarıyla sınanması: [KOERI.md](KOERI.md).
- [ ] Öteki bölgelerin KOERI konumlarıyla sınanması; ortak istasyon ve fay geometrisi etkisi.
'''


if __name__ == '__main__':
    GEO = json.load(open(FAY, encoding='utf-8'))['features']; T, O, meta = hesapla(); C = {}
    for ad, t in T.items(): s = io.StringIO(); csv.writer(s, lineterminator='\n').writerows(t); C[ad + '.csv'] = s.getvalue()
    C['RAPOR.md'] = rapor(T, O, meta)
    if '--dogrula' in sys.argv:
        f = [a for a, m in C.items() if not os.path.exists(os.path.join(BU, a)) or open(os.path.join(BU, a), encoding='utf-8', newline='').read() != m]
        print('AYNI: ' + ', '.join(C) if not f else 'FARKLI: ' + ', '.join(f)); sys.exit(1 if f else 0)
    for a, m in C.items(): open(os.path.join(BU, a), 'w', encoding='utf-8', newline='').write(m)
    print('yazıldı: ' + ', '.join(C))
