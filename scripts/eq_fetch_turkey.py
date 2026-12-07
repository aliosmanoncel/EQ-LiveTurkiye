"""
eq_fetch_turkey.py
Türkiye sismisitesini EMSC, AFAD veya KOERI'den çeker.

Kullanım:
  python scripts/eq_fetch_turkey.py --hours 24 --minmag 1.0 --output data/eq_daily.json
  python scripts/eq_fetch_turkey.py --hours 24 --minmag 1.0 --output data/eq_daily_afad.json --source afad
  python scripts/eq_fetch_turkey.py --hours 24 --minmag 1.0 --output data/eq_daily_koeri.json --source koeri
"""

import json
import sys
import math
import urllib.request
import urllib.parse
from datetime import datetime, timezone, timedelta

if sys.stdout.encoding != 'utf-8':
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

# ── Sabitler ─────────────────────────────────────────────────────────
SOURCES = {
    'emsc' : 'https://www.seismicportal.eu/fdsnws/event/1/query',
    'usgs' : 'https://earthquake.usgs.gov/fdsnws/event/1/query',
    'koeri': 'http://eida.koeri.boun.edu.tr/fdsnws/event/1/query',
    'afad' : 'https://deprem.afad.gov.tr/apiv2/event/filter',
}

# Sorgu sınırları: AFAD/KOERI → Türkiye, EMSC → Akdeniz havzası, USGS → küresel
GLOBAL_BOUNDS = dict(minlat=-90.0, maxlat=90.0,  minlon=-180.0, maxlon=180.0)
EMSC_BOUNDS   = dict(minlat=10.0,  maxlat=75.0,  minlon=-45.0,  maxlon=120.0)
TR_BOUNDS     = dict(minlat=34.0,  maxlat=43.0,  minlon=25.0,   maxlon=46.0)

LIMIT = 2000

def log(msg):
    ts = datetime.now().strftime('%H:%M:%S')
    print(f'[{ts}] {msg}')

def parse_args():
    hours  = 168
    minmag = 1.5
    output = 'data/eq_recent.json'
    source = 'emsc'
    for i, arg in enumerate(sys.argv):
        if arg == '--hours'  and i+1 < len(sys.argv): hours  = int(sys.argv[i+1])
        if arg == '--minmag' and i+1 < len(sys.argv): minmag = float(sys.argv[i+1])
        if arg == '--output' and i+1 < len(sys.argv): output = sys.argv[i+1]
        if arg == '--source' and i+1 < len(sys.argv): source = sys.argv[i+1].lower()
    return hours, minmag, output, source

# ── Derinlik (2026-11-29): eksik derinlik None (JSON'da null) olarak korunur — 0 km'ye ÇEVRİLMEZ ──
# Sitedeki depNum (PR #51) ile aynı kural: sayıya çevrilebilen sonlu değer → float; boş / None / NaN / ±inf → None.
# Gerçek 0 km (kaynağın bildirdiği "0.0") geçerli bir değer olarak korunur. Önceden EMSC/USGS/KOERI satırında boş derinlik 0.0
# yazılıyordu; AFAD'da derinlik null geldiğinde float(None) TypeError verip olay SESSİZCE atılıyordu.
def dep_num(v):
    if v is None:
        return None
    try:
        x = float(str(v).strip())
    except (TypeError, ValueError):
        return None
    return x if math.isfinite(x) else None

# ── Scordilis (2006) büyüklük homojenleştirme → Mw ──────────────────
NATIVE_MW = ('mw', 'mww', 'mwb', 'mwc', 'mwr', 'mwp')

def to_mw(mag, mag_type, dep=None):
    """2026-10-11: veri hattinda OTOMATIK BUYUKLUK DONUSUMU YOKTUR.
    'mw' alani yalnizca kaynak gercek bir moment buyuklugu bildirdiginde (NATIVE_MW
    turleri) doldurulur; diger turlerde None'dir. Ham 'mag' ve 'mtype' her zaman korunur.
    Donusumler (Scordilis 2006, Lolli 2014, ISC-GEM 2015, Civgin & Scordilis 2019 ...)
    yalnizca index.html'deki Magnitude Conversion seciciyle, gecerlilik kosullariyla uygulanir.
    Onceki surum mb'ye Scordilis (2006), ml/md/mc'ye bolge ayrimi olmadan Grunthal tipi
    ML->Mw uyguluyordu; 'Original' secenegi bu yuzden gercekten orijinal degildi."""
    mt = (mag_type or '').lower().strip()
    if mt in NATIVE_MW:
        return round(mag, 2)
    return None

def fetch_fdsn_text(source, hours, minmag):
    base = SOURCES[source]
    if source == 'usgs':
        bnd = GLOBAL_BOUNDS
    elif source == 'emsc':
        bnd = EMSC_BOUNDS
    else:
        bnd = TR_BOUNDS
    now  = datetime.now(timezone.utc)
    t0   = now - timedelta(hours=hours)
    fmt  = lambda d: d.strftime('%Y-%m-%dT%H:%M:%S')

    params = (
        f"?format=text&starttime={fmt(t0)}&endtime={fmt(now)}"
        f"&minlat={bnd['minlat']}&maxlat={bnd['maxlat']}"
        f"&minlon={bnd['minlon']}&maxlon={bnd['maxlon']}"
        f"&minmagnitude={minmag}&limit={LIMIT}&orderby=time"
    )
    url = base + params
    log(f'{source.upper()} sorgusu: {url[:100]}…')
    req  = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    resp = urllib.request.urlopen(req, timeout=30).read().decode('utf-8')
    lines = [l for l in resp.splitlines() if l.strip() and '|' in l and not l.startswith('#')]
    log(f'{source.upper()}: {len(lines)} satır')
    return lines

def parse_fdsn_line(line):
    c = [x.strip() for x in line.split('|')]
    if len(c) < 11:
        return None
    try:
        mag   = float(c[10])
        mtype = c[9]
        return {
            'id'   : c[0],
            'time' : c[1],
            'lat'  : float(c[2]),
            'lon'  : float(c[3]),
            'dep'  : dep_num(c[4]),
            'mag'  : mag,
            'mtype': mtype,
            'mw'   : to_mw(mag, mtype, dep_num(c[4])),
            'place': c[12] if len(c) > 12 else '',
        }
    except (ValueError, IndexError):
        return None

# ── AFAD (özel JSON API) ──────────────────────────────────────────────
# 2026-12-07 (F0): AFAD API'si geniş tarih aralıklarında eski kayıtları SESSİZCE düşürüyor (hata/sayfalama yok;
# AFAD_INTEGRATION_PHASE1.md madde 1). Canlı veride doğrulandı: 720 saatlik (1 Ay) istek yalnız ~11 günü getiriyordu.
# Bu yüzden 24 saatten uzun pencereler ≤24 saatlik PARÇALARLA çekilir, eventID ile tekilleştirilir ve her parçanın
# sonucu çıktıya kaydedilir (requested_start/end, chunks, chunks_failed, chunks_at_limit, complete). Kayıtların içeriği
# değiştirilmez; yalnız aynı eventID'nin ikinci kopyası atılır.
import time as _time
AFAD_CHUNK_HOURS = 24
AFAD_RETRIES     = 2
AFAD_PAUSE_S     = 1.0   # AFAD sunucusunu yormamak için parçalar arası bekleme

def _afad_request(t0, t1, minmag):
    fmt = lambda d: d.strftime('%Y-%m-%dT%H:%M:%S')
    params = (
        f"?start={fmt(t0)}&end={fmt(t1)}"
        f"&minlat={TR_BOUNDS['minlat']}&maxlat={TR_BOUNDS['maxlat']}"
        f"&minlon={TR_BOUNDS['minlon']}&maxlon={TR_BOUNDS['maxlon']}"
        f"&minmag={minmag}&format=json&limit={LIMIT}"
    )
    url = SOURCES['afad'] + params
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    return json.loads(urllib.request.urlopen(req, timeout=30).read().decode('utf-8'))

def fetch_afad(hours, minmag, now=None, pause=AFAD_PAUSE_S):
    """Parçalı AFAD çekimi. Dönüş: (ham_kayıtlar, rapor). ham_kayıtlar eventID ile tekilleştirilmiştir."""
    now = now or datetime.now(timezone.utc)
    t_start = now - timedelta(hours=hours)
    chunks, t = [], t_start
    while t < now:
        t1 = min(t + timedelta(hours=AFAD_CHUNK_HOURS), now)
        chunks.append((t, t1)); t = t1
    seen, raw, failed, at_limit, counts = set(), [], [], [], []
    for k, (a, b) in enumerate(chunks):
        res = None
        for attempt in range(AFAD_RETRIES + 1):
            try:
                res = _afad_request(a, b, minmag); break
            except Exception as ex:   # ağ/HTTP/JSON hatası: yeniden dene, sonra başarısız say
                log(f'AFAD parça {k+1}/{len(chunks)} hata (deneme {attempt+1}): {ex}')
                if pause: _time.sleep(pause * (attempt + 1))
        if res is None:
            failed.append([a.isoformat(), b.isoformat()]); continue
        counts.append([a.isoformat(), len(res)])
        if len(res) >= LIMIT:
            at_limit.append([a.isoformat(), b.isoformat()])
        for e in res:
            key = str(e.get('eventID', '')) or json.dumps(e, sort_keys=True)
            if key in seen: continue
            seen.add(key); raw.append(e)
        if pause and k < len(chunks) - 1: _time.sleep(pause)
    # Kapsam başlangıcı: verinin gerçekte başladığı an. Parçalar hatasız dönse de baştaki parçalar boş olabilir
    # (2026-12-07 canlı gözlem: 30 günlük parçalı çekimde ilk 19 gün boş geldi). Bu durumda veri istenen başlangıçtan
    # sonra başlıyor demektir; site bunu kullanıcıya bildirir. Neden (API saklama süresi vb.) F1'de araştırılır.
    times = sorted(str(e.get('date', '')) for e in raw if e.get('date'))
    lead_empty = 0
    for _, n in counts:
        if n: break
        lead_empty += 1
    rapor = {
        'requested_start': t_start.strftime('%Y-%m-%dT%H:%M:%SZ'),
        'requested_end'  : now.strftime('%Y-%m-%dT%H:%M:%SZ'),
        'chunk_hours'    : AFAD_CHUNK_HOURS,
        'chunks'         : len(chunks),
        'chunks_failed'  : failed,
        'chunks_at_limit': at_limit,
        'complete'       : not failed and not at_limit,
        'chunk_counts'   : counts,
        'coverage_start' : (times[0][:19] + 'Z') if times else None,
        'leading_empty_chunks': lead_empty,
    }
    log(f'AFAD: {len(raw)} olay · {len(chunks)} parça · başarısız {len(failed)} · sınırda {len(at_limit)} · baştaki boş parça {lead_empty}')
    return raw, rapor

def parse_afad_event(e):
    try:
        mag   = float(e['magnitude'])
        mtype = e.get('type', 'ML')
        return {
            'id'      : str(e.get('eventID', '')),
            'time'    : e.get('date', ''),
            'lat'     : float(e['latitude']),
            'lon'     : float(e['longitude']),
            'dep'     : dep_num(e.get('depth')),
            'mag'     : mag,
            'mtype'   : mtype,
            'mw'      : to_mw(mag, mtype, dep_num(e.get('depth'))),
            'place'   : e.get('location', ''),
            'province': e.get('province', ''),
            'district': e.get('district', ''),
        }
    except (ValueError, KeyError, TypeError):
        return None

# ── Ana akış ─────────────────────────────────────────────────────────
def main():
    hours, minmag, output, source = parse_args()
    log(f'Kaynak: {source.upper()} | Son {hours} saat | M>={minmag} → {output}')

    rapor = None
    if source == 'afad':
        raw, rapor = fetch_afad(hours, minmag)
        events = [e for e in (parse_afad_event(r) for r in raw) if e]
        src_label = 'AFAD TDVMS REST API'
    elif source in ('emsc', 'usgs', 'koeri'):
        lines  = fetch_fdsn_text(source, hours, minmag)
        events = [e for e in (parse_fdsn_line(l) for l in lines) if e]
        src_label = {'emsc': 'EMSC SeismicPortal FDSN', 'usgs': 'USGS FDSN', 'koeri': 'KOERI EIDA FDSN'}[source]
    else:
        log(f'Bilinmeyen kaynak: {source}. Desteklenenler: emsc, afad, koeri')
        sys.exit(1)

    log(f'Ayrıştırıldı: {len(events)} deprem')

    out = {
        'generated': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'source'   : src_label,
        'hours'    : hours,
        'minmag'   : minmag,
        'count'    : len(events),
        'events'   : events,
    }
    if rapor is not None:   # AFAD parçalı çekim raporu (kapsam bütünlüğü; site eksik kapsamı kullanıcıya bildirir)
        out.update(rapor)

    with open(output, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))

    log(f'Kaydedildi: {output} ({len(events)} olay)')

if __name__ == '__main__':
    main()
