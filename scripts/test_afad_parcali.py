"""AFAD parçalı çekim testi (F0, 2026-12-07) — ağ gerekmez.

Sahte AFAD sunucusu gerçek API'nin belgelenmiş davranışını taklit eder (AFAD_INTEGRATION_PHASE1.md madde 1):
48 saatten geniş pencerede yalnız son ~11 günü döndürür (sessiz kesme). Denetimler:
  P1 1 Ay (720 sa) → 30 parça; tüm günler gelir (tek istekle gelseydi ~11 gün gelirdi).
  P2 Parça sınırında aynı eventID iki kez gelirse bir kez yazılır.
  P3 Kayıtların içeriği değişmez (ham kayıt == sunucunun verdiği kayıt).
  P4 Bir parça kalıcı hata verirse complete=False ve parça chunks_failed içinde.
  P5 Bir parça LIMIT'e ulaşırsa complete=False ve parça chunks_at_limit içinde.
  P6 24 saat ve altı pencere tek istekle çekilir.
  P7 Hatasız ama baştaki günleri boş dönen API → leading_empty_chunks ve coverage_start doğru; arşiv yoksa complete=False
     ve boş günlük parçalar chunks_empty içinde (2026-12-22: önceden complete=True kalıyordu).
  P8 Boş dönen eski günler arşivde TAM çekilmişse arşivden tamamlanır; complete=True, chunks_from_archive dolu.
  P9 Arşiv yalnız bazı boş günleri kapsıyorsa kapsanmayanlar chunks_empty içinde; complete=False.
  P10 Arşiv kaydı: büyüklük alt sınırı uygulanır, en son 'surum' kullanılır, API'de de olan eventID iki kez yazılmaz (API önceliği).
  P11 Arşivde kısmi gün (pencere tam gün değil) kapsam sayılmaz.
  P12 1 saatlik pencere boş dönerse eksik sayılmaz (doğal olarak olaysız olabilir).
  P13 API başarısız, arşiv tam kapsıyor → parça tamamlanır, başarısız sayılmaz.
Kullanım: python scripts/test_afad_parcali.py
"""
import sys, os, copy, json, tempfile
from datetime import datetime, timezone, timedelta
sys.path.insert(0, os.path.dirname(__file__))
import eq_fetch_turkey as q
BOS_ARSIV = tempfile.mkdtemp(prefix='afad_arsiv_bos_')
q.AFAD_ARSIV_KOK = BOS_ARSIV   # testler depodaki gerçek arşivden etkilenmez; arşiv senaryoları kendi geçici dizinlerini kurar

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
dogrula('P7_bastaki_bos_parcalar', r7['complete'] is False and r7['leading_empty_chunks'] == 19 and len(r7['chunks_empty']) == 19
        and r7['coverage_start'] is not None and r7['coverage_start'] >= (NOW - timedelta(days=11)).strftime('%Y-%m-%dT%H'),
        (r7['complete'], r7['leading_empty_chunks'], len(r7['chunks_empty']), r7['coverage_start']))

# ── Arşiv senaryoları (P8–P13) ──
def arsiv_kur(tam_gunler, ek=None, kismi=()):
    kok = tempfile.mkdtemp(prefix='afad_arsiv_')
    ck = []
    gunler = sorted({e['date'][:10] for e in OLAYLAR} | set(kismi))
    for g in gunler:
        tamgun, kis = g in tam_gunler, g in kismi
        if not (tamgun or kis): continue
        os.makedirs(os.path.join(kok, 'afad', 'ham', g[:4]), exist_ok=True)
        with open(os.path.join(kok, 'afad', 'ham', g[:4], f'{g}.jsonl'), 'w', encoding='utf-8') as f:
            for e in OLAYLAR:
                if e['date'][:10] == g: f.write(json.dumps({'kaynak': 'AFAD', 'kimlik': e['eventID'], 'surum': 1, 'kayit': e}) + '\n')
            for s in (ek or {}).get(g, []): f.write(json.dumps(s) + '\n')
        d0 = datetime.strptime(g, '%Y-%m-%d').replace(tzinfo=timezone.utc)
        bit = d0 + (timedelta(days=1) if tamgun else timedelta(hours=10))
        ck.append({'kaynak': 'AFAD', 'baslangic': d0.strftime('%Y-%m-%dT%H:%M:%SZ'), 'bitis': bit.strftime('%Y-%m-%dT%H:%M:%SZ'), 'durum': 'basarili', 'sinirda': False})
    with open(os.path.join(kok, 'cekim_kaydi.jsonl'), 'w', encoding='utf-8') as f:
        for c in ck: f.write(json.dumps(c) + '\n')
    return kok
tum_gunler = sorted({e['date'][:10] for e in OLAYLAR})
q._afad_request = bas_bos
kok8 = arsiv_kur(set(tum_gunler))
raw8, r8 = q.fetch_afad(720, 2.5, now=NOW, pause=0, arsiv_kok=kok8)
ids8 = [e['eventID'] for e in raw8]
dogrula('P8_arsivle_tamamlama', r8['complete'] and not r8['chunks_empty'] and len(r8['chunks_from_archive']) >= 19 and len(raw8) == len(beklenen)
        and len(ids8) == len(set(ids8)) and all(e == kaynak[e['eventID']] for e in raw8),
        (r8['complete'], len(r8['chunks_empty']), len(r8['chunks_from_archive']), len(raw8), len(beklenen)))
eski_gun = [g for g in tum_gunler if datetime.strptime(g, '%Y-%m-%d').replace(tzinfo=timezone.utc) < NOW - timedelta(days=12)]
kok9 = arsiv_kur(set(tum_gunler) - set(eski_gun[-10:-5]))
raw9, r9 = q.fetch_afad(720, 2.5, now=NOW, pause=0, arsiv_kok=kok9)
dogrula('P9_kismi_arsiv', r9['complete'] is False and 5 <= len(r9["chunks_empty"]) <= 6, (r9['complete'], len(r9['chunks_empty'])))
# P10: düşük büyüklüklü ek kayıt atılır; aynı kimliğin surum 2'si kullanılır; API'de olan kayıt tekrar yazılmaz
g10 = (NOW - timedelta(days=15)).strftime('%Y-%m-%d')
kucuk = dict(OLAYLAR[0], eventID='900001', date=g10 + 'T05:00:00', magnitude='1.2')
rev_k = next(e for e in OLAYLAR if e['date'][:10] == g10 and e['date'][11:13] == '07')
rev = dict(rev_k, magnitude='3.1')
kok10 = arsiv_kur(set(tum_gunler), ek={g10: [{'kaynak': 'AFAD', 'kimlik': '900001', 'surum': 1, 'kayit': kucuk},
                                            {'kaynak': 'AFAD', 'kimlik': rev_k['eventID'], 'surum': 2, 'kayit': rev}]})
raw10, r10 = q.fetch_afad(720, 2.5, now=NOW, pause=0, arsiv_kok=kok10)
by10 = {e['eventID']: e for e in raw10}
q._afad_request = eski
raw10b, _ = q.fetch_afad(720, 2.5, now=NOW, pause=0, arsiv_kok=kok10)   # API çalışırken: API kaydı öncelikli
by10b = {e['eventID']: e for e in raw10b}
dogrula('P10_arsiv_suzgec_surum_oncelik', '900001' not in by10 and by10[rev_k['eventID']]['magnitude'] == '3.1'
        and by10b[rev_k['eventID']]['magnitude'] == '2.6' and len(raw10b) == len({e['eventID'] for e in raw10b}),
        ('900001' in by10, by10.get(rev_k['eventID'], {}).get('magnitude'), by10b.get(rev_k['eventID'], {}).get('magnitude')))
q._afad_request = bas_bos
kok11 = arsiv_kur(set(tum_gunler) - {eski_gun[-15]}, kismi={eski_gun[-15]})
raw11, r11 = q.fetch_afad(720, 2.5, now=NOW, pause=0, arsiv_kok=kok11)
dogrula('P11_kismi_gun_kapsam_sayilmaz', r11['complete'] is False and len(r11['chunks_empty']) >= 1, (r11['complete'], len(r11['chunks_empty'])))
q._afad_request = lambda t0, t1, m: []
raw12, r12 = q.fetch_afad(1, 1.0, now=NOW, pause=0)
dogrula('P12_saatlik_bos_eksik_degil', r12['complete'] and not r12['chunks_empty'], r12)
q._afad_request = eski
a13 = NOW - timedelta(hours=720) + timedelta(hours=24 * 3); hata_parca.add((a13, a13 + timedelta(hours=24)))
raw13, r13 = q.fetch_afad(720, 2.5, now=NOW, pause=0, arsiv_kok=kok8)
hata_parca.clear()
dogrula('P13_basarisiz_parca_arsivle', r13['complete'] and not r13['chunks_failed'] and len(raw13) == len(beklenen), (r13['complete'], r13['chunks_failed'], len(raw13)))

print('Tek istekle (eski davranış) gelen gün sayısı:', gun_tek, '· parçalı:', len(gunler))
for k, v in sonuc.items(): print(f'{v}  {k}')
if hatalar:
    print('\n'.join(hatalar)); sys.exit(1)
