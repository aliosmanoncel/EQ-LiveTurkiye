# -*- coding: utf-8 -*-
"""
FTLS Türkiye kataloğu kontrollü geriye dönük testi (araştırma; canlı sisteme bağlı DEĞİL).

Girdi
  - data/eq_historical.json  (EMSC 1998–2026-09-14, M ≥ 3.0 eşikli, ham büyüklük; Mc meta: 1998–2026 → 3.0)
  - gcmt_turkiye_1998_2023.csv  (Gulia vd. 2024 yazar arşivindeki GCMT ndk dosyasından süzüldü: 34–43.5°K,
    25–45.5°D, 1998–2023, Mw ≥ 5.95; düğüm düzlemleri, T/N/P dalımları, Mw = 2/3·log10(M0) − 10.7)
Yöntem
  - ftls_asama1.ftls (yazarların kodu ile doğrulanmış referans), T0 = 1998-01-01.
  - Katalog "yerel" değildir (EMSC); test için katalog_yerel=True ZORLANIR ve bu raporda açıkça belirtilir.
  - Ana şokun katalogdaki kendi kaydı (±60 s, 30 km, M ≥ 5.5) olay kümesinden çıkarılır.
  - Gerçek sonuç (GK74): 90 gün içinde, ana şoka GK74 mesafesi içinde daha büyük Mw (GCMT) → "öncü"; değilse "değil".
Çıktı: CSV + Markdown özet (stdout).
"""
import json
import math
import os
import sys
from datetime import datetime, timezone

import numpy as np
import pandas as pd

BURADA = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(BURADA))
sys.path.insert(0, os.path.dirname(os.path.dirname(BURADA)))
import ftls_asama1 as F  # noqa: E402
from decluster_gk74 import gk_window as gk_depo  # noqa: E402  (yalnız okunur; değiştirilmez)

KOK = os.path.dirname(os.path.dirname(os.path.dirname(BURADA)))
T0 = datetime(1998, 1, 1, tzinfo=timezone.utc).timestamp()


def ts(s):
    return pd.Timestamp(s).tz_localize('UTC').timestamp() if pd.Timestamp(s).tzinfo is None else pd.Timestamp(s).timestamp()


def katalog():
    d = json.load(open(os.path.join(KOK, 'data', 'eq_historical.json'), encoding='utf-8'))
    ev = pd.DataFrame(d['events'])
    ev['t'] = (pd.to_datetime(ev['time'], utc=True, format='ISO8601') - pd.Timestamp('1970-01-01', tz='UTC')).dt.total_seconds()
    ev = ev[ev['t'] >= T0 - 86400].sort_values('t', kind='stable').reset_index(drop=True)
    return ev, d


def gcmt():
    g = pd.read_csv(os.path.join(BURADA, 'gcmt_turkiye_1998_2023.csv'))
    g['t'] = [ts(datetime.strptime(a + ' ' + b, '%Y/%m/%d %H:%M:%S.%f')) for a, b in zip(g['tarih'], g['saat'])]
    return g


def hav(la1, lo1, la2, lo2):
    r = math.pi / 180
    h = np.sin((la2 - la1) * r / 2) ** 2 + np.cos(la1 * r) * np.cos(np.asarray(la2) * r) * np.sin((lo2 - lo1) * r / 2) ** 2
    return 6371 * 2 * np.arcsin(np.sqrt(h))


def gercek_sonuc(g, i):
    """GK74 (yazarların tablosu): 90 gün içinde GK74 mesafesinde daha büyük Mw → öncü."""
    r = g.iloc[i]
    gun, km = F.gk74(r['mw'])
    sonra = g[(g['t'] > r['t']) & (g['t'] <= r['t'] + 90 * 86400) & (g['mw'] > r['mw'])]
    yakin = sonra[hav(r['lat'], r['lon'], sonra['lat'].values, sonra['lon'].values) <= km]
    return ('öncü' if len(yakin) else 'değil'), gun, km


def calistir(ev, g, mc_overall, yesil='kod2024', stil='kod2024', n_post=300, seed=0, katalog_yerel=True):
    F.N_POST = n_post
    satir = []
    for i, r in g.iterrows():
        ana = dict(t=float(r['t']), lat=float(r['lat']), lon=float(r['lon']), dep=float(r['dep_hipo']), mag=float(r['mw']))
        # ana şokun katalog kaydını çıkar
        dup = (np.abs(ev['t'].values - ana['t']) <= 60) & (hav(ana['lat'], ana['lon'], ev['lat'].values, ev['lon'].values) <= 30) \
            & (ev['mag'].values >= 5.5)
        e = ev[~dup]
        arr = dict(t=e['t'].values, lat=e['lat'].values, lon=e['lon'].values, dep=e['dep'].values.astype(float),
                   mag=e['mag'].values.astype(float))
        dz = [(float(r['strike1']), float(r['dip1']), float(r['rake1'])), (float(r['strike2']), float(r['dip2']), float(r['rake2']))]
        sonuc = F.ftls(arr, ana, dz, T0, mc_overall, katalog_yerel, nboot=300, seed=seed, yesil_kurali=yesil,
                       geometri='kod2024', stil_kurali=stil)
        gs, gun, km = gercek_sonuc(g, i)
        gd, gk = gk_depo(ana['mag'])
        # sonrası veri yoğunluğu: kutu içinde 72 sa, M ≥ Mc_overall
        dolu = [a for a in sonuc.get('araliklar', []) if a['db_ort'] is not None]
        satir.append(dict(tarih=r['tarih'], mw=r['mw'], lat=r['lat'], lon=r['lon'], dep=r['dep_hipo'],
                          stil=F.tektonik_stil(*dz[0], stil), durum=sonuc['durum'],
                          db=round(sonuc['db'], 1) if 'db' in sonuc else None,
                          ci=tuple(round(x, 1) for x in sonuc['ci']) if sonuc.get('ci') else None,
                          kesin=sonuc.get('kesin'), bref=round(sonuc['bref'], 3) if 'bref' in sonuc else None,
                          ref_yontem=(sonuc.get('ref') or {}).get('yontem'), ref_n=(sonuc.get('ref') or {}).get('n'),
                          dolu_aralik=len(dolu), duzlem=sonuc.get('duzlem'), sayim=sonuc.get('sayim'),
                          neden='; '.join(sonuc.get('neden', [])), gercek=gs, gk74_gun=gun, gk74_km=km,
                          gk_depo_gun=round(gd, 1), gk_depo_km=round(gk, 1)))
    return pd.DataFrame(satir)


if __name__ == '__main__':
    ev, meta = katalog()
    g = gcmt()
    print(len(ev), 'olay;', len(g), 'GCMT olayı')
    df = calistir(ev, g, 3.2)
    print(df.to_string())
