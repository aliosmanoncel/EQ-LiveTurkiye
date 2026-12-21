# -*- coding: utf-8 -*-
"""
p30_ref.py — Güncel Deprem Etkinliği Göstergesi (çalışma adı P30) için Python referans uygulaması.
Bu gösterge uzun dönemli bölgesel deprem tehlikesini temsil etmez. Deprem etkinliğinin düşük olması,
deprem tehlikesinin düşük olduğu anlamına gelmez.

Kullanıcı tanımı (2026-12-13):
  Sabit:   b = 1, R = 100 km, M = 7, Tobs = 1 yıl (son 365 gün), T = 30 yıl (herhangi bir 30 yıllık pencere)
  Değişken: a — seçilen noktanın R çevresindeki son 1 yıllık etkinlikten, tamlığı doğrulanmış GR aralığından
  log10(λ7) = a − b·7;  λ7 = 10^(a − 7);  P30 = 1 − exp(−T·λ7)

Tobs ile T ayrıdır: Tobs gözlem penceresi (a'nın kestirimi), T ise olasılığın değerlendirildiği süre.
Bu bir deprem tahmini değildir; son bir yıllık etkinlikten türetilen, sabit oranlı Poisson varsayımına
dayanan dinamik bir göstergedir. Her güncellemede yeniden hesaplanır.

Kaynaklar (yöntem):
  - GR: log10 N(M ≥ Mc) = a − b·M (Gutenberg & Richter 1944; ör. Chang vd. 2025, eşitlik 1).
  - Mc: en büyük eğrilik + 0.2 (Wiemer & Wyss 2000; Woessner & Wiemer 2005).
  - Sayım belirsizliği: Poisson (Greenhough & Main 2008, GRL 35, L19313); kesin %95 aralığı (Garwood 1936).
Belgelenmiş seçimler (kaynaklı değil, açıkça "seçim"):
  - C1 Güvenilirlik: N(≥Mc) ≥ 50 "yeterli", 10–49 "düşük", < 10 "güvenilir değil".
  - C2 Mc = max(bölge Mc, yerel Mc); yerel Mc yalnız yerel örnek ≥ 50 olayken hesaplanır.
  - C3 GR alt sınırı ızgara düzeltmesiyle: N(≥Mc) sayımı Mc − Δm/2 üzerini kapsar → a = log10(N/Tobs) + b·(Mc − Δm/2).
"""
import math
import numpy as np

B = 1.0
R_KM = 100.0
M_HEDEF = 7.0
TOBS_GUN = 365.0
T_YIL = 30.0
DM = 0.1
N_MIN_MAXC = 50
N_YETERLI = 50
N_DUSUK = 10

UYARI = ('Deprem tahmini değildir. Son bir yıllık deprem etkinliğinden, b = 1 ve sabit oranlı Poisson varsayımıyla '
         'türetilen dinamik bir göstergedir; her güncellemede yeniden hesaplanır. Deprem etkinliğinin düşük olması, '
         'deprem tehlikesinin düşük olduğu anlamına gelmez; gösterge uzun dönemli bölgesel tehlikeyi temsil etmez.')
BAYAT_GUN = 2.0   # veri bundan eskiyse değer gösterilmez (eski veri güncelmiş gibi sunulmaz)


def bayat_mi(bitis_s, simdi_s, sinir_gun=BAYAT_GUN):
    return (simdi_s - bitis_s) / 86400.0 > sinir_gun


def haversine_km(la1, lo1, la2, lo2):
    r = math.pi / 180.0
    la1, lo1, la2, lo2 = (np.asarray(v, dtype=float) * r for v in (la1, lo1, la2, lo2))
    h = np.sin((la2 - la1) / 2) ** 2 + np.cos(la1) * np.cos(la2) * np.sin((lo2 - lo1) / 2) ** 2
    return 6371.0 * 2 * np.arctan2(np.sqrt(h), np.sqrt(1 - h))


def bin_to(m, dm=DM):
    return np.round(np.asarray(m, dtype=float) / dm) * dm


def mc_maxc(m, dm=DM, duzeltme=0.2):
    v, c = np.unique(bin_to(m, dm), return_counts=True)
    return round(float(v[np.argmax(c)]) + duzeltme, 2)


def poisson_ga(n, alfa=0.05):
    """Poisson ortalaması için kesin (Garwood) %95 aralığı — scipy'siz: ki-kare ↔ gamma ters CDF'i,
    düzenli üst-eksik gamma fonksiyonunun ikiye bölme ile tersi."""
    def gamma_p(s, x):  # düzenli alt eksik gamma P(s, x), seri/sürekli kesir (Numerical Recipes biçimi)
        if x <= 0:
            return 0.0
        gln = math.lgamma(s)
        if x < s + 1:
            ap, toplam, d = s, 1.0 / s, 1.0 / s
            for _ in range(10000):
                ap += 1
                d *= x / ap
                toplam += d
                if abs(d) < abs(toplam) * 1e-15:
                    break
            return toplam * math.exp(-x + s * math.log(x) - gln)
        b_ = x + 1 - s; c = 1e300; d = 1 / b_; h = d
        for i in range(1, 10000):
            an = -i * (i - s); b_ += 2
            d = an * d + b_; d = 1e-300 if abs(d) < 1e-300 else d
            c = b_ + an / c; c = 1e-300 if abs(c) < 1e-300 else c
            d = 1 / d; de = d * c; h *= de
            if abs(de - 1) < 1e-15:
                break
        return 1.0 - math.exp(-x + s * math.log(x) - gln) * h

    def gamma_ters(s, p):
        lo, hi = 0.0, max(10.0, s * 10 + 50)
        for _ in range(200):
            mid = (lo + hi) / 2
            if gamma_p(s, mid) < p:
                lo = mid
            else:
                hi = mid
        return (lo + hi) / 2

    alt = 0.0 if n == 0 else gamma_ters(n, alfa / 2)
    ust = gamma_ters(n + 1, 1 - alfa / 2)
    return alt, ust


def p_lambda(lam, T=T_YIL):
    return 1.0 - math.exp(-T * lam)


def p_sure(lam7, lam7_aralik, T):
    """PR-B: seçilen süre T (1–500 yıl, tam sayı) için M ≥ 7 oluşma olasılığı ve Garwood (yalnız sayım) uçları.
    Aynı λ₇ ve λ₇ uçları; P = 1 − exp(−λ₇·T). T = 30 → ana P30."""
    if not (isinstance(T, int) and 1 <= T <= 500) or not np.isfinite(lam7):
        return None
    return dict(T=T, p=p_lambda(lam7, T), lo=p_lambda(lam7_aralik[0], T), hi=p_lambda(lam7_aralik[1], T))


def p_b_duyarlilik(n, mc, b, T=T_YIL, M=M_HEDEF, tobs_gun=TOBS_GUN, dm=DM):
    """Uzman gösterimi: aynı N ve Mc ile, b farklı olsaydı P30. Ana değer b = 1 ile hesaplanır (p30()).
    λ_M(b) = (N / T_obs) · 10^(−b·(M − (Mc − ΔM/2))); P = 1 − exp(−T·λ)."""
    if n <= 0:
        return float('nan')
    return p_lambda((n / (tobs_gun / 365.25)) * 10 ** (-b * (M - (mc - dm / 2))), T)


def p30(olaylar, lat, lon, bitis_s, mc_bolge, kapsam=None, katalog_tam=True, R=R_KM, b=B, M=M_HEDEF,
        tobs_gun=TOBS_GUN, T=T_YIL, simdi_s=None):
    """olaylar: {'t': saniye (epoch), 'lat', 'lon', 'mag'} numpy dizileri. bitis_s: katalog bitiş zamanı.
    mc_bolge: tüm bölge dosyasının Mc'si (MAXC+0.2). kapsam: (minlat, maxlat, minlon, maxlon) veya None.
    Dönüş: tüm ara değerleri içeren sözlük (şeffaflık tablosu için)."""
    uyarilar = []
    if simdi_s is not None and bayat_mi(bitis_s, simdi_s):
        return dict(durum='VERİ GÜNCEL DEĞİL', merkez=(lat, lon), t_bit=bitis_s,
                    neden=f'katalog {(simdi_s - bitis_s) / 86400:.1f} gündür güncellenmedi (sınır {BAYAT_GUN:g} gün)', uyari=UYARI)
    if kapsam is not None:
        dlat = R / 111.32
        dlon = R / (111.32 * max(1e-6, math.cos(math.radians(lat))))
        if not (kapsam[0] <= lat - dlat and lat + dlat <= kapsam[1] and kapsam[2] <= lon - dlon and lon + dlon <= kapsam[3]):
            return dict(durum='KAPSAM DIŞI', neden=f'{R:.0f} km dairesi katalog sınırları içinde değil',
                        merkez=(lat, lon), R=R, uyari=UYARI)
    t0 = bitis_s - tobs_gun * 86400.0
    d = haversine_km(lat, lon, olaylar['lat'], olaylar['lon'])
    sec = (d <= R) & (olaylar['t'] > t0) & (olaylar['t'] <= bitis_s)
    m = np.asarray(olaylar['mag'])[sec]
    n_tum = int(m.size)
    mc_yerel = mc_maxc(m) if n_tum >= N_MIN_MAXC else None
    mc = max(mc_bolge, mc_yerel) if mc_yerel is not None else mc_bolge
    n = int(np.sum(bin_to(m) >= mc - DM / 2))
    tobs_yil = tobs_gun / 365.25
    taban = mc - DM / 2
    ga_n = poisson_ga(n)
    lam_ust = [10 ** (math.log10(x / tobs_yil) + b * taban - b * M) if x > 0 else 0.0 for x in ga_n]
    if n > 0:
        a = math.log10(n / tobs_yil) + b * taban
        lam7 = 10 ** (a - b * M)
    else:
        a, lam7 = float('nan'), float('nan')
    if not katalog_tam:
        uyarilar.append('katalog çekimi eksik (parça hatası veya sayfa sınırı)')
    if n >= N_YETERLI and katalog_tam:
        guven = 'yeterli'
    elif n >= N_DUSUK and katalog_tam:
        guven = 'düşük'
    else:
        guven = 'güvenilir değil'
    return dict(durum='HESAPLANDI' if n > 0 else 'GÜVENİLİR DEĞİL', merkez=(lat, lon), R=R, b=b, M=M,
                tobs_gun=tobs_gun, T=T, t_bas=t0, t_bit=bitis_s, n_tum=n_tum, mc_bolge=mc_bolge, mc_yerel=mc_yerel,
                mc=mc, n=n, a=a, lam7=lam7, p30=(p_lambda(lam7, T) if n > 0 else float('nan')),
                p30_aralik=(p_lambda(lam_ust[0], T), p_lambda(lam_ust[1], T)), lam7_aralik=tuple(lam_ust),
                donus_suresi_yil=(1 / lam7 if n > 0 else float('nan')), guven=guven, uyarilar=uyarilar, uyari=UYARI)


# ── Küresel yol (2026-12-19, Rapor 13): yerel Mc güvenilirlik kapısı — index.html KURESEL-P30 bloğunun karşılığı ──
# Hesap motoru (p30) DEĞİŞMEZ; küresel yol aynı motoru MC_TABAN_KURESEL ile çağırır. Bu kapı yalnız etiket üretir.
MC_TABAN_KURESEL = 4.5
KAPI = dict(n_min=200, alt_pay=0.3, tur_pay=0.8, ag_pay=0.9, boot_gen=0.3, boot=200, tohum=20261219)


def mulberry32(a):
    """JS mulberry32 ile bit düzeyinde aynı tohumlu üreteç (tekrarlanabilir bootstrap)."""
    a &= 0xFFFFFFFF
    imul = lambda x, y: (x * y) & 0xFFFFFFFF  # noqa: E731

    def r():
        nonlocal a
        a = (a + 0x6D2B79F5) & 0xFFFFFFFF
        t = imul(a ^ (a >> 15), 1 | a)
        t = ((t + imul(t ^ (t >> 7), 61 | t)) & 0xFFFFFFFF) ^ t
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296
    return r


def tur_grubu(t):
    t = str(t or '').lower()
    for on, ad in (('mw', 'Mw'), ('mb', 'mb'), ('ml', 'ML'), ('md', 'Md'), ('ms', 'Ms')):
        if t.startswith(on):
            return ad
    return t or '?'


def _sirala(degerler):
    s = {}
    for k in degerler:
        s[k] = s.get(k, 0) + 1
    return sorted(s.items(), key=lambda x: (-x[1], x[0]))


def mc_kapisi(mags, turler, aglar, kapi=KAPI):
    """C1 N ≥ 200 · C2 en küçük M ≤ Mc_yerel − 0,3 (kesme yok) · C3 tek tür ≥ 0,8 · C4 tek ağ ≥ 0,9 ·
    C5 bootstrap (%2,5–%97,5) Mc genişliği ≤ 0,3. Hepsi sağlanırsa yerel Mc 'doğrulandı' etiketi alır."""
    m = [float(x) for x in mags]
    n = len(m)
    k = dict(n=n, c1=n >= kapi['n_min'], c2=False, c3=False, c4=False, c5=False, mc_yerel=None, boot=None, gecti=False)
    if not n:
        return k
    tl, al = _sirala([tur_grubu(t) for t in turler]), _sirala([a or '?' for a in aglar])
    k['c3'] = tl[0][1] / n >= kapi['tur_pay']
    k['c4'] = al[0][1] / n >= kapi['ag_pay']
    if n >= 50:
        k['mc_yerel'] = mc_maxc(m)
        k['c2'] = min(m) <= k['mc_yerel'] - kapi['alt_pay'] + 1e-9
        r = mulberry32(kapi['tohum'])
        bs = []
        for _ in range(kapi['boot']):
            bs.append(mc_maxc([m[math.floor(r() * n)] for _ in range(n)]))
        bs.sort()
        k['boot'] = (bs[math.floor(0.025 * (kapi['boot'] - 1))], bs[math.floor(0.975 * (kapi['boot'] - 1))])
        k['c5'] = k['boot'][1] - k['boot'][0] <= kapi['boot_gen'] + 1e-9
    k['gecti'] = all(k[c] for c in ('c1', 'c2', 'c3', 'c4', 'c5'))
    return k


# ── b karşılaştırması (2026-12-21, p30-b-karsilastirma) — index.html P30-R500 bloğundaki bOzet / bKarsilastir / kumelenme karşılığı ──
# Ana değer b = 1 ile kalır (D12). Bu işlevler yalnız uzman bilgisi üretir ve JS hesabını doğrulamak içindir.
# Gemini önerisinin düzeltilmiş hâli: (1) seçim yuvarlanmış büyüklükle, bin_to(m) ≥ Mc − ΔM/2; (2) haversine ≤ R ve
# (bitiş − T_obs, bitiş] zaman filtresi; (3) G–R doğrusu Mc_eff = Mc − ΔM/2'den başlar; (4) b'nin dağılımı pivotal yönde,
# b ~ b̂ · Γ(n, 1) / n (Aki–Utsu MLE'nin sonlu örneklem pivotu). JS kapalı biçimli delta yaklaşımı kullanır; testler ikisini karşılaştırır.
LOG10E = math.log10(math.e)
Z95 = 1.959963984540054
N_BK = 50
YIL_S = 365 * 86400.0


def daire_sec(olaylar, lat, lon, bitis_s, tobs_gun, R):
    """Kartla aynı seçim: büyük daire uzaklığı ≤ R ve t ∈ (bitiş − T_obs, bitiş]. Dönüş: seçili olayların sözlüğü."""
    t = np.asarray(olaylar['t'], float)
    sec = (haversine_km(lat, lon, np.asarray(olaylar['lat'], float), np.asarray(olaylar['lon'], float)) <= R) \
        & (t > bitis_s - tobs_gun * 86400.0) & (t <= bitis_s)
    return {k: np.asarray(v)[sec] for k, v in olaylar.items()}


def ustu_maske(mags, mc, dm=DM):
    return bin_to(mags, dm) >= mc - dm / 2 - 1e-9


def b_ozet(mags, mc, dm=DM):
    """Aki–Utsu b̂ (Mc_eff = Mc − ΔM/2), σ = b̂/√n, Tinti–Mulargia ayrık b ve b = 1'e karşı olabilirlik oranı testi
    (ayrık geometrik model, χ²₁). Girdi: Mc üstü (yuvarlanmış eşikle seçilmiş) büyüklükler."""
    m = bin_to(mags, dm)
    n = int(m.size)
    if n < 2:
        return None
    mbar, mce = float(m.mean()), mc - dm / 2
    if not mbar > mce:
        return None
    bu = LOG10E / (mbar - mce)
    k = np.round((m - mc) / dm)
    ks, kbar = float(k.sum()), float(k.mean())
    q, q0 = kbar / (1 + kbar), 10 ** (-dm)
    ll = lambda qq: n * math.log(1 - qq) + (ks * math.log(qq) if ks > 0 else 0.0)
    D = max(0.0, 2 * ((ll(q) if ks > 0 else 0.0) - ll(q0)))
    return dict(n=n, bU=bu, sigma=bu / math.sqrt(n), bTM=(-math.log10(q) / dm if kbar > 0 else float('nan')),
                D=D, p=math.erfc(math.sqrt(D / 2)) if D > 0 else 1.0, dAIC=D - 2)


def lam_b(n, tobs_gun, mc, b, M=M_HEDEF, dm=DM):
    return n / (tobs_gun / 365.25) * 10 ** (-b * (M - (mc - dm / 2)))


def p_aralik_delta(n, tobs_gun, mc, b, M=M_HEDEF, T=T_YIL, dm=DM):
    """Delta yöntemi (Poisson + b): σ(ln λ_M) = √((1 + (b·ln10·ΔM)²)/n), ΔM = M − Mc_eff."""
    dM = M - (mc - dm / 2)
    s = math.sqrt((1 + (b * math.log(10) * dM) ** 2) / n)
    lam = lam_b(n, tobs_gun, mc, b, M, dm)
    return dict(p=p_lambda(lam, T), alt=p_lambda(lam * math.exp(-Z95 * s), T), ust=p_lambda(lam * math.exp(Z95 * s), T), sigma_ln=s)


def p_aralik_pivotal(n, tobs_gun, mc, b_hat, M=M_HEDEF, T=T_YIL, dm=DM, n_mc=200_000, tohum=20261221):
    """Monte Carlo: b ~ b̂·Γ(n,1)/n (pivotal), sayım N* ~ Poisson(n); P30 dağılımının %2,5 ve %97,5 noktaları."""
    r = np.random.default_rng(tohum)
    bs = b_hat * r.gamma(n, size=n_mc) / n
    ns = r.poisson(n, size=n_mc)
    lam = ns / (tobs_gun / 365.25) * 10 ** (-bs * (M - (mc - dm / 2)))
    P = -np.expm1(-T * lam)
    return dict(alt=float(np.percentile(P, 2.5)), ust=float(np.percentile(P, 97.5)))


def gr_dogrusu(M, n, b, mc, dm=DM):
    """Şekil için G–R doğrusu: N(≥M) = n·10^(−b·(M − Mc_eff)); n, Mc_eff = Mc − ΔM/2 üzerindeki sayımdır."""
    return n * 10 ** (-b * (np.asarray(M, float) - (mc - dm / 2)))


R_DUNYA = 6371.0088


def alan_km2(R):
    """Küresel başlık alanı (km²): 2π·R_E²·(1 − cos(R/R_E))."""
    return 2 * math.pi * R_DUNYA ** 2 * (1 - math.cos(R / R_DUNYA))


def normalize_oran(n, tobs_gun, mc, R, b=1.0, dm=DM):
    """Alan–zaman normalizasyonu (yalnız karşılaştırma; P30 değişmez). log₁₀(N/(T·A)) yıl⁻¹ km⁻², b'den bağımsız;
    a_{T,A} = log₁₀(N/(T·A)) + b·Mc_eff (10⁴ km² başına +4); a_T = log₁₀(N/T) + b·Mc_eff."""
    if not (n > 0 and tobs_gun > 0):
        return None
    T, A, mce = tobs_gun / 365.25, alan_km2(R), mc - dm / 2
    ly = math.log10(n / (T * A))
    return dict(A=A, logYog=ly, aTA=ly + b * mce, aTA4=ly + b * mce + 4, aT=math.log10(n / T) + b * mce)


def kesilme_beklenen_b(mc, m_esik, b=1.0, dm=DM):
    """Üst kuyruk kesilmesi: kalan kümede yalnız M < m_esik varken, gerçek b ve kümelenme yokken sınırsız Aki–Utsu b̂'nin
    beklenen değeri (ayrık kesilmiş geometrik: k = 0 … K−1, K = (m_esik − Mc)/ΔM, q = 10^(−b·ΔM))."""
    K = round((m_esik - mc) / dm)
    if K < 1:
        return float('nan')
    q = 10 ** (-b * dm)
    ek = q / (1 - q) - K * q ** K / (1 - q ** K)
    return LOG10E / (dm / 2 + dm * ek)


def kumelenme_duyarlilik(daire, bitis_s, tobs_gun, mc, m_esik, dm=DM, M=M_HEDEF, T=T_YIL, R=500.0):
    """Her bin_to(M) ≥ m_esik olaydan sonraki 365 gün (yalnız zaman, tüm daire) [bitiş − T_obs, bitiş]'e kırpılıp dışlanır;
    T_eff = T_obs − birleşim. Kalan ve dışlanan Mc üstü olaylar için b_ozet, b farkı z testi ve b = 1 ile P30."""
    t, mag = np.asarray(daire['t'], float), np.asarray(daire['mag'], float)
    t0 = bitis_s - tobs_gun * 86400.0
    ana = t[bin_to(mag, dm) >= m_esik - 1e-9]
    if ana.size == 0:
        return None
    iv = sorted((max(a, t0), min(a + YIL_S, bitis_s)) for a in ana)
    bl = []
    for a, b in iv:
        if b <= a:
            continue
        if bl and a <= bl[-1][1]:
            bl[-1][1] = max(bl[-1][1], b)
        else:
            bl.append([a, b])
    L = sum(b - a for a, b in bl)
    gun_eff = tobs_gun - L / 86400.0
    ic = np.zeros(t.size, bool)
    for a, b in bl:
        ic |= (t >= a) & (t <= b)
    ust = ustu_maske(mag, mc, dm)
    kal, cik = mag[ust & ~ic], mag[ust & ic]
    ok, oc = b_ozet(kal, mc, dm), b_ozet(cik, mc, dm)
    z = (oc['bU'] - ok['bU']) / math.sqrt(oc['bU'] ** 2 / oc['n'] + ok['bU'] ** 2 / ok['n']) if ok and oc else float('nan')
    return dict(m_esik=m_esik, n_ana=int(ana.size), gun_eff=gun_eff, n_kal=int(kal.size), n_cik=int(cik.size), kal=ok, cik=oc,
                z=z, pz=(math.erfc(abs(z) / math.sqrt(2)) if np.isfinite(z) else float('nan')),
                p30_kal=(p_lambda(lam_b(kal.size, gun_eff, mc, 1.0, M, dm), T) if gun_eff > 0 and kal.size else float('nan')),
                dusulen_gun=L / 86400.0, norm_kal=normalize_oran(int(kal.size), gun_eff, mc, R, 1.0, dm),
                b_beklenen=kesilme_beklenen_b(mc, m_esik, 1.0, dm))


def b_karsilastirma(olaylar, lat, lon, bitis_s, mc, R=500.0, tobs_gun=TOBS_GUN, kume_m=(6.0, 6.5), M=M_HEDEF, T=T_YIL, dm=DM):
    """Kart (R = 500) uzman katmanının Python karşılığı. olaylar: 't', 'lat', 'lon', 'mag' ve isteğe bağlı 'mt' dizileri."""
    d = daire_sec(olaylar, lat, lon, bitis_s, tobs_gun, R)
    ust = ustu_maske(d['mag'], mc, dm)
    o = b_ozet(d['mag'][ust], mc, dm)
    norm = normalize_oran(int(ust.sum()), tobs_gun, mc, R, 1.0, dm)
    if o is None or o['n'] < N_BK:
        return dict(n=int(ust.sum()), degerlendirilmez=True, norm=norm)
    tur = np.array([tur_grubu(x) for x in d.get('mt', np.array([''] * d['mag'].size))])[ust]
    mu = d['mag'][ust]
    tur_b = {ad: dict(n=int((tur == ad).sum()), b=(b_ozet(mu[tur == ad], mc, dm) or {}).get('bU', float('nan'))) for ad in ('mb', 'Mw')}
    dM = M - (mc - dm / 2)
    o.update(mb=tur_b['mb'], Mw=tur_b['Mw'], lam_oran=10 ** (-(o['bU'] - 1) * dM),
             bhat=p_aralik_delta(o['n'], tobs_gun, mc, o['bU'], M, T, dm), b1=p_aralik_delta(o['n'], tobs_gun, mc, 1.0, M, T, dm),
             bhat_pivotal=p_aralik_pivotal(o['n'], tobs_gun, mc, o['bU'], M, T, dm),
             norm=norm, kume=[k for k in (kumelenme_duyarlilik(d, bitis_s, tobs_gun, mc, me, dm, M, T, R) for me in kume_m) if k])
    return o
