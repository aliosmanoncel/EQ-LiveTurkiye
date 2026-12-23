#!/usr/bin/env python3
"""Küme tanımının duyarlılık sınaması: uzaklık–süre ızgarası (tek bağlantı), GK74 pencereleri ve en yakın komşu (Zaliapin).

    python analysis/2026-12-23_asimetri_pca/kume_duyarlilik.py             tabloları ve DUYARLILIK.md'yi yeniden üretir (ağ gerekmez, yalnız numpy)
    python analysis/2026-12-23_asimetri_pca/kume_duyarlilik.py --dogrula   yeniden üretir, depodakilerle karşılaştırır (fark varsa çıkış 1)

Veri, seçim, işaretli uzaklık, önyükleme ve PCA ölçütü asimetri_pca.py ile aynıdır. DUYARLILIK.md elle düzenlenmez.
"""
import csv, io, json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import numpy as np
import asimetri_pca as ap
sys.path.insert(0, os.path.join(ap.KOK, 'scripts'))
from decluster_gk74 import decluster

KM, GUN = (1, 2, 3, 5, 7, 10, 15), (.5, 1, 3, 7, 14, 30)
NEFF_ESIK = 5.0                      # önyüklemenin anlamlı sayılması için en az etkin küme (öneri; PCA ölçütünün parçası değildir)
B_IZGARA = 1000
NN_B, NN_DF, NN_ETA = 1.0, 1.6, -5.0  # en yakın komşu: b, fraktal boyut, log10 η eşiği


def gk74(X, t, m):
    """Sitedeki GK74 kuralı (scripts/decluster_gk74.py): işaretsiz her olay ileri zamana kendi penceresini açar, içindeki daha küçük olayları alır.
    Artçı pencere açmadığı için kümeler zincirlenmez; küme çapı ana olayın D(M) penceresiyle sınırlıdır."""
    g = (t - t[0]) / np.timedelta64(86400, 's'); n = len(m); lab = np.full(n, -1); c = 0
    for i in range(n):
        if lab[i] >= 0: continue
        T = 10 ** (.032 * m[i] + 2.7389 if m[i] >= 6.5 else .5409 * m[i] - .547); D = 10 ** (.1238 * m[i] + .983); lab[i] = c
        j = np.arange(i + 1, np.searchsorted(g, g[i] + T, 'right')); j = j[(lab[j] < 0) & (m[j] < m[i])]; lab[j[np.hypot(*(X[j] - X[i]).T) <= D]] = c; c += 1
    return lab


def yakin_komsu(X, t, m, esik):
    """Zaliapin vd. (2008): her olayın η = Δt·r^df·10^(−b·M) uzaklığı en küçük olan ÖNCEKİ olaya bağı; log10 η ≥ eşik olan bağlar kesilir."""
    g = (t - t[0]) / np.timedelta64(1, 's') / 31557600; n = len(m); eb = np.full(n, -1); e = np.full(n, np.inf)
    for i in range(1, n):
        dt = np.maximum(g[i] - g[:i], 1 / 31557600); r = np.maximum(np.hypot(*(X[:i] - X[i]).T), .1); v = np.log10(dt) + NN_DF * np.log10(r) - NN_B * m[:i]; eb[i] = v.argmin(); e[i] = v[eb[i]]
    kok = np.arange(n)
    for i in range(1, n):
        if e[i] < esik: kok[i] = kok[eb[i]]
    return np.unique(kok, return_inverse=True)[1], e


def iki_tepe(e):
    """log10 η için iki bileşenli Gauss karışımı (EM); bileşenlerin eşit olasılıklı olduğu değer. Ayrım yoksa None."""
    x = e[np.isfinite(e)]; mu = np.percentile(x, [20, 80]); s = np.full(2, x.std() / 2); w = np.full(2, .5); f = lambda y: w * np.exp(-((y[:, None] - mu) / s) ** 2 / 2) / s
    for _ in range(500): p = f(x); p /= p.sum(1, keepdims=True); k = p.sum(0); mu = (p * x[:, None]).sum(0) / k; s = np.sqrt((p * (x[:, None] - mu) ** 2).sum(0) / k); w = k / len(x)
    i = mu.argsort(); y = np.linspace(*mu[i], 2001); q = f(y); z = np.where(q[:, i[0]] <= q[:, i[1]])[0]; return (float(y[z[0]]), abs(mu[1] - mu[0]) / s.max(), [float(v) for v in mu[i]]) if len(z) else None


def olc(o, lab):
    r = ap.olc(o['X'], o['d'], o['t'], lab=lab); n = np.bincount(lab); C = np.array([np.bincount(lab, o['X'][:, i]) / n for i in (0, 1)]).T
    s = np.lexsort((np.arange(len(lab)), -o['m'], lab)); ana = s[np.unique(lab[s], return_index=True)[1]]
    r['kaz'], r['kuz'] = ap.pca(C); r['naz'], r['nuz'] = ap.pca(o['X'][ana]); r['cap'] = max(float(np.hypot(*(o['X'][lab == k] - C[k]).T).max()) for k in np.argsort(-n)[:5]); return r


def hesapla():
    E, _ = ap.emsc(); O = {}
    for a, b in ap.BOLGE.items():
        pr = ap.izdusum(b['m']); X = pr(E['q']); S = ap.fay_parcalari(b, pr); k = (np.hypot(*X.T) <= ap.R_KM) & (E['m'] >= ap.M_MIN); d = ap.isaretli(X[k], S); y = abs(d) <= ap.D_KM
        o = O[a] = dict(X=X[k][y], d=d[y], t=E['t'][k][y], m=E['m'][k][y], S=S, fay=ap.uzunluk_az(S), tan=[]); o['az'], o['uz'] = ap.pca(o['X'])
        for km in KM:
            for g in GUN: o['tan'].append(('tek bağlantı', f'{km} km / {g:g} gün', olc(o, ap.kumele(o['X'], o['t'], km, g))))
        o['gk'] = gk74(o['X'], o['t'], o['m']); o['tan'].append(('GK74', 'D(M), T(M)', olc(o, o['gk'])))
        lab, e = yakin_komsu(o['X'], o['t'], o['m'], NN_ETA); o['tan'].append(('en yakın komşu', f'log10 η < {NN_ETA:.1f}', olc(o, lab))); o['nn'] = q = iki_tepe(e)
        if q: o['tan'].append(('en yakın komşu', f'log10 η < {q[0]:.1f} (karışım)', olc(o, yakin_komsu(o['X'], o['t'], o['m'], q[0])[0])))
        # Seçim: açının kendisi yalnız seçim değişince değişir
        o['sec'] = []
        for mm, R, D in [(1, 50, 30), (1.5, 50, 30), (2, 50, 30), (2.5, 50, 30), (1, 40, 30), (1, 30, 30), (1, 50, 20), (1, 50, 15)]:
            z = (o['m'] >= mm) & (np.hypot(*o['X'].T) <= R) & (abs(o['d']) <= D); G = np.stack(np.meshgrid(np.arange(-R, R + .1, 1.), np.arange(-R, R + .1, 1.)), -1).reshape(-1, 2); G = G[np.hypot(*G.T) <= R]; G = G[abs(ap.isaretli(G, S)) <= D]
            o['sec'].append((f'M ≥ {mm:.1f}, R {R} km, D {D} km', ap.olc(o['X'][z], o['d'][z], o['t'][z]), *ap.pca(G)))
        lab = ap.kumele(o['X'], o['t']); z = lab != np.bincount(lab).argmax(); h = o['t'] < np.datetime64(ap.YARI)
        for ad, z in (('en büyük küme çıkarılmış (5 km / 3 gün)', z), ('yılın ilk yarısı', h), ('yılın ikinci yarısı', ~h)): o['sec'].append((ad, ap.olc(o['X'][z], o['d'][z], o['t'][z]), None, None))
        # Çapraz denetim: depodaki GK74 betiği (haversine) ile artçı bayrakları
        q = E['q'][k][y]; ev = [dict(time=str(a_), mag=float(b_), lat=float(c_[0]), lon=float(c_[1])) for a_, b_, c_ in zip(o['t'], o['m'], q)]
        f = np.ones(len(ev), bool); f[np.unique(o['gk'], return_index=True)[1]] = False; o['gkfark'] = int((f != np.array(decluster(ev)[1])).sum())
    return O


def sap(v, m): return [(x - m + 90) % 180 - 90 for x in v]
f1 = lambda x: f'{x:+.1f}'
f0 = lambda x: f'{x:+.0f}'
def tablolar(O):
    T = {}
    T['duyarlilik1_tanimlar'] = [['bolge', 'yontem', 'tanim', 'kume_sayisi', 'etkin_kume_sayisi', 'en_buyuk_kume_yuzde', 'medyan_GA95_alt', 'medyan_GA95_ust', 'eksen_GA95_alt', 'eksen_GA95_ust', 'eksen_onyukleme_SS', 'kume_agirlikli_eksen', 'kume_agirlikli_uzama', 'ana_olay_ekseni', 'ana_olay_uzama', 'pca_olcutu']] + [
        [a, y, ad, q['kume'], f"{q['neff']:.1f}", f"{q['enb']:.0f}", f1(q['mga'][0]), f1(q['mga'][1]), f1(q['aga'][0]), f1(q['aga'][1]), f"{q['asd']:.1f}", f"{q['kaz']:.0f}", f"{q['kuz']:.2f}", f"{q['naz']:.0f}", f"{q['nuz']:.2f}", 'yazılır' if ap.olcut(q) else 'yazılmaz'] for a, o in O.items() for y, ad, q in o['tan']]
    t = T['duyarlilik2_karar'] = [['bolge', 'izgara_yazilir', 'izgara_etkin_kume_5_ustu', 'GK74', 'en_yakin_komsu_eta_-5', 'en_yakin_komsu_karisim_esigi']]
    for a, o in O.items():
        g = [q for y, _, q in o['tan'] if y == 'tek bağlantı']; h = [q for q in g if q['neff'] >= NEFF_ESIK]; w = lambda q: f"{'yazılır' if ap.olcut(q) else 'yazılmaz'} (etkin {q['neff']:.1f})"; r = [q for y, _, q in o['tan'] if y != 'tek bağlantı']
        o['sayi'] = (sum(map(ap.olcut, g)), len(g), sum(map(ap.olcut, h)), len(h)); t.append([a, '%d/%d' % o['sayi'][:2], '%d/%d' % o['sayi'][2:], w(r[0]), w(r[1]), w(r[2]) + f" (η {o['nn'][0]:.1f})" if len(r) > 2 else '—'])
    t = T['duyarlilik3_aci_kararliligi'] = [['bolge', 'aci', 'neyi_degistirince', 'n', 'eksenel_ortalama', 'SS', 'en_kucuk', 'en_buyuk', 'aralik_genisligi']]
    for a, o in O.items():
        g = [q for y, _, q in o['tan']]; h = [q for q in g if q['neff'] >= NEFF_ESIK]; o['kar'] = {}
        for ad, ne, v in (('bütün olaylar', 'küme tanımı (açı tanımdan bağımsızdır)', [o['az']] * len(g)), ('küme ağırlıklı', 'küme tanımı, tümü', [q['kaz'] for q in g]), ('küme ağırlıklı', 'küme tanımı, etkin küme ≥ 5', [q['kaz'] for q in h]),
                          ('yalnız ana olaylar', 'küme tanımı, tümü', [q['naz'] for q in g]), ('yalnız ana olaylar', 'küme tanımı, etkin küme ≥ 5', [q['naz'] for q in h]), ('bütün olaylar', 'seçim (M, R, D, yarı yıl, en büyük küme)', [x[1]['az'] for x in o['sec']])):
            if len(v) < 2: t.append([a, ad, ne, len(v)] + [''] * 5); continue
            m, sd = ap.eksenel(v); e = sap(v, m); o['kar'][ad, ne] = (m + min(e), m + max(e), sd); t.append([a, ad, ne, len(v), f'{m:.0f}', f'{sd:.1f}', f'{m + min(e):.0f}', f'{m + max(e):.0f}', f'{max(e) - min(e):.0f}'])
    T['duyarlilik4_secim'] = [['bolge', 'secim', 'N', 'etkin_kume_sayisi', 'eksen', 'uzama', 'eksen_GA95_alt', 'eksen_GA95_ust', 'pca_olcutu', 'bos_pencere_ekseni', 'bos_pencere_uzamasi']] + [
        [a, ad, q['N'], f"{q['neff']:.1f}", f"{q['az']:.0f}", f"{q['uz']:.2f}", f1(q['aga'][0]), f1(q['aga'][1]), 'yazılır' if ap.olcut(q) else 'yazılmaz', '' if pz is None else f'{pz:.0f}' if pu >= 1.05 else 'tanımsız', '' if pu is None else f'{pu:.2f}'] for a, o in O.items() for ad, q, pz, pu in o['sec']]
    return T


def matris(o):
    q = {ad: r for y, ad, r in o['tan'] if y == 'tek bağlantı'}
    return ap.md([['uzaklık \\ süre'] + [f'{g:g} gün' for g in GUN]] + [[f'{km} km'] + [f"{'✓' if ap.olcut(r) else '✗'} ({f0(r['aga'][0])} / {f0(r['aga'][1])}; {r['neff']:.0f})" for r in (q[f'{km} km / {g:g} gün'] for g in GUN)] for km in KM], 'duyarlilik1_tanimlar')


def rapor(T, O):
    tr = ap.tr; ma, mu = O['Malatya'], O['Muğla']; kr = lambda o, k: next(v for (x, y), v in o['kar'].items() if (x, y) == k); y5 = 'küme tanımı, etkin küme ≥ 5'; sc = ('bütün olaylar', 'seçim (M, R, D, yarı yıl, en büyük küme)')
    ar = lambda o, k: '%.0f–%.0f°' % kr(o, k)[:2]; gz = lambda o: [q for y, _, q in o['tan'] if y == 'GK74'][0]; pen = lambda o: o['sec'][0][2]; sd = lambda o: [q['asd'] for _, _, q in o['tan'] if q['neff'] >= NEFF_ESIK]
    dus = [f"{ad} (uzama {tr(q['uz'], 2, False)}, GA {tr(q['aga'][0], 0)} / {tr(q['aga'][1], 0)})" for ad, q, _, _ in mu['sec'] if not ap.olcut(q)]; dusm = [f"{ad} (uzama {tr(q['uz'], 2, False)}, GA {tr(q['aga'][0], 0)} / {tr(q['aga'][1], 0)})" for ad, q, _, _ in ma['sec'] if not ap.olcut(q)]
    oteki = [f"{a}, {ad}" for a, o in O.items() if a not in ('Malatya', 'Muğla') for ad, q, _, _ in o['sec'] if ap.olcut(q)]; sv = lambda o, k: tr(next(q['az'] for ad, q, _, _ in o['sec'] if k in ad), 0, False); pw = lambda o, k: tr(next(z for ad, _, z, _ in o['sec'] if k in ad), 0, False)
    diger = [f"{a} {o['sayi'][0]}/{o['sayi'][1]}" for a, o in O.items() if a not in ('Malatya', 'Muğla')]
    sec = [dict(zip(T['duyarlilik4_secim'][0], map(str, r))) for r in T['duyarlilik4_secim'][1:]]
    return f'''<!-- Bu dosya kume_duyarlilik.py tarafından üretilir; elle düzenlemeyin. -->
# Küme tanımının duyarlılık sınaması

[RAPOR.md](RAPOR.md) içindeki açık sınırın (küme tanımı: 5 km, 3 gün) sınanması. Veri, seçim ve PCA ölçütü (uzama ≥ 2 **ve** küme GA95 ±15° içinde) aynıdır; yalnız 1 yıllık EMSC kullanılır.

## Sonuç

- **Malatya: eksen kararı sağlam.** Izgaranın {ma['sayi'][0]}/{ma['sayi'][1]} tanımında, GK74'te ve en yakın komşuda eksen yazılır. Yazılmayan {ma['sayi'][1] - ma['sayi'][0]} tanımın hepsinde etkin küme sayısı {tr(max(q['neff'] for y, _, q in ma['tan'] if y == 'tek bağlantı' and not ap.olcut(q)), 1, False)} ya da altındadır: tek bağlantı olayların neredeyse tümünü zincirleyip tek kümeye toplar ve önyükleme anlamını yitirir. **Açının değeri ise yarıçapa bağlıdır:** R = 50 km'de {tr(ma['az'], 0, False)}°, R = 30–40 km'de {sv(ma, 'R 40')}–{sv(ma, 'R 30')}°; bu kayma küme GA'sından ({tr(ma['sec'][0][1]['aga'][0], 0)} / {tr(ma['sec'][0][1]['aga'][1], 0)}°) büyüktür.
- **Muğla: karar küme tanımına dayanıklı, seçime duyarlı.** Izgaranın {mu['sayi'][0]}/{mu['sayi'][1]} tanımında, GK74'te ve en yakın komşuda yazılır. Ancak şu seçimlerde ölçüt karşılanmaz: {'; '.join(dus) or 'yok'}. Yani uzama, dairenin dış kesimindeki kümelere bağlıdır. Açı ise kararlıdır ({ar(mu, sc)}).
- **Muradiye ve Sındırgı** hiçbir küme tanımında ölçütü karşılamaz ({', '.join(diger)}). Seçim değişince karşılayan durumlar: {'; '.join(oteki) or 'yok'}.

**Eksenler nasıl yazılır (karar, 2026-12-23):**

| Bölge | Yazım |
| --- | --- |
| Malatya | {ap.eksen_yazimi(sec, 'Malatya')} |
| Muğla | {ap.eksen_yazimi(sec, 'Muğla')} |

"Etkin küme ≥ {NEFF_ESIK:.0f}" sınırı bu kararın ve PCA ölçütünün parçası **değildir**: sonuçlar görüldükten sonra, yalnız okuma kolaylığı için konmuştur (bkz. Yöntem).

## Yöntem

- **Izgara:** tek bağlantı, {len(KM)} uzaklık × {len(GUN)} süre = {len(KM) * len(GUN)} tanım; {B_IZGARA} önyükleme.
- **GK74:** sitedeki kural (`scripts/decluster_gk74.py`): her işaretsiz olay ileri zamana D(M), T(M) penceresini açar, artçı pencere açmaz. **Zincirlenmeyen yöntem budur.** Bu uygulama ile depodaki betiğin artçı bayrakları arasındaki fark: {', '.join(f"{a} {o['gkfark']}/{len(o['d'])}" for a, o in O.items())} olay (düzlem ve küre uzaklığı farkı).
- **En yakın komşu:** Zaliapin vd. (2008), η = Δt·r^{NN_DF}·10^(−{NN_B:.0f}·M); sabit eşik log10 η = {NN_ETA:.0f} ve her bölge için iki bileşenli karışımdan eşik. Bağ büyüklüğe göre ölçeklenir ama olaydan olaya sürebilir; zincirlenmeyi azaltır, tümüyle önlemez.
- **Etkin küme ≥ {NEFF_ESIK:.0f}** sınırı yalnız okuma kolaylığı içindir, sonuçlar görüldükten sonra konmuştur ve PCA ölçütünün parçası **değildir**. GK74'te Malatya'nın etkin küme sayısı ({tr(gz(ma)['neff'], 1, False)}) bu sınırın hemen altındadır.
- **Hangi açı?** Bütün olaylardan hesaplanan eksen küme tanımına bağlı değildir; tanım yalnız belirsizliğini değiştirir. Açının savrulmasını görmek için üç açı daha hesaplandı: küme ağırlıklı (her küme bir nokta), yalnız ana olaylar ve değişen seçimle bütün olaylar.

## 1. Karar: tanıma göre

{ap.md(T['duyarlilik2_karar'], 'duyarlilik2_karar')}

**Malatya** (✓ yazılır; parantezde eksen GA95 ve etkin küme sayısı)

{matris(ma)}

**Muğla**

{matris(mu)}

## 2. Açı ne kadar savruluyor?

{ap.md(T['duyarlilik3_aci_kararliligi'], 'duyarlilik3_aci_kararliligi')}

- **Malatya:** etkin küme ≥ 5 olan tanımlarda küme ağırlıklı eksen {ar(ma, ('küme ağırlıklı', y5))}, ana olay ekseni {ar(ma, ('yalnız ana olaylar', y5))}; seçim değişince {ar(ma, sc)}. Önyükleme SS'si bu tanımlarda {tr(min(sd(ma)), 1, False)}–{tr(max(sd(ma)), 1, False)}°.
- **Muğla:** aynı sırayla {ar(mu, ('küme ağırlıklı', y5))}, {ar(mu, ('yalnız ana olaylar', y5))} ve {ar(mu, sc)}; önyükleme SS'si {tr(min(sd(mu)), 1, False)}–{tr(max(sd(mu)), 1, False)}°.
- "Tümü" satırlarındaki büyük savrulma, birkaç kümeye inen tanımlardan gelir; ör. Malatya'da 10 km / 7 gün tanımında küme ağırlıklı desen neredeyse yuvarlaktır (uzama {tr(next(q['kuz'] for _, ad, q in ma['tan'] if ad == '10 km / 7 gün'), 2, False)}) ve açısı tanımsızdır.
- Küme GA'sı yalnız örneklemeyi ölçer. Seçimden gelen savrulma GA'dan büyük olabildiği için eksen, GA'sının yanında seçim aralığıyla verilmelidir.

## 3. Seçim değişince

{ap.md(T['duyarlilik4_secim'], 'duyarlilik4_secim')}

- R: merkezden uzaklık, D: faya uzaklık. Küme tanımı burada 5 km / 3 gündür. "Boş pencere": aynı seçim alanına düzgün dağılmış noktaların ekseni; seçim biçiminin tek başına ürettiği yönü gösterir.
- Malatya'da ölçütü karşılamayan seçim: {'; '.join(dusm) or 'yok'}. Eksen boş pencereden {tr(abs(sap([ma['az']], pen(ma))[0]), 0, False)}° ayrıdır.
- **Muğla ve pencere etkisi:** varsayılan seçimde eksen ({tr(mu['az'], 0, False)}°) boş pencerenin ekseniyle ({tr(pen(mu), 0, False)}°) neredeyse aynıdır. Yine de pencere tek açıklama değildir: tek başına yalnız {tr(mu['sec'][0][3], 2, False)} uzama üretir (gözlenen {tr(mu['uz'], 2, False)}) ve D 15 km'ye indirilince pencere ekseni {pw(mu, 'D 15')}°'ye dönerken deprem ekseni {sv(mu, 'D 15')}°'de kalır.
- R daha büyük alınarak sınanamadı: veri 50 km'lik daire için çekildi.

## Sınırlar

- EMSC ve AFAD bağımsız değildir (RAPOR.md); bu sınama konum hatasını değil küme tanımını sınar.
- Kümeler seçim alanı içinde kurulur; alan dışındaki bağlar görülmez (kenar etkisi).
- En yakın komşu için b = {NN_B:.0f} ve df = {NN_DF} sabit alındı; bölgeye göre kestirilmedi. Karışım eşiği, iki tepe zayıf ayrıldığında (ör. Sındırgı) güvenilir değildir.
'''


if __name__ == '__main__':
    ap.GEO = json.load(open(ap.FAY, encoding='utf-8'))['features']; ap.B = B_IZGARA; O = hesapla(); T = tablolar(O); C = {}
    for ad, t in T.items(): s = io.StringIO(); csv.writer(s, lineterminator='\n').writerows(t); C[ad + '.csv'] = s.getvalue()
    C['DUYARLILIK.md'] = rapor(T, O)
    if '--dogrula' in sys.argv:
        f = [a for a, m in C.items() if not os.path.exists(os.path.join(ap.BU, a)) or open(os.path.join(ap.BU, a), encoding='utf-8', newline='').read() != m]
        print('AYNI: ' + ', '.join(C) if not f else 'FARKLI: ' + ', '.join(f)); sys.exit(1 if f else 0)
    for a, m in C.items(): open(os.path.join(ap.BU, a), 'w', encoding='utf-8', newline='').write(m)
    print('yazıldı: ' + ', '.join(C))
