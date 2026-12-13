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
