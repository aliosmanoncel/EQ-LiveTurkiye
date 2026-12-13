# -*- coding: utf-8 -*-
"""
ftls_asama1.py — FTLS Aşama 1 bilimsel referans uygulaması (Python; EQ-Live JS'den ÖNCE).

Protokol: Gulia vd. (2024, SRL 95(6) 3579–3592, doi:10.1785/0220240163), adım 1–7,
kullanıcı kararları K1–K5 (2026-12-12) ile. Bu modül:
  * mevcut Omori–Utsu, p, c, K, b(t), Mc hesaplarına DOKUNMAZ (bağımsız dosya);
  * index.html / EQ-Live koduna bağlanmaz;
  * Türkiye kataloğu için T0 ve Mc_overall VARSAYILAN DEĞER İÇERMEZ (kaynak araştırması bekliyor).

Kaynağı doğrulanmış sabitler
  - Wells & Coppersmith (1994) Tablo 2A, log10(RLD)=a+bM, log10(RW)=a+bM (tam metin).
  - Tektonik stil (Gulia vd. 2024 adım 3; yazarların kodu FTLS_analysis/code/pyftls/vannucci.py):
    P/T/B dalımı ≥ 60° → NR / TH / SS, aksi hâlde genel ('ALL'). Seçenek: Frohlich (1992, PEPI 75,
    s.196; Frohlich & Apperson 1992'ye atıfla) — ters için T > 50°, doğrultu atımlı B > 60°, normal P > 60°.
    WC94'ün kendi kayma açısı kuralı (yatay/düşey > 1 → SS) ikinci seçenek olarak korunur.
  - Kutu (yazarların kodu abwithtime_vde_dist.is_near_plane): hiposantr merkezli L×W dikdörtgen;
    düzleme ≤ 3 km VE izdüşüm dikdörtgende, YA DA kenarlara < 3 km (köşeleri yuvarlatılmış kutu).
  - GK74: yazarların kodundaki GK74 tablosunun doğrusal interpolasyonu (utils._gk_params).
  - b-positive: van der Elst (2021) Ek A; δMc ≥ 2δ = Δm; ayrık ML (A3) ≡ Tinti & Mulargia (1987).
  - Depodaki scripts/decluster_gk74.py içe aktarılmaz ve değiştirilmez (o dosya GK74 uydurma formülünü kullanır).

Belgelenmiş seçimler (makalede açık değil, "seçim" olarak işaretli)
  - S1 Kutu hiposantr merkezli: yazarların koduyla DOĞRULANDI (vannucci.boxd3dv: ±al/2, ±w/2).
  - S2 Arka plan M6+: yazarların kodu — ana şoka GK74 mesafesi ve GK74 süresi içindeki M ≥ 6
    olayların EN ERKENİ referansı keser (abwithtime_vde_dist.get_previous_bigger_event).
  - S3 Belirsizlik: yaklaşık önyükleme (makalede ve kodda karar kuralına girmez; yalnız gösterim).
  - Durum (yazarların kodu new_plots.py): 12 saatlik Δb ortalamalarının EN BÜYÜĞÜ ≥ %110 → YEŞİL;
    değilse 12 saatlik ortalamaların ortalaması → sarı/turuncu/kırmızı. Makale metnindeki "tek Δb"
    ifadesinin kodda karşılığı 12 saatlik ortalamadır.
"""
import math
import numpy as np

# ─────────────────────────── sabitler (kaynaklı) ───────────────────────────
WC94_RLD = {'SS': (-2.57, 0.62), 'R': (-2.42, 0.58), 'N': (-1.88, 0.50), 'ALL': (-2.44, 0.59)}
WC94_RW = {'SS': (-0.76, 0.27), 'R': (-1.61, 0.41), 'N': (-1.14, 0.35), 'ALL': (-1.01, 0.32)}

# Gulia vd. 2024 protokol sabitleri
M_TETIK = 6.0          # adım 2
DERINLIK_MAX = 40.0    # adım 1 (km)
KUTU_EK_KM = 3.0       # adım 3
N_PRE = 150            # adım 4
N_POST = 300           # adım 5
MIN_POZ_FARK = 50      # adım 5.2
DISLAMA_S = 3600.0     # adım 5.1: ilk saat
MC_DUZELTME = 0.2      # adım 5.2: MAXC + 0.2
ARALIK_S = 12 * 3600.0  # adım 6
NIHAI_S = 72 * 3600.0   # adım 7
DM = 0.1               # büyüklük ızgarası
DMC = 0.1              # δMc = Δm = 2δ (van der Elst 2021, Ek A asgari değer)

GK74_TABLO = np.array([  # M, gün, km — yazarların kodu (utils._gk_params), GK74 Tablo 1
    [2.5, 6.0, 19.5], [3.0, 11.5, 22.5], [3.5, 22.0, 26.0], [4.0, 42.0, 30.0], [4.5, 83.0, 35.0],
    [5.0, 155.0, 40.0], [5.5, 290.0, 47.0], [6.0, 510.0, 54.0], [6.5, 790.0, 61.0], [7.0, 915.0, 70.0],
    [7.5, 960.0, 81.0], [8.0, 985.0, 94.0], [9.0, 1000.0, 100.0]])


def gk74(M):
    """(gün, km): GK74 tablosunda doğrusal interpolasyon (yazarların kodu)."""
    return float(np.interp(M, GK74_TABLO[:, 0], GK74_TABLO[:, 1])), float(np.interp(M, GK74_TABLO[:, 0], GK74_TABLO[:, 2]))


UYARI_METNI = ('Deneysel araştırma göstergesidir; deprem tahmini veya resmî uyarı değildir. '
               'Sınıf, artçı b değerinin arka plana göre değişimini özetler.')

SINIFLAR = ('KIRMIZI', 'TURUNCU', 'SARI', 'YEŞİL')


def sinif(db):
    """Gulia vd. 2024 adım 6: yeşil ≥110; sarı 100–110; turuncu 90–100; kırmızı <90 (yüzde)."""
    if db is None or not np.isfinite(db):
        return None
    if db >= 110.0:
        return 'YEŞİL'
    if db >= 100.0:
        return 'SARI'
    if db >= 90.0:
        return 'TURUNCU'
    return 'KIRMIZI'


def kesin_mi(ci):
    """K4: aralığın iki ucu aynı sınıftaysa kesin; değilse 'kesin değil'."""
    if ci is None or not all(np.isfinite(ci)):
        return False
    return sinif(ci[0]) == sinif(ci[1])

# ─────────────────────────── b-positive ───────────────────────────
def bin_to(m, dm=DM):
    return np.round(np.asarray(m, dtype=float) / dm) * dm


def pozitif_farklar(mags_by_time, dm=DM, dmc=DMC):
    m = bin_to(mags_by_time, dm)
    d = np.round(np.diff(m) / dm) * dm
    return d[d >= dmc - dm / 2]


def beta_ayrik(x, xmin, dm=DM):
    """van der Elst (2021) A3 ≡ Tinti & Mulargia (1987): β = ln(1 + Δm/(x̄ − xmin)) / Δm."""
    ex = float(np.mean(x)) - xmin
    if ex <= 0:
        return float('nan')
    return math.log1p(dm / ex) / dm


def b_positive(mags_by_time, dm=DM, dmc=DMC, min_fark=0):
    d = pozitif_farklar(mags_by_time, dm, dmc)
    if len(d) < max(2, min_fark):
        return float('nan'), len(d)
    return beta_ayrik(d, dmc, dm) / math.log(10), len(d)


def _boot_b(d, nboot, rng, dm=DM, dmc=DMC):
    if len(d) < 2:
        return np.full(nboot, np.nan)
    idx = rng.integers(0, len(d), size=(nboot, len(d)))
    ex = d[idx].mean(axis=1) - dmc
    with np.errstate(divide='ignore', invalid='ignore'):
        return np.log1p(dm / ex) / dm / math.log(10)


def mc_maxc(mags, dm=DM):
    m = bin_to(mags, dm)
    v, c = np.unique(m, return_counts=True)
    return float(v[np.argmax(c)])

# ─────────────────────────── geometri ───────────────────────────
def kayma_turu(rake):
    """WC94: yatay/düşey > 1 → SS; değilse düşey bileşen işaretine göre R/N."""
    if rake is None or not np.isfinite(rake):
        return 'ALL'
    r = math.radians(rake)
    if abs(math.cos(r)) > abs(math.sin(r)):
        return 'SS'
    return 'R' if math.sin(r) > 0 else 'N'


def ptb_dalim(strike, dip, rake):
    """Aki & Richards (x=K, y=D, z=aşağı): P, T, B eksen dalımları (derece)."""
    f, d, l = map(math.radians, (strike, dip, rake))
    n = np.array([-math.sin(d) * math.sin(f), math.sin(d) * math.cos(f), -math.cos(d)])
    u = np.array([math.cos(l) * math.cos(f) + math.sin(l) * math.cos(d) * math.sin(f),
                  math.cos(l) * math.sin(f) - math.sin(l) * math.cos(d) * math.cos(f),
                  -math.sin(l) * math.sin(d)])
    T, P, B = (n + u) / math.sqrt(2), (n - u) / math.sqrt(2), np.cross(n, u)
    dal = lambda v: math.degrees(math.asin(min(1.0, abs(v[2]) / np.linalg.norm(v))))
    return dal(P), dal(T), dal(B)


def tektonik_stil(strike, dip, rake, kural='kod2024'):
    """'kod2024': P/T/B ≥ 60° (yazarların kodu). 'frohlich1992': T > 50°, B > 60°, P > 60°.
    'wc94': WC94 kayma açısı kuralı. Dönüş: 'SS' / 'R' / 'N' / 'ALL'."""
    if kural == 'wc94':
        return kayma_turu(rake)
    p, t, b = ptb_dalim(strike, dip, rake)
    esik_t = 60.0 if kural == 'kod2024' else 50.0
    kat = (lambda x, e: x >= e) if kural == 'kod2024' else (lambda x, e: x > e)
    if kat(t, esik_t):
        return 'R'
    if kat(p, 60.0):
        return 'N'
    if kat(b, 60.0):
        return 'SS'
    return 'ALL'


def wc94_boyut(M, tur):
    a, b = WC94_RLD[tur]
    c, d = WC94_RW[tur]
    return 10 ** (a + b * M), 10 ** (c + d * M)


def yerel_xyz(lat, lon, dep, lat0, lon0, dep0):
    """Eşdikdörtgen yaklaşım (km): x doğu, y kuzey, z aşağı."""
    k = 111.32
    x = (np.asarray(lon) - lon0) * k * math.cos(math.radians(lat0))
    y = (np.asarray(lat) - lat0) * k
    z = np.asarray(dep, dtype=float) - dep0
    return x, y, z


def fay_koordinat(x, y, z, strike, dip):
    """Aki–Richards: doğrultu s, eğim aşağı u (sağ el kuralı), normal n."""
    f, d = math.radians(strike), math.radians(dip)
    s = np.array([math.sin(f), math.cos(f), 0.0])
    u = np.array([math.cos(d) * math.cos(f), -math.cos(d) * math.sin(f), math.sin(d)])
    n = np.cross(s, u)
    P = np.vstack([x, y, z])
    return s @ P, u @ P, n @ P


def kutu_ici(ev, ana, duzlem, ek=KUTU_EK_KM, geometri='kod2024', stil_kurali='kod2024', merkez=(0.0, 0.0)):
    """Hiposantr merkezli fay kutusu. duzlem=(strike, dip, rake).
    geometri='kod2024': düzleme ≤ ek ve izdüşüm dikdörtgende, ya da kenarlara < ek (yuvarlak köşe).
    geometri='dikdortgen': |a| ≤ L/2+ek, |w| ≤ W/2+ek, |h| ≤ ek (köşeli; duyarlılık için).
    merkez=(da, dw): hiposantrın dikdörtgen merkezine göre kayması (km; duyarlılık için)."""
    strike, dip, rake = duzlem
    L, W = wc94_boyut(ana['mag'], tektonik_stil(strike, dip, rake, stil_kurali))
    x, y, z = yerel_xyz(ev['lat'], ev['lon'], ev['dep'], ana['lat'], ana['lon'], ana['dep'])
    a, w, h = fay_koordinat(x, y, z, strike, dip)
    a, w = a + merkez[0], w + merkez[1]
    if geometri == 'dikdortgen':
        return (np.abs(a) <= L / 2 + ek) & (np.abs(w) <= W / 2 + ek) & (np.abs(h) <= ek)
    da = np.maximum(np.abs(a) - L / 2, 0.0)
    dw = np.maximum(np.abs(w) - W / 2, 0.0)
    return np.sqrt(da * da + dw * dw + h * h) <= ek


def duzlem_sec(ev, ana, duzlemler, geometri='kod2024', stil_kurali='kod2024'):
    """Adım 3: ilk saatte en çok artçı içeren kutu; eşitse 2. saat de sayılır; yine eşitse None."""
    t = ev['t'] - ana['t']
    for ufuk in (3600.0, 7200.0):
        sec = (t > 0) & (t <= ufuk)
        say = [int(np.sum(kutu_ici(ev, ana, p, geometri=geometri, stil_kurali=stil_kurali) & sec)) for p in duzlemler]
        if say[0] != say[1]:
            return int(np.argmax(say)), say
    return None, say

# ─────────────────────────── uygulanabilirlik (K5) ───────────────────────────
def uygulanabilirlik(ana, katalog_yerel, T0, mc_overall, duzlemler):
    neden = []
    if ana.get('mag') is None or ana['mag'] < M_TETIK:
        neden.append(f'M < {M_TETIK}')
    if ana.get('dep') is None or ana['dep'] > DERINLIK_MAX:
        neden.append(f'derinlik > {DERINLIK_MAX:.0f} km')
    if not katalog_yerel:
        neden.append('yeterli yerel katalog yok')
    if T0 is None or mc_overall is None:
        neden.append('katalog T0 / Mc_overall kaynağı belirlenmemiş')
    if not duzlemler or len(duzlemler) != 2:
        neden.append('odak mekanizması (iki düğüm düzlemi) yok')
    return neden

# ─────────────────────────── referans (adım 4) ───────────────────────────
def referans(ev, ana, kutu, T0, mc_overall):
    """K1 (yazarların kodu abwithtime_vde_dist.calculate_pre_results_vde ile):
    kutu içinde T0→ana şok, M ≥ Mc_overall. Ana şoka GK74 mesafesi ve GK74 süresi içindeki en erken
    M ≥ 6 olay referansı keser. ≥150 olay → 150'lik kayan pencereler (pencere başına ≥50 pozitif fark),
    b_ref = pencerelerin nanmean'ı. Kutuda yetersizse (<150 olay ya da birleşik b hesaplanamaz):
    hiposantra en yakın 150 olay (yazarların kodunda bu yedek kümeye M6+ kesimi uygulanmaz)."""
    on = (ev['t'] >= T0) & (ev['t'] < ana['t']) & (ev['mag'] >= mc_overall - DM / 2) & (ev['dep'] <= DERINLIK_MAX)
    gun, km = gk74(ana['mag'])
    x, y, z = yerel_xyz(ev['lat'], ev['lon'], ev['dep'], ana['lat'], ana['lon'], ana['dep'])
    yatay = np.hypot(x, y)
    buyuk = (ev['t'] < ana['t']) & (ev['t'] > ana['t'] - gun * 86400) & (ev['mag'] >= M_TETIK) & (yatay < km)
    t6 = float(np.min(ev['t'][buyuk])) if np.any(buyuk) else None

    def sirala(mask):
        idx = np.where(mask)[0]
        return idx[np.argsort(ev['t'][idx], kind='stable')]

    idx = sirala(on & kutu & ((ev['t'] < t6) if t6 is not None else True))
    yontem = 'kutu'
    bref = float('nan')
    if len(idx) >= N_PRE and np.isfinite(b_positive(ev['mag'][idx], min_fark=MIN_POZ_FARK)[0]):
        m = ev['mag'][idx]
        bs = [b_positive(m[i - N_PRE:i], min_fark=MIN_POZ_FARK)[0] for i in range(N_PRE, len(m) + 1)]
        bref = float(np.nanmean(bs)) if np.any(np.isfinite(bs)) else float('nan')
    if not np.isfinite(bref):
        yontem = 'en_yakin_150'
        tum = np.where(on)[0]
        r = np.sqrt(x[tum] ** 2 + y[tum] ** 2 + z[tum] ** 2)
        yakin = tum[np.argsort(r, kind='stable')[:N_PRE]]
        idx = yakin[np.argsort(ev['t'][yakin], kind='stable')]
        if len(idx) < N_PRE:
            return dict(bref=float('nan'), yontem='yetersiz', n=len(idx), m6_kesim=t6)
        bref = b_positive(ev['mag'][idx], min_fark=MIN_POZ_FARK)[0]
        if not np.isfinite(bref):
            return dict(bref=float('nan'), yontem='yetersiz', n=len(idx), m6_kesim=t6)
    b_tum, _ = b_positive(ev['mag'][idx])
    return dict(bref=bref, yontem=yontem, n=len(idx), m6_kesim=t6, idx=idx, b_birlesik=b_tum, gk74=(gun, km))

# ─────────────────────────── sonrası (adım 5) ───────────────────────────
def sonrasi_pencereler(ev, ana, kutu, mc_overall, ufuk_s=NIHAI_S):
    """İlk saat dışlanır; 300 olaylık pencere; MAXC+0.2 ön-kesme; ≥50 olay ve ≥50 pozitif fark."""
    ok = kutu & (ev['t'] > ana['t'] + DISLAMA_S) & (ev['t'] <= ana['t'] + ufuk_s) \
        & (ev['mag'] >= mc_overall - DM / 2) & (ev['dep'] <= DERINLIK_MAX)
    idx = np.where(ok)[0]
    idx = idx[np.argsort(ev['t'][idx], kind='stable')]
    m, t = ev['mag'][idx], ev['t'][idx]
    out = []
    for i in range(N_POST, len(m) + 1):
        w = m[i - N_POST:i]
        mc = mc_maxc(w) + MC_DUZELTME
        sub = w[bin_to(w) >= mc - DM / 2]
        if len(sub) < MIN_POZ_FARK:
            continue
        b, nd = b_positive(sub, min_fark=MIN_POZ_FARK)
        if np.isfinite(b):
            out.append((float(t[i - 1] - ana['t']), b, nd, mc, i - N_POST, i))
    return out, idx

# ─────────────────────────── durum (adım 6–7) + K4 ───────────────────────────
YESIL_KURALLARI = ('kod2024', 'tek_pencere', 'yok')


def ftls(ev, ana, duzlemler, T0, mc_overall, katalog_yerel, nboot=1000, seed=0, yesil_kurali='kod2024',
         geometri='kod2024', stil_kurali='kod2024'):
    """Tam akış. ev: {'t','lat','lon','dep','mag'} numpy dizileri (t: saniye).
    yesil_kurali:
      'kod2024'     — yazarların kodu (VARSAYILAN): 12 sa ortalamalarının en büyüğü ≥ 110 → YEŞİL.
      'tek_pencere' — makale metninin harfi harfine okunuşu: tek pencere Δb ≥ 110 → YEŞİL (karşılaştırma).
      'yok'         — yalnız ortalamaların ortalaması (karşılaştırma)."""
    assert yesil_kurali in YESIL_KURALLARI
    rng = np.random.default_rng(seed)
    neden = uygulanabilirlik(ana, katalog_yerel, T0, mc_overall, duzlemler)
    if neden:
        return dict(durum='UYGULANAMAZ', neden=neden, uyari=UYARI_METNI)
    k, say = duzlem_sec(ev, ana, duzlemler, geometri, stil_kurali)
    if k is None:
        return dict(durum='BEKLENİYOR', neden=['düzlemler ilk iki saatte ayırt edilemedi'], sayim=say, uyari=UYARI_METNI)
    kutu = kutu_ici(ev, ana, duzlemler[k], geometri=geometri, stil_kurali=stil_kurali)
    ref = referans(ev, ana, kutu, T0, mc_overall)
    if not np.isfinite(ref['bref']):
        return dict(durum='UYGULANAMAZ', neden=['referans için yeterli olay yok'], uyari=UYARI_METNI)
    bref = ref['bref']
    d_ref = pozitif_farklar(ev['mag'][ref['idx']])
    ref_boot = _boot_b(d_ref, nboot, rng) / ref['b_birlesik']        # göreli dağılım (S3)

    # Daha büyük ikinci olay (adım 7; yazarların kodu get_next_bigger_event): GK74 mesafesi, 72 sa içinde
    gun, km = gk74(ana['mag'])
    x, y, z = yerel_xyz(ev['lat'], ev['lon'], ev['dep'], ana['lat'], ana['lon'], ana['dep'])
    yak = (ev['t'] > ana['t']) & (ev['t'] <= ana['t'] + 90 * 86400) & (ev['mag'] > ana['mag']) & (np.hypot(x, y) < km)
    ikinci = float(np.min(ev['t'][yak]) - ana['t']) if np.any(yak) else None
    ufuk = NIHAI_S if ikinci is None else min(NIHAI_S, ikinci)

    pen, pidx = sonrasi_pencereler(ev, ana, kutu, mc_overall, ufuk)
    db = [(t, 100.0 * b / bref, nd, mc, i0, i1) for (t, b, nd, mc, i0, i1) in pen]
    m_post = ev['mag'][pidx]

    def boot_db(pencereler, merkez):
        """S3: katkı veren olayların birleşik kümesinde b-positive önyüklemesi; göreli ölçek."""
        i0 = min(p[4] for p in pencereler)
        i1 = max(p[5] for p in pencereler)
        mc = float(np.median([p[3] for p in pencereler]))
        sub = m_post[i0:i1]
        sub = sub[bin_to(sub) >= mc - DM / 2]
        b0 = b_positive(sub)[0]
        s = merkez * (_boot_b(pozitif_farklar(sub), nboot, rng) / b0) / ref_boot
        return s, (float(np.nanpercentile(s, 2.5)), float(np.nanpercentile(s, 97.5)))

    ortak = dict(bref=bref, ref=_ozet(ref), duzlem=k, sayim=say, ikinci_olay_s=ikinci, yesil_kurali=yesil_kurali,
                 uyari=UYARI_METNI)
    if yesil_kurali == 'tek_pencere':
        for p in db:
            if p[1] >= 110.0:
                s, ci = boot_db([p], p[1])
                return dict(durum='YEŞİL', db=p[1], ci=ci, kesin=kesin_mi(ci), t_saat=p[0] / 3600,
                            gerekce='tek pencere Δb ≥ %110 (makale metninin harfi harfine okunuşu)', **ortak)
    araliklar, ornekler = [], []
    for j in range(6):
        a, b_ = j * ARALIK_S, (j + 1) * ARALIK_S
        pj = [p for p in db if a < p[0] <= b_]
        if not pj:
            araliklar.append(dict(aralik=j, n_pencere=0, db_ort=None, sinif=None, ci=None, kesin=False))
            continue
        ort = float(np.mean([p[1] for p in pj]))
        s, ci = boot_db(pj, ort)
        ornekler.append(s)
        araliklar.append(dict(aralik=j, n_pencere=len(pj), db_ort=ort, sinif=sinif(ort), ci=ci, kesin=kesin_mi(ci),
                              _s=s))
    dolu = [a for a in araliklar if a['db_ort'] is not None]
    if not dolu:
        return dict(durum='VERİ YETERSİZ', neden=['72 saatte ≥50 pozitif farklı pencere oluşmadı'], **ortak)
    ek = ''
    if len(dolu) < 6:
        ek += f' — yalnız {len(dolu)}/6 aralık dolu'
    if ikinci is not None and ikinci <= NIHAI_S:
        ek += f' — daha büyük olay {ikinci/3600:.1f} sa sonra; o ana kadarki Δb (adım 7)'
    elif ikinci is not None:
        ek += f' — daha büyük olay {ikinci/86400:.1f} gün sonra: yeni olay için ayrı analiz gerekir (adım 7)'
    en_buyuk = max(dolu, key=lambda a: a['db_ort'])
    if yesil_kurali == 'kod2024' and en_buyuk['db_ort'] >= 110.0:
        sonuc = dict(durum='YEŞİL', db=en_buyuk['db_ort'], ci=en_buyuk['ci'], kesin=en_buyuk['kesin'],
                     gerekce=f"12 sa ortalamalarının en büyüğü ≥ %110 (aralık {en_buyuk['aralik']}; yazarların kodu)" + ek)
    else:
        nihai = float(np.mean([a['db_ort'] for a in dolu]))
        s = np.nanmean(np.vstack(ornekler), axis=0)
        ci = (float(np.nanpercentile(s, 2.5)), float(np.nanpercentile(s, 97.5)))
        sonuc = dict(durum=sinif(nihai), db=nihai, ci=ci, kesin=kesin_mi(ci),
                     gerekce='12 sa ortalamalarının ortalaması (adım 7)' + ek)
    for a in araliklar:
        a.pop('_s', None)
    return dict(sonuc, araliklar=araliklar, **ortak)


def _ozet(ref):
    return {k: v for k, v in ref.items() if k != 'idx'}
