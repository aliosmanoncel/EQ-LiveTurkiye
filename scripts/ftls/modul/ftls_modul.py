# -*- coding: utf-8 -*-
"""EQ-Live FTLS deneysel araştırma modülü: sonuç üreticisi.

DURUM: deneysel araştırma. Sonuçlar OPERASYONEL UYARI DEĞİLDİR; deprem tahmini yapılmaz.
GK74, P30, b(t), Omori–Utsu ve diğer EQ-Live hesapları bu modülden etkilenmez. GK74 yalnız
`decluster_gk74.gk_window` okunarak karşılaştırma için raporlanır.

Her katalog kaynağı AYRI değerlendirilir ve AYRI raporlanır:
  EMSC (bölgesel): data/eq_historical.json (1998 sonrası EMSC; ham büyüklük)
  USGS (küresel) : data/ftls/usgs_turkiye_ftls.csv.gz (ComCat anlık görüntüsü; usgs_katalog.py)
Ana şoklar ve fay düzlemleri: scripts/ftls/turkiye/gcmt_turkiye_1998_2023.csv (37 GCMT olayı).
Yöntem: scripts/ftls/ftls_asama1.py (Gulia vd. 2024 yazar koduyla doğrulanmış referans), protokol ayarları.
Kullanım: python ftls_modul.py <cikti.json> [--usgs data/ftls/usgs_turkiye_ftls.csv.gz]
"""
import argparse
import collections
import gzip
import hashlib
import json
import math
import os
import subprocess
import sys
from datetime import datetime, timezone

import numpy as np
import pandas as pd

BURADA = os.path.dirname(os.path.abspath(__file__))
FTLS = os.path.dirname(BURADA)
KOK = os.path.dirname(os.path.dirname(FTLS))
sys.path.insert(0, os.path.join(FTLS, 'turkiye'))
sys.path.insert(0, FTLS)
sys.path.insert(0, os.path.dirname(FTLS))
import ftls_asama1 as F  # noqa: E402
import turkiye_test as T  # noqa: E402

SURUM = 'ftls-modul-1.0.0'
UYARI = ('DENEYSEL ARAŞTIRMA. Bu sayfadaki sınıflar (KIRMIZI, TURUNCU, SARI, YEŞİL) bilimsel doğrulaması '
         'tamamlanmamış bir yöntemin geriye dönük test sonuçlarıdır; deprem tahmini, erken uyarı veya resmî uyarı '
         'DEĞİLDİR. Resmî bilgi için AFAD.')
KUTU_TR = (34.0, 43.5, 25.0, 45.5)
ALARM = ('KIRMIZI', 'TURUNCU')
URETILEMEDI = ('UYGULANAMAZ', 'BEKLENİYOR', 'VERİ YETERSİZ')
NEDEN_ACIKLAMA = {
    'UYGULANAMAZ': 'Protokol koşulları sağlanmıyor (ör. derinlik > 40 km, M < 6, referans için olay yok).',
    'BEKLENİYOR': 'İlk 2 saatte iki düğüm düzlemi kutusu ayırt edilemedi (fay düzlemi seçilemedi).',
    'VERİ YETERSİZ': '72 saat içinde ≥ 50 pozitif büyüklük farkı içeren 300 olaylık bir artçı penceresi oluşmadı.',
}


def emsc_katalog():
    ev, d = T.katalog()
    ev = ev.rename(columns={'mtype': 'mtur'})
    meta = dict(ad='EMSC', tur='bölgesel', dosya='data/eq_historical.json', uretim=d.get('generated'),
                bitis=d.get('endtime'), kaynak_tanim=d.get('source'), sha256=_sha(os.path.join(KOK, 'data', 'eq_historical.json')))
    return ev, meta


def usgs_katalog(yol):
    with gzip.open(yol, 'rt', encoding='utf-8') as f:
        ev = pd.read_csv(f)
    ev = ev.dropna(subset=['mag', 'latitude', 'longitude', 'time'])
    ev['t'] = (pd.to_datetime(ev['time'], utc=True, format='ISO8601') - pd.Timestamp('1970-01-01', tz='UTC')).dt.total_seconds()
    ev = ev.rename(columns={'latitude': 'lat', 'longitude': 'lon', 'depth': 'dep', 'magType': 'mtur'})
    ev['dep'] = ev['dep'].fillna(10.0)
    ev = ev[ev['t'] >= T.T0 - 86400].sort_values('t', kind='stable').reset_index(drop=True)
    mp = yol.replace('.csv.gz', '.meta.json')
    m = json.load(open(mp, encoding='utf-8')) if os.path.exists(mp) else {}
    meta = dict(ad='USGS', tur='küresel', dosya=os.path.relpath(yol, KOK), cekim_utc=m.get('cekim_utc'),
                sorgu=dict(yaricap_km=m.get('yaricap_km'), minmag=m.get('minmag'), baslangic=m.get('baslangic')),
                lisans=m.get('lisans'), sha256=_sha(yol))
    return ev, meta


def _sha(yol):
    return hashlib.sha256(open(yol, 'rb').read()).hexdigest()


def mc_genel(ev):
    """Türkiye kutusu, 1998 sonrası, MAXC + 0,2 (veriye dayalı; yöntem: Wiemer & Wyss 2000, Woessner & Wiemer 2005)."""
    s = ev[(ev['lat'] >= KUTU_TR[0]) & (ev['lat'] <= KUTU_TR[1]) & (ev['lon'] >= KUTU_TR[2]) & (ev['lon'] <= KUTU_TR[3])]
    return round(float(F.mc_maxc(s['mag'].values)) + 0.2, 1), int(len(s))


def _tur(x):
    x = str(x or '').strip().lower()
    return x if x else '?'


def erken_ve_bilesim(ev, ana, mc, r_km=50.0):
    d = T.hav(ana['lat'], ana['lon'], ev['lat'].values, ev['lon'].values)
    dt = ev['t'].values - ana['t']
    yakin = (d <= r_km) & (ev['mag'].values >= mc - 0.05) & (np.abs(dt) > 60)
    sinir = [(0, 1), (1, 6), (6, 24), (24, 72)]
    sayim = {f'{a}–{b} sa': int(((dt > a * 3600) & (dt <= b * 3600) & yakin).sum()) for a, b in sinir}
    once = yakin & (dt < 0) & (dt >= -365.25 * 86400)
    sonra = yakin & (dt > 0) & (dt <= 72 * 3600)

    def bil(m):
        c = collections.Counter(_tur(x) for x in ev['mtur'].values[m])
        n = sum(c.values())
        return dict(n=n, oran={k: round(v / n, 3) for k, v in c.most_common(4)}) if n else dict(n=0, oran={})
    return sayim, bil(once), bil(sonra)


def performans(satirlar):
    c = collections.Counter(s['durum'] for s in satirlar)
    uretilen = [s for s in satirlar if s['durum'] not in URETILEMEDI]
    tp = sum(1 for s in uretilen if s['durum'] in ALARM and s['gercek'] == 'öncü')
    fp = sum(1 for s in uretilen if s['durum'] in ALARM and s['gercek'] != 'öncü')
    tn = sum(1 for s in uretilen if s['durum'] not in ALARM and s['gercek'] != 'öncü')
    fn = sum(1 for s in uretilen if s['durum'] not in ALARM and s['gercek'] == 'öncü')
    uyg = [s for s in satirlar if s['durum'] != 'UYGULANAMAZ']
    oncu = sum(1 for s in satirlar if s['gercek'] == 'öncü')
    return dict(olay=len(satirlar), durumlar=dict(c), uygulanabilir=len(uyg), durum_uretilen=len(uretilen),
                durum_uretme_orani=round(len(uretilen) / len(uyg), 3) if uyg else None,
                gercek_oncu=oncu, karisiklik=dict(dogru_alarm=tp, yanlis_alarm=fp, dogru_sessiz=tn, kacirilan=fn),
                duyarlilik_olculebilir=oncu > 0,
                not_=('Test kümesinde GK74 ölçütüyle öncü olay yok: doğru alarm oranı (duyarlılık) ölçülemez; '
                      'yalnız yanlış alarm davranışı gözlenebilir.') if oncu == 0 else None)


def calistir_kaynak(ev, meta, g, nboot=300, seed=0):
    mc, n_tr = mc_genel(ev)
    df = T.calistir(ev, g, mc, n_post=F.N_POST, seed=seed)
    satirlar = []
    for (_, r), (_, gr) in zip(df.iterrows(), g.iterrows()):
        ana = dict(t=float(gr['t']), lat=float(gr['lat']), lon=float(gr['lon']))
        sayim, once, sonra = erken_ve_bilesim(ev, ana, mc)
        s = dict(tarih=r['tarih'], saat=str(gr['saat'])[:8], t=int(gr['t']), mw=float(r['mw']), lat=float(r['lat']), lon=float(r['lon']),
                 derinlik=float(r['dep']), stil=r['stil'], durum=r['durum'],
                 db=None if r['db'] is None or (isinstance(r['db'], float) and math.isnan(r['db'])) else float(r['db']),
                 ci=list(r['ci']) if r['ci'] is not None and not (isinstance(r['ci'], float)) else None,
                 kesin=None if r['kesin'] is None or (isinstance(r['kesin'], float) and math.isnan(r['kesin'])) else bool(r['kesin']),
                 bref=None if r['bref'] is None or (isinstance(r['bref'], float) and math.isnan(r['bref'])) else float(r['bref']),
                 ref_yontem=r['ref_yontem'] if isinstance(r['ref_yontem'], str) else None,
                 ref_n=None if r['ref_n'] is None or (isinstance(r['ref_n'], float) and math.isnan(r['ref_n'])) else int(r['ref_n']),
                 neden=r['neden'] or None, neden_aciklama=NEDEN_ACIKLAMA.get(r['durum']),
                 erken_artci_50km=sayim, buyukluk_turu_once_1yil=once, buyukluk_turu_sonra_72sa=sonra,
                 gercek=r['gercek'], gk74_tablo=dict(gun=round(float(r['gk74_gun']), 1), km=round(float(r['gk74_km']), 1)),
                 gk74_depo=dict(gun=float(r['gk_depo_gun']), km=float(r['gk_depo_km'])))
        satirlar.append(s)
    return dict(meta=dict(meta, olay_sayisi=int(len(ev)), turkiye_1998_sonrasi=n_tr), mc_genel=mc,
                performans=performans(satirlar), olaylar=satirlar)


def arsiv_testleri():
    v = os.path.join(KOK, 'docs', 'arastirma', 'ftls', 'veri', 'ftls_tr_duyarlilik.csv')
    out = dict(rapor='docs/arastirma/ftls/2026-12-13_ftls_turkiye_katalog_testi.md', tarih='2026-12-13', katalog='EMSC',
               ozet=('Protokolle (kutu 3 km) 30 uygulanabilir olayda durum üretilemedi. Kutu 20 km (protokol dışı) '
                     'iken yalnız 1–2 durum üretildi; hepsi yanlış alarm (Van 2011, Elbistan 2023). Kök nedenler: erken '
                     'artçı eksikliği, 3 km düzlem koşuluna yetmeyen konum/derinlik, referans (Md) ile artçı (ML) '
                     'büyüklük ölçeği uyumsuzluğu.'), duyarlilik=[])
    if os.path.exists(v):
        d = pd.read_csv(v)
        out['duyarlilik'] = json.loads(d.to_json(orient='records', force_ascii=False))
    return out


def _git(*a):
    try:
        return subprocess.check_output(['git', *a], cwd=KOK, text=True).strip()
    except Exception:  # noqa: BLE001
        return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('cikti')
    ap.add_argument('--usgs', default=os.path.join(KOK, 'data', 'ftls', 'usgs_turkiye_ftls.csv.gz'))
    ap.add_argument('--nboot', type=int, default=300)
    a = ap.parse_args()
    g = T.gcmt()
    kaynaklar = {}
    ev, meta = emsc_katalog()
    kaynaklar['EMSC'] = calistir_kaynak(ev, meta, g, a.nboot)
    if os.path.exists(a.usgs):
        ev, meta = usgs_katalog(a.usgs)
        kaynaklar['USGS'] = calistir_kaynak(ev, meta, g, a.nboot)
    else:
        kaynaklar['USGS'] = dict(meta=dict(ad='USGS', tur='küresel'), durum='VERİ YOK',
                                 neden='USGS anlık görüntüsü henüz üretilmedi (usgs_katalog.py, ağ gerekir).')
    sonuc = dict(
        surum=SURUM, uretim_utc=datetime.now(timezone.utc).isoformat(timespec='seconds'), kod_commit=_git('rev-parse', 'HEAD'),
        durum='deneysel araştırma', uyari=UYARI,
        yontem=dict(referans='Gulia & Wiemer (2019) Nature 574; Gulia vd. (2024) SRL 95(6) doi:10.1785/0220240163',
                    uygulama='scripts/ftls/ftls_asama1.py (yazar koduyla doğrulandı; 37 test)',
                    protokol=dict(kutu_kalinligi_km=F.KUTU_EK_KM, n_onceki=F.N_PRE, n_sonraki=F.N_POST, min_pozitif_fark=F.MIN_POZ_FARK,
                                  ilk_saat_dislama_s=F.DISLAMA_S, dm=F.DMC, derinlik_max_km=F.DERINLIK_MAX, m_tetik=F.M_TETIK,
                                  yesil_kurali='12 sa ortalama Δb (yazar kodu)', T0='1998-01-01', nboot=a.nboot),
                    mc_genel='Türkiye kutusu (34–43,5°K, 25–45,5°D), 1998 sonrası, MAXC + 0,2; her katalog için ayrı',
                    gercek_sonuc='Ana şoktan sonra 90 gün içinde GK74 (tablo) mesafesinde daha büyük Mw (GCMT) → öncü',
                    zorunlu_varsayim='Kataloglar yerel değildir; test için katalog_yerel=True zorlanır (protokol K5 normalde uygulanamaz sayar).',
                    ana_soklar='GCMT 1998–2023, Mw ≥ 5,95, 34–43,5°K / 25–45,5°D (37 olay); 2024 sonrası mekanizma dosyada yok.'),
        kaynaklar=kaynaklar, arsiv_testleri=arsiv_testleri(),
        etkilenmeyen=['GK74 (gk74Window/decluster_gk74)', 'P30', 'b(t)', 'Omori–Utsu', 'GR/Poisson paneli', 'canlı harita'])
    json.dump(sonuc, open(a.cikti, 'w', encoding='utf-8'), ensure_ascii=False, indent=1, default=lambda o: o.item() if hasattr(o, 'item') else str(o))
    for k, v in kaynaklar.items():
        print(k, v.get('mc_genel'), json.dumps(v.get('performans', v.get('durum')), ensure_ascii=False))


if __name__ == '__main__':
    main()
