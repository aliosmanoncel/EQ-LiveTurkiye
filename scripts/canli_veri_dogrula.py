"""Canlı veri dosyalarının yapısal doğrulaması (2026-12-12; eq-update.yml, PR açılmadan ÖNCE).

Yalnız okur. Değer düzeltmez, dosya yazmaz. Herhangi bir denetim kalırsa çıkış 1 → iş PR aşamasına geçmez.

Denetimler (eq-update.yml'in ürettiği 14 data/eq_*.json dosyasının her biri için):
  V1 JSON okunur; üst düzey nesne; 'events' listesi ve 'count' var; count == len(events)
  V2 her olay: time ISO 8601 olarak okunur; lat ∈ [-90, 90], lon ∈ [-180, 180]; mag sonlu sayı
  V3 'generated' alanı var ve okunur
hazard_grid.json: JSON okunur, 'grid' listesi var. hazard_triangulation.png: var ve boş değil.
Kullanım: python scripts/canli_veri_dogrula.py [data klasörü]
"""
import json, math, os, sys
from datetime import datetime


def zaman(s):
    return datetime.fromisoformat(str(s).replace('Z', '+00:00'))


def dosya_denetle(yol):
    h = []
    try:
        d = json.load(open(yol, encoding='utf-8'))
    except Exception as e:
        return [f'JSON okunamadı: {e}']
    if not isinstance(d, dict):
        return [f'üst düzey nesne değil ({type(d).__name__})']
    ev = d.get('events')
    if not isinstance(ev, list):
        return ["'events' listesi yok"]
    if d.get('count') != len(ev):
        h.append(f"count {d.get('count')} ≠ olay sayısı {len(ev)}")
    try:
        zaman(d.get('generated'))
    except Exception:
        h.append("'generated' okunamadı")
    for i, e in enumerate(ev):
        try:
            zaman(e['time'])
            lat, lon, mag = float(e['lat']), float(e['lon']), float(e['mag'])
            if not (-90 <= lat <= 90 and -180 <= lon <= 180 and math.isfinite(mag)):
                h.append(f'olay {i} ({e.get("id")}): aralık dışı lat/lon/mag'); break
        except Exception as x:
            h.append(f'olay {i} ({e.get("id") if isinstance(e, dict) else "?"}): geçersiz alan ({type(x).__name__})'); break
    return h


def main(kok='data'):
    kaldi = 0
    # Yalnız eq-update.yml'in ürettiği dosyalar (diğer eq_*.json dosyaları bu işin konusu değildir)
    dosyalar = [os.path.join(kok, f'eq_{p}{s}.json') for s in ('', '_afad', '_usgs') for p in ('hour', 'daily', 'week', 'month', 'annual')
                if not (s == '_afad' and p == 'annual')]
    eksik = [f for f in dosyalar if not os.path.isfile(f)]
    for f in eksik:
        print(f'KALDI  {os.path.basename(f)}  dosya yok')
    kaldi += len(eksik)
    dosyalar = [f for f in dosyalar if f not in eksik]
    for f in dosyalar:
        h = dosya_denetle(f)
        print(f"{'GEÇTİ' if not h else 'KALDI'}  {os.path.basename(f)}" + ('' if not h else '  ' + '; '.join(h)))
        kaldi += bool(h)
    try:
        g = json.load(open(os.path.join(kok, 'hazard_grid.json'), encoding='utf-8'))
        ok = isinstance(g, dict) and isinstance(g.get('grid'), list)
    except Exception:
        ok = False
    print(f"{'GEÇTİ' if ok else 'KALDI'}  hazard_grid.json"); kaldi += not ok
    p = os.path.join(kok, 'hazard_triangulation.png')
    ok = os.path.isfile(p) and os.path.getsize(p) > 0
    print(f"{'GEÇTİ' if ok else 'KALDI'}  hazard_triangulation.png"); kaldi += not ok
    print(f'{kaldi} dosya kaldı' if kaldi else 'Tüm canlı veri dosyaları geçti.')
    return 1 if kaldi else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else 'data'))
