#!/usr/bin/env python3
"""İzleme Aşama 4a (docs/IZLEME_ASAMA4_TASARIM.md §3.1–3.2, K3): fay koridoru presetleri için dondurulmuş EMSC referans dosyaları.

  --uret     Her preset için Bölge Analizi'nin yaptığı sorgunun AYNISINI (aynı URL) EMSC'ye gönderir; dönen ham metin satırlarını
             değiştirmeden data/izleme/referans/<preset>.json dosyasına yazar. Dosya zaten varsa yazmaz (dondurulmuş dosyanın üzerine
             yazılmaz). Herhangi bir presette poligon içi sayı presetteki _olay_sayisi ile tutmazsa ya da sorgu sınıra ulaşırsa HİÇBİR
             dosya yazılmaz; tüm presetler için beklenen/çıkan/fark raporu verilir (karar 2026-12-23: önce rapor, hizalama ayrı PR).
  --dogrula  Var olan her dosya için aynı sorguyu tekrarlar; ham metin SHA-256'sını ve poligon içi sayıyı birlikte raporlar. Dosyaya
             dokunmaz. §3.2 kritik farklarından biri varsa çıkış kodu 1 (iş akışı düşer, sahibine bildirim gider), yoksa 0.

Yalnız standart kütüphane. Poligon üyeliği sitedeki pointInPolygon ile aynı ifade ve aynı işlem sırasıyla hesaplanır.
Kullanım (depo kökünde): python scripts/izleme_referans.py --uret|--dogrula [--preset AD ...] [--rapor KLASÖR]
"""
import argparse, hashlib, json, math, os, sys, time, urllib.error, urllib.request
from datetime import datetime, timezone

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FDSN = 'https://www.seismicportal.eu/fdsnws/event/1/query'
UA = {'User-Agent': 'EQ-LiveTurkiye izleme-referans (+https://github.com/aliosmanoncel/EQ-LiveTurkiye)'}
SURUM = 1
DIZIN = 'data/izleme/referans'
# §3.2 kritik fark eşikleri (öneri; ilk çeyreklik güncellemede gözden geçirilir)
KRITIK_ORAN, KRITIK_M, KRITIK_DM, KRITIK_KM = 0.01, 4.0, 0.3, 10.0


def simdi():
    return datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


# ── Preset ve sorgu ──────────────────────────────────────────────────────────────────────────────────────────────────────
def presetler(kok, secili=None):
    """presets/index.json sırasıyla, _koridor alanı olan EMSC presetleri."""
    ix = json.load(open(os.path.join(kok, 'presets', 'index.json'), encoding='utf-8'))
    out = []
    for ad in ix.get('vakalar', []):
        if secili and ad not in secili:
            continue
        j = json.load(open(os.path.join(kok, 'presets', ad + '.json'), encoding='utf-8'))
        if '_koridor' in j and j.get('rsource', 'emsc') == 'emsc' and j.get('rfrom') and j.get('rto') and j.get('rpoly'):
            out.append((ad, j))
    if secili:
        eksik = sorted(set(secili) - {a for a, _ in out})
        if eksik:
            raise SystemExit('preset bulunamadı ya da koridor/EMSC preseti değil: ' + ', '.join(eksik))
    return out


def f3(x):
    return format(float(x), '.3f')   # JS toFixed(3) ile aynı (ikili değerde tam yarım olmadıkça; bu sınırlarda olmaz)


def sorgu_url(P):
    """fetchRegionEventsLive'ın tek parça EMSC URL'si (index.html), alan sırası dahil birebir."""
    q = (f"{FDSN}?format=text&minlat={f3(P['rminlat'])}&maxlat={f3(P['rmaxlat'])}&minlon={f3(P['rminlon'])}&maxlon={f3(P['rmaxlon'])}"
         f"&starttime={P['rfrom']}T00:00:00&endtime={P['rto']}T23:59:59&minmagnitude={P.get('rmagmin') or 0}")
    if P.get('rmagmax'): q += f"&maxmagnitude={P['rmagmax']}"
    if P.get('rdepmin'): q += f"&mindepth={P['rdepmin']}"
    if P.get('rdepmax'): q += f"&maxdepth={P['rdepmax']}"
    return q + f"&limit={int(P.get('rlimit') or 500)}&orderby={'magnitude' if P.get('rorder') == 'magnitude' else 'time'}"


def getir(url, deneme=3, bekleme=5.0):
    """EMSC metin yanıtı; 204/404 (FDSN nodata) boş metindir. Ağ hatasında artan beklemeyle yeniden dener."""
    son = None
    for i in range(deneme):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=180) as r:
                return r.read().decode('utf-8')
        except urllib.error.HTTPError as e:
            if e.code in (204, 404):
                return ''
            son = e
        except Exception as e:   # noqa: BLE001 — ağ hataları
            son = e
        if i < deneme - 1:
            time.sleep(bekleme * (i + 1))
    raise RuntimeError(f'EMSC sorgusu {deneme} denemede alınamadı: {son}')


# ── Ayrıştırma (index.html parseEMSCText + ham sayım kuralı) ─────────────────────────────────────────────────────────────
def satirlar(metin):
    return [l for l in metin.split('\n') if l.strip() and not l.startswith('#') and '|' in l]


def _sayi(s):
    try:
        return float(s.strip())
    except (ValueError, AttributeError):
        return math.nan


def ayristir(sat):
    """parseEMSCText'in tuttuğu olaylar: en az 11 alan, enlem/boylam/büyüklük sayı."""
    out = []
    for l in sat:
        c = l.split('|')
        if len(c) < 11:
            continue
        lat, lon, mag = _sayi(c[2]), _sayi(c[3]), _sayi(c[10])
        if math.isnan(lat) or math.isnan(lon) or math.isnan(mag):
            continue
        out.append({'id': c[0].strip(), 'lat': lat, 'lon': lon, 'mag': mag})
    return out


def halka(rpoly):
    return [tuple(float(v) for v in p.split(',')) for p in rpoly.split(';')]


def icinde(lat, lon, R):
    """index.html pointInPolygon: aynı karşılaştırmalar, aynı aritmetik sıra (IEEE 754 çift duyarlık)."""
    ic, j = False, len(R) - 1
    for i in range(len(R)):
        yi, xi = R[i]; yj, xj = R[j]
        if ((yi > lat) != (yj > lat)) and (lon < (xj - xi) * (lat - yi) / (yj - yi) + xi):
            ic = not ic
        j = i
    return ic


def ozet(sat):
    return hashlib.sha256('\n'.join(sat).encode('utf-8')).hexdigest()


def olc(ad, j, metin):
    sat = satirlar(metin); R = halka(j['rpoly']); limit = int(j.get('rlimit') or 500)
    evs = [e for e in ayristir(sat) if icinde(e['lat'], e['lon'], R)]
    beklenen = j.get('_olay_sayisi')
    return {'preset': ad, 'url': sorgu_url(j), 'satir': len(sat), 'sinirda': len(sat) >= limit, 'poligon_ici': len(evs),
            'beklenen': beklenen, 'fark': None if beklenen is None else len(evs) - beklenen, 'sha256': ozet(sat),
            '_sat': sat, '_evs': evs}


# ── Üretim ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
def dosya_yolu(kok, ad):
    return os.path.join(kok, DIZIN, ad + '.json')


def uret(kok, secili=None, getirici=None):
    getirici = getirici or getir
    rapor, hata = [], []
    for ad, j in presetler(kok, secili):
        if os.path.exists(dosya_yolu(kok, ad)):
            rapor.append({'preset': ad, 'durum': 'dosya zaten var; dondurulmuş dosyanın üzerine yazılmaz'}); hata.append(ad); continue
        m = olc(ad, j, getirici(sorgu_url(j)))
        m['durum'] = ('sınıra ulaştı' if m['sinirda'] else 'sayı tutmuyor' if m['fark'] != 0 else 'tutuyor')
        if m['durum'] != 'tutuyor':
            hata.append(ad)
        rapor.append(m)
    if not hata:
        os.makedirs(os.path.join(kok, DIZIN), exist_ok=True)
        t = simdi()
        for m in rapor:
            P = dict(presetler(kok, [m['preset']]))[m['preset']]
            obj = {'_aciklama': 'İzleme referans dosyası (docs/IZLEME_ASAMA4_TASARIM.md §3.1): EMSC FDSN metin yanıtının satırları, '
                                'değiştirilmeden. Dondurulmuştur; elle düzenlenmez. Güncelleme çeyreklik PR ile (§9-2).',
                   'surum': SURUM, 'preset': m['preset'], 'uretim': t, 'kaynak': 'EMSC FDSN event, format=text',
                   'sorgu': {'url': m['url'], 'baslangic': P['rfrom'] + 'T00:00:00Z', 'bitis': P['rto'] + 'T23:59:59Z',
                             'limit': int(P.get('rlimit') or 500), 'parca': 1},
                   'sinirda': m['sinirda'], 'satir_sayisi': m['satir'], 'poligon_ici': m['poligon_ici'],
                   'sha256': m['sha256'], 'sha256_tanimi': "UTF-8('\\n'.join(satirlar)), sonda satır sonu yok",
                   'arac': 'scripts/izleme_referans.py --uret', 'satirlar': m['_sat']}
            with open(dosya_yolu(kok, m['preset']), 'w', encoding='utf-8', newline='\n') as f:
                json.dump(obj, f, ensure_ascii=False, indent=1); f.write('\n')
    return rapor, hata


# ── Doğrulama ────────────────────────────────────────────────────────────────────────────────────────────────────────────
def km(a, b):
    r = math.radians
    d = math.sin(r(b['lat'] - a['lat']) / 2) ** 2 + math.cos(r(a['lat'])) * math.cos(r(b['lat'])) * math.sin(r(b['lon'] - a['lon']) / 2) ** 2
    return 2 * 6371.0088 * math.asin(math.sqrt(d))


def dogrula(kok, secili=None, getirici=None):
    getirici = getirici or getir
    rapor, kritik_var = [], False
    for ad, j in presetler(kok, secili):
        yol = dosya_yolu(kok, ad)
        if not os.path.exists(yol):
            rapor.append({'preset': ad, 'durum': 'referans dosyası yok', 'kritik': []}); continue
        D = json.load(open(yol, encoding='utf-8'))
        Rk = halka(j['rpoly'])
        eski_evs = [e for e in ayristir(D['satirlar']) if icinde(e['lat'], e['lon'], Rk)]
        m = olc(ad, j, getirici(D['sorgu']['url']))
        kr = []
        if m['sinirda']:
            kr.append('sorgu sınıra ulaştı')
        if j.get('_olay_sayisi') and abs(m['poligon_ici'] - j['_olay_sayisi']) / j['_olay_sayisi'] > KRITIK_ORAN:
            kr.append(f"poligon içi sayı %{100 * KRITIK_ORAN:g}'den fazla değişti ({j['_olay_sayisi']} → {m['poligon_ici']})")
        yeni = {e['id']: e for e in m['_evs'] if e['id']}
        for e in eski_evs:
            if e['mag'] < KRITIK_M or not e['id']:
                continue
            n = yeni.get(e['id'])
            if n is None:
                kr.append(f"M {e['mag']:.1f} olay {e['id']} artık yok")
            elif abs(n['mag'] - e['mag']) > KRITIK_DM:
                kr.append(f"M {e['mag']:.1f} olay {e['id']}: büyüklük {n['mag']:.1f}")
            elif km(e, n) > KRITIK_KM:
                kr.append(f"M {e['mag']:.1f} olay {e['id']}: konum {km(e, n):.1f} km değişti")
        eski_id = {e['id'] for e in eski_evs if e['id']}
        rapor.append({'preset': ad, 'durum': 'kritik' if kr else ('aynı' if m['sha256'] == D['sha256'] else 'küçük fark'),
                      'dosya_sha256': D['sha256'], 'yeni_sha256': m['sha256'], 'sha_ayni': m['sha256'] == D['sha256'],
                      'dosya_poligon_ici': D['poligon_ici'], 'yeni_poligon_ici': m['poligon_ici'], 'beklenen': j.get('_olay_sayisi'),
                      'dosya_satir': D['satir_sayisi'], 'yeni_satir': m['satir'], 'sinirda': m['sinirda'],
                      'eklenen': len({e['id'] for e in m['_evs'] if e['id']} - eski_id), 'silinen': len(eski_id - set(yeni)), 'kritik': kr})
        kritik_var |= bool(kr)
    return rapor, kritik_var


# ── Rapor ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
def fark_s(f):
    return '—' if f is None else format(f, '+d')


def md(mod, rapor, sonuc):
    s = [f'## İzleme referans dosyaları — {mod} ({simdi()})', '', sonuc, '']
    if mod == 'uret':
        s += ['| Preset | Beklenen | Çıkan (poligon içi) | Fark | Ham satır | Sınırda | SHA-256 | Durum |', '|---|---|---|---|---|---|---|---|']
        for r in rapor:
            s.append(f"| {r['preset']} | {r.get('beklenen', '—')} | {r.get('poligon_ici', '—')} | {fark_s(r.get('fark'))} | "
                     f"{r.get('satir', '—')} | {r.get('sinirda', '—')} | {r.get('sha256', '—')[:12]} | {r['durum']} |")
    else:
        s += ['| Preset | Poligon içi: dosya → yeni (beklenen) | SHA-256: dosya → yeni | Eklenen / silinen | Durum |', '|---|---|---|---|---|']
        for r in rapor:
            if 'dosya_sha256' not in r:
                s.append(f"| {r['preset']} | — | — | — | {r['durum']} |"); continue
            s.append(f"| {r['preset']} | {r['dosya_poligon_ici']} → {r['yeni_poligon_ici']} ({r['beklenen']}) | {r['dosya_sha256'][:12]} → {r['yeni_sha256'][:12]}"
                     f"{' (aynı)' if r['sha_ayni'] else ''} | {r['eklenen']} / {r['silinen']} | {r['durum']} |")
        for r in rapor:
            for k in r.get('kritik', []):
                s.append(f"- **Kritik ({r['preset']}):** {k}")
    return '\n'.join(s) + '\n'


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument('--uret', action='store_true'); g.add_argument('--dogrula', action='store_true')
    ap.add_argument('--preset', nargs='*'); ap.add_argument('--rapor'); ap.add_argument('--kok', default=KOK)
    a = ap.parse_args(argv)
    if a.uret:
        rapor, hata = uret(a.kok, a.preset)
        sonuc = ('Dosyalar yazıldı.' if not hata else
                 f"**Hiçbir dosya yazılmadı:** {', '.join(hata)} tutmadı. Fark %1'in altındaysa preset sayıları tek hizalama PR'ıyla güncellenir; "
                 "%1'i aşan ya da M ≥ 4,0 farkta ayrıca incelenir.")
        mod, kod = 'uret', (0 if not hata else 2)
    else:
        rapor, kritik = dogrula(a.kok, a.preset)
        sonuc = '**Kritik fark var** (§3.2): ayrı PR gerekir.' if kritik else 'Kritik fark yok; küçük farklar çeyreklik güncellemede işlenir (§9-2).'
        mod, kod = 'dogrula', (1 if kritik else 0)
    temiz = [{k: v for k, v in r.items() if not k.startswith('_')} for r in rapor]
    metin = md(mod, temiz, sonuc); print(metin)
    if a.rapor:
        os.makedirs(a.rapor, exist_ok=True)
        json.dump({'mod': mod, 'zaman': simdi(), 'sonuc': sonuc, 'presetler': temiz}, open(os.path.join(a.rapor, 'rapor.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        open(os.path.join(a.rapor, 'rapor.md'), 'w', encoding='utf-8').write(metin)
    return kod


if __name__ == '__main__':
    sys.exit(main())
