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
  - WC94 kayma türü: yatay/düşey kayma oranı > 1 → doğrultu atımlı; aksi hâlde düşey
    bileşenin yönüne göre ters/normal (WC94 metni). 2024 Frohlich üçgenini kullanıyor;
    Frohlich eşikleri doğrulanamadığından burada WC94 kuralı kullanılır (BELGELİ SAPMA).
  - b-positive: van der Elst (2021) Ek A; δMc ≥ 2δ = Δm; ayrık ML (A3) ≡ Tinti & Mulargia (1987).
  - GK74 alanı: depodaki scripts/decluster_gk74.gk_window (değiştirilmeden içe aktarılır).

Belgelenmiş seçimler (makalede açık değil, "seçim" olarak işaretli)
  - S1 Kutu, hiposantr merkezli: doğrultu boyunca ±L/2, eğim boyunca ±W/2, +3 km her yönde,
    düzleme dik ±3 km.
  - S2 Arka planda birden çok M6+ varsa: "M6+ ve sonrası çıkarılır" kuralı İLK M6+'ya uygulanır.
  - S3 Belirsizlik: yaklaşık önyükleme (makalede karar kuralına girmez; yalnız gösterim).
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


def kutu_ici(ev, ana, duzlem, ek=KUTU_EK_KM):
    """S1: hiposantr merkezli kutu. duzlem=(strike, dip, rake)."""
    strike, dip, rake = duzlem
    L, W = wc94_boyut(ana['mag'], kayma_turu(rake))
    x, y, z = yerel_xyz(ev['lat'], ev['lon'], ev['dep'], ana['lat'], ana['lon'], ana['dep'])
    a, w, h = fay_koordinat(x, y, z, strike, dip)
    return (np.abs(a) <= L / 2 + ek) & (np.abs(w) <= W / 2 + ek) & (np.abs(h) <= ek)


def duzlem_sec(ev, ana, duzlemler):
    """Adım 3: ilk saatte en çok artçı içeren kutu; eşitse 2. saat de sayılır; yine eşitse None."""
    t = ev['t'] - ana['t']
    for ufuk in (3600.0, 7200.0):
        sec = (t > 0) & (t <= ufuk)
        say = [int(np.sum(kutu_ici(ev, ana, p) & sec)) for p in duzlemler]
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
def referans(ev, ana, kutu, T0, mc_overall, gk_fn=None):
    """K1: kutu içinde T0→ana şok; ≥150 olay → 150'lik kayan pencere ortalaması;
    <150 → hiposantra en yakın 150 olay. M6+ ve sonrası çıkarılır (S2: ilk M6+)."""
    on = (ev['t'] >= T0) & (ev['t'] < ana['t']) & (ev['mag'] >= mc_overall - DM / 2) & (ev['dep'] <= DERINLIK_MAX)

    def m6_kes(mask):
        idx = np.where(mask)[0]
        idx = idx[np.argsort(ev['t'][idx], kind='stable')]
        buyuk = idx[ev['mag'][idx] >= M_TETIK]
        if len(buyuk):
            t6 = ev['t'][buyuk[0]]
            return idx[ev['t'][idx] < t6], float(t6)
        return idx, None

    idx, t6 = m6_kes(on & kutu)
    yontem = 'kutu'
    if len(idx) < N_PRE:
        idx_all, t6 = m6_kes(on)
        x, y, z = yerel_xyz(ev['lat'][idx_all], ev['lon'][idx_all], ev['dep'][idx_all], ana['lat'], ana['lon'], ana['dep'])
        r = np.sqrt(x * x + y * y + z * z)
        yakin = idx_all[np.argsort(r, kind='stable')[:N_PRE]]
        idx = yakin[np.argsort(ev['t'][yakin], kind='stable')]
        yontem = 'en_yakin_150'
        if len(idx) < N_PRE:
            return dict(bref=float('nan'), yontem='yetersiz', n=len(idx), m6_kesim=t6)
    m = ev['mag'][idx]
    if yontem == 'kutu':
        bs = [b_positive(m[i - N_PRE:i])[0] for i in range(N_PRE, len(m) + 1)]
        bref = float(np.nanmean(bs))
    else:
        bref = b_positive(m)[0]
    b_tum, _ = b_positive(m)
    return dict(bref=bref, yontem=yontem, n=len(idx), m6_kesim=t6, idx=idx, b_birlesik=b_tum)

# ─────────────────────────── sonrası (adım 5) ───────────────────────────
def sonrasi_pencereler(ev, ana, kutu, mc_overall, ufuk_s=NIHAI_S):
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
        b, nd = b_positive(sub, min_fark=MIN_POZ_FARK)
        if np.isfinite(b):
            out.append((float(t[i - 1] - ana['t']), b, nd, mc, i - N_POST, i))
    return out, idx

# ─────────────────────────── durum (adım 6–7) + K4 ───────────────────────────
def ftls(ev, ana, duzlemler, T0, mc_overall, katalog_yerel, nboot=1000, seed=0, gk_fn=None, erken_yesil=True):
    """Tam akış. ev: {'t','lat','lon','dep','mag'} numpy dizileri (t: saniye).
    erken_yesil=True: Gulia vd. 2024 adım 6 harfiyen (tek Δb ≥ %110 → dur, yeşil).
    erken_yesil=False: yalnız karşılaştırma/duyarlılık için; protokol dışıdır."""
    rng = np.random.default_rng(seed)
    neden = uygulanabilirlik(ana, katalog_yerel, T0, mc_overall, duzlemler)
    if neden:
        return dict(durum='UYGULANAMAZ', neden=neden, uyari=UYARI_METNI)
    k, say = duzlem_sec(ev, ana, duzlemler)
    if k is None:
        return dict(durum='BEKLENİYOR', neden=['düzlemler ilk iki saatte ayırt edilemedi'], sayim=say, uyari=UYARI_METNI)
    kutu = kutu_ici(ev, ana, duzlemler[k])
    ref = referans(ev, ana, kutu, T0, mc_overall)
    if not np.isfinite(ref['bref']):
        return dict(durum='UYGULANAMAZ', neden=['referans için yeterli olay yok'], uyari=UYARI_METNI)
    bref = ref['bref']
    d_ref = pozitif_farklar(ev['mag'][ref['idx']])
    ref_boot = _boot_b(d_ref, nboot, rng) / ref['b_birlesik']        # göreli dağılım (S3)

    # İkinci ve daha büyük olay (adım 7): GK74 alanı içinde, 3 ay içinde
    ikinci = None
    if gk_fn is not None:
        sonra = (ev['t'] > ana['t']) & (ev['t'] <= ana['t'] + 90 * 86400) & (ev['mag'] > ana['mag'])
        if np.any(sonra):
            D_km = gk_fn(ana['mag'])[1]
            x, y, z = yerel_xyz(ev['lat'], ev['lon'], ev['dep'], ana['lat'], ana['lon'], ana['dep'])
            yak = sonra & (np.hypot(x, y) <= D_km)
            if np.any(yak):
                ikinci = float(np.min(ev['t'][yak]) - ana['t'])
    ufuk = NIHAI_S if ikinci is None else min(NIHAI_S, ikinci)

    pen, pidx = sonrasi_pencereler(ev, ana, kutu, mc_overall, ufuk)
    db = [(t, 100.0 * b / bref, nd, mc, i0, i1) for (t, b, nd, mc, i0, i1) in pen]
    m_post = ev['mag'][pidx]

    def boot_db(pencereler, merkez):
        """S3: katkı veren olayların birleşik kümesinde b-positive önyüklemesi; göreli ölçek."""
        if not pencereler:
            return None, None
        i0 = min(p[4] for p in pencereler)
        i1 = max(p[5] for p in pencereler)
        mc = float(np.median([p[3] for p in pencereler]))
        sub = m_post[i0:i1]
        sub = sub[bin_to(sub) >= mc - DM / 2]
        d = pozitif_farklar(sub)
        b0 = b_positive(sub)[0]
        s = merkez * (_boot_b(d, nboot, rng) / b0) / ref_boot
        return s, (float(np.nanpercentile(s, 2.5)), float(np.nanpercentile(s, 97.5)))

    # Adım 6: tek Δb ≥ 110 → dur, yeşil
    for p in (db if erken_yesil else []):
        if p[1] >= 110.0:
            s, ci = boot_db([p], p[1])
            return dict(durum='YEŞİL', gerekce='tek Δb ≥ %110 (adım 6)', t_saat=p[0] / 3600, db=p[1],
                        ci=ci, kesin=kesin_mi(ci), bref=bref, ref=_ozet(ref), duzlem=k, ikinci_olay_s=ikinci,
                        uyari=UYARI_METNI)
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
        araliklar.append(dict(aralik=j, n_pencere=len(pj), db_ort=ort, sinif=sinif(ort), ci=ci, kesin=kesin_mi(ci)))
    dolu = [a['db_ort'] for a in araliklar if a['db_ort'] is not None]
    if not dolu:
        return dict(durum='VERİ YETERSİZ', neden=['72 saatte ≥50 pozitif farklı pencere oluşmadı'], bref=bref,
                    ref=_ozet(ref), uyari=UYARI_METNI)
    nihai = float(np.mean(dolu))
    s = np.nanmean(np.vstack(ornekler), axis=0)
    ci = (float(np.nanpercentile(s, 2.5)), float(np.nanpercentile(s, 97.5)))
    gerekce = 'altı 12 saatlik ortalamanın ortalaması (adım 7)'
    if len(dolu) < 6:
        gerekce += f' — yalnız {len(dolu)}/6 aralık dolu'
    if ikinci is not None and ikinci <= NIHAI_S:
        gerekce += f' — daha büyük olay {ikinci/3600:.1f} sa sonra; o ana kadarki Δb (adım 7)'
    elif ikinci is not None:
        gerekce += f' — daha büyük olay {ikinci/86400:.1f} gün sonra: yeni olay için ayrı analiz gerekir (adım 7)'
    return dict(durum=sinif(nihai), db=nihai, ci=ci, kesin=kesin_mi(ci), araliklar=araliklar, gerekce=gerekce,
                bref=bref, ref=_ozet(ref), duzlem=k, sayim=say, ikinci_olay_s=ikinci, uyari=UYARI_METNI)


def _ozet(ref):
    return {k: v for k, v in ref.items() if k != 'idx'}
