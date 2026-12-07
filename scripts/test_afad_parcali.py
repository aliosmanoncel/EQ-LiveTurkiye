"""AFAD parçalı çekim testi (F0, 2026-12-07) — ağ gerekmez.

Sahte AFAD sunucusu gerçek API'nin belgelenmiş davranışını taklit eder (AFAD_INTEGRATION_PHASE1.md madde 1):
48 saatten geniş pencerede yalnız son ~11 günü döndürür (sessiz kesme). Denetimler:
  P1 1 Ay (720 sa) → 30 parça; tüm günler gelir (tek istekle gelseydi ~11 gün gelirdi).
  P2 Parça sınırında aynı eventID iki kez gelirse bir kez yazılır.
  P3 Kayıtların içeriği değişmez (ham kayıt == sunucunun verdiği kayıt).
  P4 Bir parça kalıcı hata verirse complete=False ve parça chunks_failed içinde.
  P5 Bir parça LIMIT'e ulaşırsa complete=False ve parça chunks_at_limit içinde.
  P6 24 saat ve altı pencere tek istekle çekilir.
  P7 Hatasız ama baştaki günleri boş dönen API → leading_empty_chunks ve coverage_start doğru.
Kullanım: python scripts/test_afad_parcali.py
"""
import sys, os, copy
from datetime import datetime, timezone, timedelta
sys.path.insert(0, os.path.dirname(__file__))
import eq_fetch_turkey as q

NOW = datetime(2026, 12, 7, 14, 0, tzinfo=timezone.utc)
# Her saat başı bir olay; 40 gün geriye
OLAYLAR = [{'eventID': str(100000 + i), 'date': (NOW - timedelta(hours=i)).strftime('%Y-%m-%dT%H:%M:%S'),
            'latitude': '38.1', 'longitude': '35.2', 'depth': '7.0', 'magnitude': '2.6', 'type': 'ML',
            'location': f'TEST-{i}', 'province': 'X', 'district': 'Y'} for i in range(1, 40 * 24)]
cagri, hata_parca, sinir_parca = [], set(), set()

def sahte(t0, t1, minmag):
    cagri.append((t0, t1))
    if (t0, t1) in hata_parca: raise OSError('sahte ağ hatası')
    if (t0, t1) in sinir_parca: return [copy.deepcopy(OLAYLAR[0]) for _ in range(q.LIMIT)]
    p = lambda e: datetime.strptime(e['date'], '%Y-%m-%dT%H:%M:%S').replace(tzinfo=timezone.utc)
    sec = [copy.deepcopy(e) for e in OLAYLAR if t0 <= p(e) <= t1]   # uçlar dahil → sınırdaki olay iki parçada da gelir
    if t1 - t0 > timedelta(hours=48):                                 # gerçek API'nin sessiz kesmesi
        sec = [e for e in sec if p(e) >= t1 - timedelta(days=11)]
    return sec

q._afad_request = sahte
sonuc, hatalar = {}, []
def dogrula(ad, kosul, ayrinti=''):
    sonuc[ad] = 'GEÇTİ' if kosul else 'KALDI'
    if not kosul: hatalar.append(f'{ad}: {ayrinti}')

# Karşılaştırma: tek istek (eski davranış) kaç gün getirirdi?
tek = sahte(NOW - timedelta(hours=720), NOW, 2.5)
gun_tek = len({e['date'][:10] for e in tek})
cagri.clear()

raw, rapor = q.fetch_afad(720, 2.5, now=NOW, pause=0)
gunler = {e['date'][:10] for e in raw}
beklenen = [e for e in OLAYLAR if NOW - timedelta(hours=720) <= datetime.strptime(e['date'], '%Y-%m-%dT%H:%M:%S').replace(tzinfo=timezone.utc) <= NOW]
dogrula('P1_tum_gunler', rapor['chunks'] == 30 and len(cagri) == 30 and len(raw) == len(beklenen) and rapor['complete'] and len(gunler) >= 30,
        f"parça={rapor['chunks']} çağrı={len(cagri)} olay={len(raw)}/{len(beklenen)} gün={len(gunler)} (tek istek: {gun_tek} gün)")
ids = [e['eventID'] for e in raw]
dogrula('P2_tekillestirme', len(ids) == len(set(ids)), f'{len(ids)} vs {len(set(ids))}')
kaynak = {e['eventID']: e for e in OLAYLAR}
dogrula('P3_kayit_degismez', all(e == kaynak[e['eventID']] for e in raw))

cagri.clear(); a = NOW - timedelta(hours=720) + timedelta(hours=24 * 5); hata_parca.add((a, a + timedelta(hours=24)))
raw4, r4 = q.fetch_afad(720, 2.5, now=NOW, pause=0)
dogrula('P4_hatali_parca', r4['complete'] is False and len(r4['chunks_failed']) == 1 and r4['chunks_failed'][0][0] == a.isoformat()
        and len(cagri) == 29 + 1 + q.AFAD_RETRIES, r4['chunks_failed'])
hata_parca.clear()

cagri.clear(); b = NOW - timedelta(hours=720) + timedelta(hours=24 * 9); sinir_parca.add((b, b + timedelta(hours=24)))
raw5, r5 = q.fetch_afad(720, 2.5, now=NOW, pause=0)
dogrula('P5_limit_siniri', r5['complete'] is False and len(r5['chunks_at_limit']) == 1, r5['chunks_at_limit'])
sinir_parca.clear()

cagri.clear(); raw6, r6 = q.fetch_afad(24, 1.0, now=NOW, pause=0)
dogrula('P6_kisa_pencere_tek_istek', len(cagri) == 1 and r6['chunks'] == 1 and r6['complete'], f'çağrı={len(cagri)}')

# P7: hatasız ama baştaki 19 gün boş dönen API (2026-12-07 canlı gözlem) → coverage_start ve leading_empty_chunks doğru
eski = q._afad_request
def bas_bos(t0, t1, minmag):
    return [] if t1 <= NOW - timedelta(days=11) else eski(t0, t1, minmag)
q._afad_request = bas_bos
raw7, r7 = q.fetch_afad(720, 2.5, now=NOW, pause=0)
q._afad_request = eski
dogrula('P7_bastaki_bos_parcalar', r7['complete'] and r7['leading_empty_chunks'] == 19 and r7['coverage_start'] is not None
        and r7['coverage_start'] >= (NOW - timedelta(days=11)).strftime('%Y-%m-%dT%H'), (r7['leading_empty_chunks'], r7['coverage_start']))

print('Tek istekle (eski davranış) gelen gün sayısı:', gun_tek, '· parçalı:', len(gunler))
for k, v in sonuc.items(): print(f'{v}  {k}')
if hatalar:
    print('\n'.join(hatalar)); sys.exit(1)
