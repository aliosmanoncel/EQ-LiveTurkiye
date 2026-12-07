"""Ham katalog arşivi testi (F1, 2026-12-07) — ağ gerekmez; sahte AFAD/EMSC getiricileri.

Kullanıcı koşulları:
  K1 AFAD ve EMSC ayrı dizinlerde (data/arsiv/afad, data/arsiv/emsc); hiçbir dosyada öteki kaynağın satırı yok.
  K2 "kayit" alanı kaynağın gönderdiği nesneyle birebir aynı; ikinci çalışmada eski dosya baytları DEĞİŞMEZ (yalnız sona eklenir).
  K4 Başarısız pencere çalışma içinde DENEME kez denenir; yine başarısızsa kaydedilir ve SONRAKİ çalışmada yeniden denenir;
     başarıyla çekilince bekleyenlerden düşer.
  K5 Aynı kayıt ikinci kez gelirse yazılmaz (yinelenen); aynı kimlik farklı içerikle gelirse surum=2 + onceki_ozet ile eklenir,
     surum=1 satırı korunur.
  K6 Her satırda kaynak, kimlik, alinma_zamani, sorgu.url, sorgu.baslangic/bitis, icerik_ozeti, surum var.
  K7 Kayıt kendi oluş gününün dosyasına yazılır (sorgu penceresinin değil).
Kullanım: python scripts/test_arsiv_topla.py
"""
import copy, json, os, sys, tempfile, glob
from datetime import datetime, timedelta, timezone
sys.path.insert(0, os.path.dirname(__file__))
import arsiv_topla as A

T0 = datetime(2026, 12, 7, 12, 0, tzinfo=timezone.utc)
def afad_k(i, gun, mag='2.1'): return {'eventID': str(900000 + i), 'date': f'{gun}T0{i % 9}:10:00', 'latitude': '38.1', 'longitude': '35.2',
                                       'depth': '7.0', 'magnitude': mag, 'type': 'ML', 'location': f'A-{i}', 'province': 'X', 'district': 'Y', 'isEventUpdate': False}
def emsc_k(i, gun): return {'type': 'Feature', 'id': f'2026120{i}_000000{i}', 'geometry': {'type': 'Point', 'coordinates': [35.2, 38.1, -7.0]},
                             'properties': {'time': f'{gun}T0{i % 9}:10:00.0Z', 'mag': 2.0, 'magtype': 'ml', 'auth': 'AFAD', 'unid': f'2026120{i}_000000{i}'}}
gunler = [(T0 - timedelta(days=d)).strftime('%Y-%m-%d') for d in range(3)]
AF = {g: [afad_k(i + 10 * n, g) for i in range(4)] for n, g in enumerate(gunler)}
EM = {g: [emsc_k(i + 10 * n, g) for i in range(3)] for n, g in enumerate(gunler)}
durum = {'afad_hata': set(), 'cagri': []}
def sahte_afad(a, b):
    g = a.strftime('%Y-%m-%d'); durum['cagri'].append(('afad', g))
    if g in durum['afad_hata']: raise OSError('sahte ağ hatası')
    return f'sahte://afad/{g}', copy.deepcopy(AF.get(g, []))
def sahte_emsc(a, b):
    g = a.strftime('%Y-%m-%d'); durum['cagri'].append(('emsc', g)); return f'sahte://emsc/{g}', copy.deepcopy(EM.get(g, []))
G = {'afad': sahte_afad, 'emsc': sahte_emsc}

sonuc, hatalar = {}, []
def dogrula(ad, kosul, ayrinti=''):
    sonuc[ad] = 'GEÇTİ' if kosul else 'KALDI'
    if not kosul: hatalar.append(f'{ad}: {ayrinti}')
def satirlar(kok, kaynak): return [json.loads(s) for p in sorted(glob.glob(f'{kok}/{kaynak}/ham/*/*.jsonl')) for s in open(p, encoding='utf-8') if s.strip()]

with tempfile.TemporaryDirectory() as kok:
    # 1. çalışma: AFAD'ın en eski günü kalıcı hata verir
    durum['afad_hata'].add(gunler[2])
    r1 = A.calistir(['afad', 'emsc'], 3, kok, simdi_dt=T0, bekleme=0, getiriciler=G)
    af, em = satirlar(kok, 'afad'), satirlar(kok, 'emsc')
    dogrula('K1_bagimsiz_dizinler', all(s['kaynak'] == 'AFAD' for s in af) and all(s['kaynak'] == 'EMSC' for s in em)
            and len(af) == 8 and len(em) == 9, (len(af), len(em)))
    kaynak_af = {k['eventID']: k for g in AF.values() for k in g}
    dogrula('K2_kayit_birebir', all(s['kayit'] == kaynak_af[s['kimlik']] for s in af))
    alan = {'kaynak', 'kimlik', 'alinma_zamani', 'sorgu', 'icerik_ozeti', 'surum', 'kayit'}
    dogrula('K6_koken_alanlari', all(alan <= set(s) and {'url', 'baslangic', 'bitis'} <= set(s['sorgu']) for s in af + em))
    hata_satiri = [x for x in r1 if x['kaynak'] == 'AFAD' and x['durum'] == 'basarisiz']
    dogrula('K4a_calisma_ici_deneme', len(hata_satiri) == 1 and hata_satiri[0]['deneme'] == A.DENEME
            and durum['cagri'].count(('afad', gunler[2])) == A.DENEME, hata_satiri)
    dogrula('K7_olus_gunu_dosyasi', all(os.path.basename(p)[:10] == json.loads(open(p).readline())['kayit']['date'][:10]
                                        for p in glob.glob(f'{kok}/afad/ham/*/*.jsonl')))
    once = {p: open(p, 'rb').read() for p in glob.glob(f'{kok}/*/ham/*/*.jsonl')}

    # 2. çalışma (ertesi gün): hata giderildi; bir AFAD kaydı revize edildi; diğerleri aynı
    durum['afad_hata'].clear(); durum['cagri'].clear()
    AF[gunler[0]][1]['magnitude'] = '2.4'; AF[gunler[0]][1]['isEventUpdate'] = True
    r2 = A.calistir(['afad', 'emsc'], 2, kok, simdi_dt=T0 + timedelta(hours=3), bekleme=0, getiriciler=G)
    dogrula('K4b_sonraki_calismada_yeniden', ('afad', gunler[2]) in durum['cagri']
            and any(x['kaynak'] == 'AFAD' and x['baslangic'].startswith(gunler[2]) and x['durum'] == 'basarili' and x['yeniden_deneme'] for x in r2), r2)
    af2 = satirlar(kok, 'afad'); kim = AF[gunler[0]][1]['eventID']
    sur = sorted((s['surum'], s['kayit']['magnitude']) for s in af2 if s['kimlik'] == kim)
    rev = [s for s in af2 if s['kimlik'] == kim and s['surum'] == 2]
    dogrula('K5a_revizyon_surum2', sur == [(1, '2.1'), (2, '2.4')] and rev and rev[0]['onceki_ozet'] != rev[0]['icerik_ozeti'], sur)
    yin = sum(x.get('yinelenen', 0) for x in r2 if x['durum'] == 'basarili')
    dogrula('K5b_yinelenen_yazilmaz', len(af2) == 8 + 4 + 1 and yin == 3 + 4 + 3 + 3, (len(af2), yin))
    dogrula('K2b_eski_baytlar_degismez', all(open(p, 'rb').read().startswith(b) for p, b in once.items()))
    # 3. çalışma: bekleyen kalmadı
    durum['cagri'].clear(); A.calistir(['afad'], 1, kok, simdi_dt=T0 + timedelta(hours=4), bekleme=0, getiriciler=G)
    dogrula('K4c_bekleyen_kalmadi', durum['cagri'] == [('afad', gunler[0])], durum['cagri'])

for k, v in sonuc.items(): print(f'{v}  {k}')
if hatalar: print('\n'.join(hatalar)); sys.exit(1)
