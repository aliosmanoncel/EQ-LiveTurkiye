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

# 2026-12-23: FDSN sorgusunda geçici hatalar yeniden denenir. Önceden EMSC'nin tek bir HTTP 500 yanıtı bütün saatlik güncellemeyi durduruyordu
# (20–22 Aralık'ta üç koşu). Yalnız geçici hatalar (HTTP 429/5xx, bağlantı, zaman aşımı) denenir; 4xx istek hatası hemen yükseltilir.
# Son deneme de başarısızsa hata yine yükseltilir: eksik ya da boş veri yazılmaz.
FDSN_BEKLE_S = (10, 30, 60)   # ilk istekten sonra en çok 3 yeniden deneme; aralarındaki bekleme (sn)

def _fdsn_al(req, source, bekle=None, uyu=None):
    import time, http.client
    bekle = FDSN_BEKLE_S if bekle is None else bekle
    uyu = uyu or time.sleep
    for deneme in range(len(bekle) + 1):
        try:
            with urllib.request.urlopen(req, timeout=30) as yanit:
                return yanit.read()
        except (OSError, http.client.HTTPException) as ex:   # HTTPError ve URLError da OSError'dur
            kod = getattr(ex, 'code', None)
            if (kod is not None and kod != 429 and kod < 500) or deneme == len(bekle):
                raise
            log(f'{source.upper()} geçici hata (deneme {deneme + 1}/{len(bekle) + 1}): {ex} — {bekle[deneme]} sn sonra yeniden')
            uyu(bekle[deneme])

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
    resp = _fdsn_al(req, source).decode('utf-8')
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

# ── 2026-12-22: ham arşivle tamamlama ve gerçek "complete" denetimi ────────────────────────────────────────────────────
# Gözlem (Aşama 0, 2026-12-22): AFAD API'si hatasız yanıt verdiği hâlde ~5–6 günden eski günlük parçaları BOŞ döndürüyor.
# eq_month_afad.json 2026-11-21'den istenmiş, olaylar 12-16'da başlıyordu; 24 parça boş, buna karşın complete=True idi.
# Aynı aralıkta ham arşivde (data/arsiv/afad, scripts/arsiv_topla.py) 76 olay (M≥2.5) var. Düzeltme:
#  1) API'nin boş döndürdüğü (ya da kısmen döndürdüğü) parçalar, arşivde TAM çekilmiş UTC günleriyle kapsanıyorsa arşivden
#     tamamlanır. Arşiv kaydı API kaydıyla aynı nesnedir (kayıt değişmez); aynı eventID'de API kaydı önceliklidir.
#  2) En az 24 saatlik bir parça API'de boş geldi ve arşivle açıklanamıyorsa "chunks_empty"e yazılır ve complete=False olur.
#     (Türkiye kutusunda bir günde hiç olay olmaması pratikte görülmez; 1 saatlik pencere bu denetimin dışındadır.)
# Arşivde "tam gün": cekim_kaydi.jsonl'de AFAD için durum=basarili, sinirda=False ve pencere [G 00:00, G+1 00:00) olan gün.
import os as _os
AFAD_ARSIV_KOK = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', 'data', 'arsiv')
BOS_DENETIM_SAAT = 24

def _utc(dstr):
    """AFAD 'date' alanı (UTC, saat dilimi eki yok) → aware datetime; çözülemezse None."""
    try:
        d = datetime.fromisoformat(str(dstr).replace('Z', ''))
        return d.replace(tzinfo=timezone.utc) if d.tzinfo is None else d.astimezone(timezone.utc)
    except (ValueError, TypeError):
        return None

def arsiv_tam_gunler(kok=None):
    """Arşivde AFAD için tam çekilmiş UTC günleri ('YYYY-MM-DD' kümesi)."""
    yol = _os.path.join(kok or AFAD_ARSIV_KOK, 'cekim_kaydi.jsonl'); gunler = set()
    if not _os.path.exists(yol): return gunler
    with open(yol, encoding='utf-8') as f:
        for satir in f:
            try: k = json.loads(satir)
            except ValueError: continue
            if k.get('kaynak') != 'AFAD' or k.get('durum') != 'basarili' or k.get('sinirda'): continue
            a, b = _utc(k.get('baslangic')), _utc(k.get('bitis'))
            if a and b and a.hour == a.minute == a.second == 0 and b - a == timedelta(days=1): gunler.add(a.strftime('%Y-%m-%d'))
    return gunler

def arsiv_gun_kayitlari(gun, kok=None):
    """Bir UTC gününün arşiv kayıtları: her kimliğin en yüksek 'surum' satırındaki ham AFAD nesnesi."""
    yol = _os.path.join(kok or AFAD_ARSIV_KOK, 'afad', 'ham', gun[:4], f'{gun}.jsonl'); son = {}
    if not _os.path.exists(yol): return []
    with open(yol, encoding='utf-8') as f:
        for satir in f:
            try: s = json.loads(satir)
            except ValueError: continue
            k = str(s.get('kimlik', ''))
            if k and (k not in son or s.get('surum', 0) >= son[k].get('surum', 0)): son[k] = s
    return [s['kayit'] for s in son.values() if isinstance(s.get('kayit'), dict)]

def _gunler(a, b):
    """[a, b) aralığının değdiği UTC günleri."""
    g, out = a.replace(hour=0, minute=0, second=0, microsecond=0), []
    while g < b: out.append(g.strftime('%Y-%m-%d')); g += timedelta(days=1)
    return out

def fetch_afad(hours, minmag, now=None, pause=AFAD_PAUSE_S, arsiv_kok=None):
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
            failed.append([a.isoformat(), b.isoformat()]); counts.append([a.isoformat(), None]); continue
        counts.append([a.isoformat(), len(res)])
        if len(res) >= LIMIT:
            at_limit.append([a.isoformat(), b.isoformat()])
        for e in res:
            key = str(e.get('eventID', '')) or json.dumps(e, sort_keys=True)
            if key in seen: continue
            seen.add(key); raw.append(e)
        if pause and k < len(chunks) - 1: _time.sleep(pause)
    # Arşivle tamamlama: parçanın değdiği ve arşivde TAM çekilmiş her UTC gününden, API'de olmayan kayıtlar eklenir.
    # Parçanın tüm günleri arşivde tamsa parça kapsanmış sayılır: API'de boş ya da başarısız olsa da eksik sayılmaz.
    # Yalnız bir kısmı tamsa o kısmın kayıtları yine eklenir, ama parça (API boşsa) eksik kalır.
    tam = arsiv_tam_gunler(arsiv_kok); gun_onbellek, arsivden, empty = {}, [], []
    for k, (a, b) in enumerate(chunks):
        gl = _gunler(a, b); kapsanir = bool(gl) and all(g in tam for g in gl); eklenen = 0
        for g in (g for g in gl if g in tam):
            if g not in gun_onbellek: gun_onbellek[g] = arsiv_gun_kayitlari(g, arsiv_kok)
            for e in gun_onbellek[g]:
                d = _utc(e.get('date'))
                try: m = float(e.get('magnitude'))
                except (TypeError, ValueError): continue
                if d is None or not (a <= d < b) or m < minmag: continue
                key = str(e.get('eventID', '')) or json.dumps(e, sort_keys=True)
                if key in seen: continue
                seen.add(key); raw.append(e); eklenen += 1
        if eklenen: arsivden.append([a.isoformat(), eklenen])
        if kapsanir:
            if counts[k][1] is None:   # API başarısız ama arşiv bu aralığı tam kapsıyor
                failed = [f for f in failed if f[0] != a.isoformat()]
        n_api = counts[k][1]
        if n_api == 0 and not kapsanir and (b - a) >= timedelta(hours=BOS_DENETIM_SAAT):
            empty.append([a.isoformat(), b.isoformat()])
    raw.sort(key=lambda e: str(e.get('date', '')), reverse=True)
    # Kapsam başlangıcı: verinin gerçekte başladığı an (arşivle tamamlandıktan sonra).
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
        'chunks_empty'   : empty,      # API'de boş, arşivle açıklanamayan ≥24 sa parçalar (eksik sayılır)
        'chunks_from_archive': arsivden,   # [parça başı, arşivden eklenen olay sayısı]
        'complete'       : not failed and not at_limit and not empty,
        'chunk_counts'   : counts,     # API'nin her parçada döndürdüğü olay sayısı (None: başarısız)
        'coverage_start' : (times[0][:19] + 'Z') if times else None,
        'leading_empty_chunks': lead_empty,   # API yanıtına göre (arşiv tamamlaması öncesi)
    }
    log(f'AFAD: {len(raw)} olay · {len(chunks)} parça · başarısız {len(failed)} · sınırda {len(at_limit)} · '
        f'boş (açıklanamayan) {len(empty)} · arşivden tamamlanan parça {len(arsivden)} · baştaki boş parça {lead_empty}')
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
