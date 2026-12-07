"""Tamlık eşiklerinin veriye dayalı denetimi (araştırma notu eki, 2026-12-08).

Kullanım:  python docs/arastirma/tamlik_mc_kontrol.py [data/eq_historical.json]

Her sorgu dönemi için `mag` alanından (karışık büyüklük türleri) iki Mc kestirimi:
  - MAXC + 0.2  (Wiemer & Wyss 2000; düzeltme Woessner & Wiemer 2005)
  - GFT %90 / %95 (Wiemer & Wyss 2000), b: Aki (1965) + Utsu bin düzeltmesi
Kutu 0.1. Katalog sorgu eşiğinde kesildiği için kestirim eşiğin altına inemez;
anlamlı bulgu yalnız kestirimin eşiğin ÜSTÜNDE çıkmasıdır. Üretim kodu değildir.
"""
import collections, json, sys
import numpy as np

DONEMLER = [(1900, 1965, 5.5), (1965, 1980, 4.5), (1980, 1990, 4.0), (1990, 1998, 3.5), (1998, 9999, 3.0)]
DM = 0.1

def kutula(m):
    return np.round(np.round(m / DM) * DM, 1)

def maxc(m):
    v, c = np.unique(kutula(m), return_counts=True)
    return float(v[np.argmax(c)])

def gft(m):
    b = kutula(m); sonuc = {}
    for mc in np.round(np.arange(b.min(), b.max() - 0.5, DM), 1):
        x = b[b >= mc - 1e-9]
        if len(x) < 50:
            break
        bval = np.log10(np.e) / (x.mean() - (mc - DM / 2))
        kutular = np.round(np.arange(mc, x.max() + DM / 2, DM), 1)
        gozlem = np.array([(x >= v - 1e-9).sum() for v in kutular])
        sentetik = 10 ** (np.log10(len(x)) + bval * mc - bval * kutular)
        R = 100 - 100 * np.abs(gozlem - sentetik).sum() / gozlem.sum()
        for esik in (90, 95):
            if esik not in sonuc and R >= esik:
                sonuc[esik] = (float(mc), round(float(bval), 2))
    return sonuc

def main(yol):
    olaylar = json.load(open(yol, encoding='utf-8'))['events']
    print('dönem\tsorgu_eşiği\tn\tMAXC+0.2\tGFT90 (Mc,b)\tGFT95 (Mc,b)\tbaşlıca türler')
    for bas, son, esik in DONEMLER:
        ev = [e for e in olaylar if bas <= int(e['time'][:4]) < son and e.get('mag') is not None]
        m = np.array([e['mag'] for e in ev])
        turler = collections.Counter((e.get('mtype') or '?').lower() for e in ev).most_common(3)
        g = gft(m)
        print(f"{bas}-{'' if son == 9999 else son - 1}\t{esik}\t{len(m)}\t{maxc(m) + 0.2:.1f}\t{g.get(90)}\t{g.get(95)}\t{turler}")

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'data/eq_historical.json')
