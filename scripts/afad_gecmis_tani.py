"""AFAD geçmiş sorgu tanısı (2026-12-07) — yalnız RAPOR; hiçbir veri dosyası yazılmaz.

Soru: deprem.afad.gov.tr/apiv2/event/filter son ~11 günden eski günler için neden 0 olay döndürüyor?
Bilinen kanıt: data/eq_marmara_afad.json 2026-06-23'te AYNI API'den 219.000 saatlik sorguyla üretildi ve 2001–2025 kayıtları
içeriyor → API altı ay önce geçmiş veri döndürüyordu. Bu yüzden kesin bir saklama süresi VARSAYILMAZ; olası nedenler sınanır:
  V1 aynı parametreler (taban çizgisi)            V2 kutu/büyüklük/limit olmadan
  V3 tarih biçimi boşluklu ("YYYY-MM-DD HH:MM:SS") V4 orderby=timedesc
  V5 bilinen geçmiş eventID ile doğrudan sorgu (eq_marmara_afad.json'dan)
  V6 alternatif ağ geçidi servisnet.afad.gov.tr/apigateway/deprem/apiv2/event/filter
  V7 219.000 saatlik tek sorgu (2026-06-23'teki üretimle aynı biçim)
Her yanıtın HTTP durumu, gövde uzunluğu, olay sayısı ve (varsa) en eski/en yeni tarih yazılır.
Kullanım: python scripts/afad_gecmis_tani.py  → Markdown tablo (stdout)
"""
import json, urllib.request
from datetime import datetime, timedelta, timezone

A = 'https://deprem.afad.gov.tr/apiv2/event/filter'
G = 'https://servisnet.afad.gov.tr/apigateway/deprem/apiv2/event/filter'
BOX = '&minlat=34&maxlat=43&minlon=25&maxlon=46'
now = datetime.now(timezone.utc).replace(microsecond=0)
f = lambda d: d.strftime('%Y-%m-%dT%H:%M:%S')
fs = lambda d: d.strftime('%Y-%m-%d %H:%M:%S').replace(' ', '%20')
yakin = now - timedelta(days=3); orta = now - timedelta(days=20)
gun = lambda base, d: (base, base + timedelta(days=1))
K23 = datetime(2023, 2, 6, tzinfo=timezone.utc)

def q(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60) as r:
            body = r.read(); st = r.status
    except urllib.error.HTTPError as e:
        return e.code, 0, None, '', f'HTTP {e.code}'
    except Exception as e:
        return None, 0, None, '', str(e)[:70]
    try:
        j = json.loads(body.decode('utf-8'))
    except Exception:
        return st, len(body), None, '', 'JSON değil: ' + body[:60].decode('utf-8', 'replace')
    ev = j if isinstance(j, list) else (j.get('result') or j.get('data') or j.get('events') or [])
    ts = sorted(str(e.get('date', '')) for e in ev if isinstance(e, dict) and e.get('date'))
    aralik = f'{ts[0][:10]} … {ts[-1][:10]}' if ts else ''
    return st, len(body), len(ev), aralik, ''

testler = []
for ad, (a, b) in [('3 gün önce', gun(yakin, 0)), ('20 gün önce', gun(orta, 0)), ('2023-02-06', gun(K23, 0))]:
    testler += [
        (f'V1 taban · {ad}', f'{A}?start={f(a)}&end={f(b)}{BOX}&minmag=2.5&format=json&limit=2000'),
        (f'V2 yalın · {ad}', f'{A}?start={f(a)}&end={f(b)}&format=json'),
        (f'V3 boşluklu tarih · {ad}', f'{A}?start={fs(a)}&end={fs(b)}{BOX}&minmag=2.5&format=json'),
        (f'V4 orderby · {ad}', f'{A}?start={f(a)}&end={f(b)}{BOX}&minmag=2.5&format=json&orderby=timedesc'),
        (f'V6 servisnet · {ad}', f'{G}?start={f(a)}&end={f(b)}{BOX}&minmag=2.5&format=json&limit=2000'),
    ]
for eid in ('241286', '258366', '700768'):
    testler.append((f'V5 eventid={eid}', f'{A}?eventid={eid}&format=json'))
    testler.append((f'V5 servisnet eventid={eid}', f'{G}?eventid={eid}&format=json'))
testler.append(('V7 219.000 sa tek sorgu (M≥2.0, Marmara kutusu)',
                f'{A}?start={f(now - timedelta(hours=219000))}&end={f(now)}&minlat=39.5&maxlat=41.8&minlon=25.5&maxlon=31.5&minmag=2.0&format=json&limit=2000'))

print(f'## AFAD geçmiş sorgu tanısı ({now.isoformat()})\n')
print('| Sınama | HTTP | Gövde (bayt) | Olay | Tarih aralığı | Not |'); print('|---|---|---|---|---|---|')
for ad, u in testler:
    st, n, k, ar, nt = q(u)
    print(f'| {ad} | {st if st is not None else "–"} | {n} | {k if k is not None else "–"} | {ar} | {nt} |')
