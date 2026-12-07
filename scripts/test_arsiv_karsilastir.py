"""AFAD ↔ EMSC karşılaştırma testi (F2, 2026-12-07) — ağ gerekmez; bilinen farklarla sentetik arşiv.

Sentetik veri: iki tam gün (D1, D2) + bugün (kısmi gün, karşılaştırmaya girmemeli).
  20 AFAD olayı; bunların 15'inin EMSC karşılığı var: AFAD − EMSC = Δt +1,5 sn · 3,0 km kuzey · Δderinlik +2,0 km · ΔML +0,1.
  Karşılığı olan 15 EMSC olayının 10'u auth=AFAD, 5'i auth=KOERI. EMSC'de 3 yalnız-EMSC olay (uzakta). Bir AFAD olayı revize edilir
  (surum 2): güncel sürüm kullanılmalı. Bugünün (kısmi) günündeki olaylar dışarıda kalmalı.
Denetimler:
  C1 ortak dönem = 2 tam gün (kısmi gün dışarıda)    C2 sayılar: eşleşen 15 · yalnız AFAD 5 · yalnız EMSC 3
  C3 Δt medyanı 1,5 sn · kuzey 3,0 km · doğu ≈0 · Δderinlik 2,0 · ΔML 0,1 (yalnız ML↔ML)
  C4 auth grupları ayrı: auth=AFAD n=10, auth≠AFAD n=5      C5 revize kayıt güncel sürümle eşleşir
  C6 ham arşiv dosyaları rapor üretiminden sonra bayt bayt aynı   C7 duyarlılık tablosu 3 eşik seti
  C8 kalıcı veri bağımlılığı uyarısı her raporda (JSON + Markdown başı), aynı çözüm yokken bile
  C9 aynı çözümler (konum ve büyüklük birebir) varsa veriye dayalı uyarı ve ayni_cozum_payi üretilir
Kullanım: python scripts/test_arsiv_karsilastir.py
"""
import copy, glob, os, sys, tempfile
from datetime import datetime, timedelta, timezone
sys.path.insert(0, os.path.dirname(__file__))
import arsiv_topla as T, arsiv_karsilastir as K

T0 = datetime(2026, 12, 7, 12, 0, tzinfo=timezone.utc)
D = [(T0 - timedelta(days=d)).strftime('%Y-%m-%d') for d in (2, 1, 0)]   # D1, D2, bugün
AF, EM = {g: [] for g in D}, {g: [] for g in D}
def zaman(g, i): return datetime.fromisoformat(g).replace(tzinfo=timezone.utc) + timedelta(hours=1 + i, minutes=7)
for n, g in enumerate(D[:2]):
    for i in range(10):
        k = n * 10 + i; t = zaman(g, i); la, lo = 37.0 + i * 0.4, 27.0 + i * 0.9
        AF[g].append({'eventID': str(800000 + k), 'date': (t + timedelta(seconds=1.5)).strftime('%Y-%m-%dT%H:%M:%S.%f')[:-4],
                      'latitude': str(round(la + 3.0 / 111.195, 6)), 'longitude': str(lo), 'depth': '9.0', 'magnitude': f'{2.6 + i * 0.1:.1f}', 'type': 'ML'})
        if i < 15 // 2 + (1 if n == 0 else 0):   # D1: 8, D2: 7 → 15 karşılık
            EM[g].append({'type': 'Feature', 'id': f'E{k}', 'geometry': {'type': 'Point', 'coordinates': [lo, la, -7.0]},
                          'properties': {'time': t.strftime('%Y-%m-%dT%H:%M:%S.%f')[:-3] + 'Z', 'lat': la, 'lon': lo, 'depth': 7.0,
                                         'mag': round(2.5 + i * 0.1, 1), 'magtype': 'ml', 'auth': 'AFAD' if k % 3 else 'KOERI', 'unid': f'E{k}'}})
    for j in range(2 if n == 0 else 1):   # yalnız-EMSC (uzakta): 3
        t = zaman(g, 15 + j)
        EM[g].append({'type': 'Feature', 'id': f'X{n}{j}', 'geometry': {'type': 'Point', 'coordinates': [44.0, 41.5, -10.0]},
                      'properties': {'time': t.strftime('%Y-%m-%dT%H:%M:%S.%f')[:-3] + 'Z', 'lat': 41.5, 'lon': 44.0, 'depth': 10.0, 'mag': 2.2, 'magtype': 'mb', 'auth': 'EMSC', 'unid': f'X{n}{j}'}})
# bugün (kısmi): karşılaştırmaya girmemeli
AF[D[2]].append({'eventID': '899999', 'date': f'{D[2]}T01:00:00', 'latitude': '38', 'longitude': '30', 'depth': '5', 'magnitude': '3.0', 'type': 'ML'})
EM[D[2]].append({'type': 'Feature', 'id': 'BUGUN', 'geometry': {'type': 'Point', 'coordinates': [30, 38, -5]},
                 'properties': {'time': f'{D[2]}T01:00:00.0Z', 'lat': 38, 'lon': 30, 'depth': 5, 'mag': 3.0, 'magtype': 'ml', 'auth': 'AFAD', 'unid': 'BUGUN'}})
k_auth = {'AFAD': sum(1 for g in D[:2] for e in EM[g] if e['properties']['auth'] == 'AFAD'), 'KOERI': sum(1 for g in D[:2] for e in EM[g] if e['properties']['auth'] == 'KOERI')}
G = {'afad': lambda a, b: (f'sahte://afad/{a:%F}', copy.deepcopy(AF.get(a.strftime('%Y-%m-%d'), []))),
     'emsc': lambda a, b: (f'sahte://emsc/{a:%F}', copy.deepcopy(EM.get(a.strftime('%Y-%m-%d'), [])))}

sonuc, hatalar = {}, []
def dogrula(ad, kosul, ayrinti=''):
    sonuc[ad] = 'GEÇTİ' if kosul else 'KALDI'
    if not kosul: hatalar.append(f'{ad}: {ayrinti}')
with tempfile.TemporaryDirectory() as kok:
    T.calistir(['afad', 'emsc'], 3, kok, simdi_dt=T0, bekleme=0, getiriciler=G)
    AF[D[0]][0]['magnitude'] = '2.9'   # revizyon: 2.6 → 2.9
    T.calistir(['afad'], 3, kok, simdi_dt=T0 + timedelta(minutes=30), bekleme=0, getiriciler=G)
    once = {p: open(p, 'rb').read() for p in glob.glob(f'{kok}/*/ham/*/*.jsonl') + [f'{kok}/cekim_kaydi.jsonl']}
    r = K.rapor(kok)
    dogrula('C1_ortak_donem', r['ortak_donem']['gunler'] == D[:2], r['ortak_donem'])
    s = r['sayilar']
    dogrula('C2_sayilar', (s['afad'], s['emsc'], s['eslesen'], s['yalniz_afad'], s['yalniz_emsc']) == (20, 18, 15, 5, 3), s)
    f = r['farklar']; ml = f['buyukluk_ayni_tur'].get('ML↔ML', {})
    dogrula('C3_farklar', f['dt_sn']['medyan'] == 1.5 and abs(f['kuzey_km']['medyan'] - 3.0) < 0.01 and abs(f['dogu_km']['medyan']) < 0.01
            and f['derinlik_km']['medyan'] == 2.0 and abs(ml.get('medyan', 0) - 0.1) < 1e-6 and ml.get('n') == 15, (f['dt_sn'], f['kuzey_km'], f['derinlik_km'], ml))
    dogrula('C4_auth_gruplari', r['farklar_emsc_auth_afad']['dt_sn']['n'] == k_auth['AFAD'] and r['farklar_emsc_auth_diger']['dt_sn']['n'] == k_auth['KOERI'],
            (r['farklar_emsc_auth_afad']['dt_sn']['n'], r['farklar_emsc_auth_diger']['dt_sn']['n'], k_auth))
    dogrula('C5_revizyon_guncel', abs(ml.get('max', 0) - 0.4) < 1e-6, ml)   # revize olay: 2.9 − 2.5 = 0.4
    K.md(r)
    dogrula('C6_arsiv_degismez', all(open(p, 'rb').read() == b for p, b in once.items()))
    dogrula('C7_duyarlilik', [x['eslesen'] for x in r['duyarlilik']] == [15, 15, 15] and len(r['duyarlilik']) == 3, r['duyarlilik'])
    m = K.md(r)
    dogrula('C8_kalici_bagimlilik_uyarisi', r.get('bagimlilik_uyarisi') == K.BAGIMLILIK_UYARISI and 'BAĞIMSIZ' in K.BAGIMLILIK_UYARISI
            and m.splitlines()[2].startswith('> ⚠️') and K.BAGIMLILIK_UYARISI in m and 'ayni_cozum_payi' not in r, m.splitlines()[:3])
# C9: EMSC kayıtları AFAD çözümünün aynısı (konum, derinlik, büyüklük) → veriye dayalı uyarı
for g in D[:2]:
    for e in EM[g]:
        if e['id'].startswith('E'):
            k = next(a for a in AF[g] if a['eventID'] == str(800000 + int(e['id'][1:])))
            e['properties'].update(lat=float(k['latitude']), lon=float(k['longitude']), mag=float(k['magnitude']))
with tempfile.TemporaryDirectory() as kok2:
    T.calistir(['afad', 'emsc'], 3, kok2, simdi_dt=T0, bekleme=0, getiriciler=G); r9 = K.rapor(kok2)
    dogrula('C9_ayni_cozum_uyarisi', r9.get('ayni_cozum_payi', 0) > 0.9 and any('aktarımıdır' in u for u in r9['uyarilar']) and r9['bagimlilik_uyarisi'] == K.BAGIMLILIK_UYARISI,
            (r9.get('ayni_cozum_payi'), r9['uyarilar']))
for k, v in sonuc.items(): print(f'{v}  {k}')
if hatalar: print('\n'.join(hatalar)); sys.exit(1)
