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
  V  Bütünlük doğrulayıcı (arsiv_dogrula.py): sağlam arşivde hata yok; kurcalamaları yakalar — kayıt değiştirme (D2),
     satır çoğaltma (D4), sürüm zinciri bozma (D5), git'teki geçmiş satırı silme/değiştirme (D6), bozuk JSON / eksik köken alanı (D1),
     kaynak karışması (D3); yalnız sona ekleme geçer (V5). CLI: hata raporu ayrı yazılır, başarısız doğrulama kayda geçmez,
     doğrulayıcı arşivi değiştirmez (V10); başarılı doğrulama tarih ve sonuçla kaydedilir (V11).
Kullanım: python scripts/test_arsiv_topla.py
"""
import copy, json, os, sys, tempfile, glob
from datetime import datetime, timedelta, timezone
sys.path.insert(0, os.path.dirname(__file__))
import arsiv_topla as A, arsiv_dogrula as V, shutil, subprocess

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
    # V: bütünlük doğrulayıcı
    say, h = V.dogrula(kok)
    dogrula('V0_saglam_arsiv_gecer', not h and say['revizyon'] == 1, (say, h[:3]))
    def kurcala(ad, islem, beklenen, git=False):
        with tempfile.TemporaryDirectory() as k2:
            kk = os.path.join(k2, 'arsiv'); shutil.copytree(kok, kk)
            if git:
                for c in (['git', 'init', '-q'], ['git', 'add', '-A'], ['git', '-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-qm', 'x']): subprocess.run(c, cwd=k2, check=True)
            yol = sorted(glob.glob(f'{kk}/afad/ham/*/*.jsonl'))[0]; sat = open(yol, encoding='utf-8').read().splitlines(True)
            open(yol, 'w', encoding='utf-8').write(''.join(islem(sat)))
            eski = os.getcwd(); os.chdir(k2)
            try: _, hh = V.dogrula('arsiv', git)
            finally: os.chdir(eski)
            dogrula(ad, any(x.startswith(beklenen) for x in hh), hh[:3])
    def degistir(sat):
        r = json.loads(sat[0]); r['kayit']['magnitude'] = '9.9'; return [json.dumps(r, ensure_ascii=False) + '\n'] + sat[1:]
    def zincir_boz(sat):
        r = json.loads(sat[0]); r['surum'] = 3; return [json.dumps(r, ensure_ascii=False) + '\n'] + sat[1:]
    kurcala('V1_kayit_degisirse_D2', degistir, 'D2')
    kurcala('V2_satir_cogaltilirsa_D4', lambda sat: sat + [sat[0]], 'D4')
    kurcala('V3_surum_zinciri_D5', zincir_boz, 'D5')
    kurcala('V4_gecmis_satir_silinirse_D6', lambda sat: sat[1:], 'D6', git=True)
    kurcala('V6_bozuk_json_D1', lambda sat: ['{bozuk\n'] + sat[1:], 'D1')
    def kaynak_karistir(sat):
        r = json.loads(sat[0]); r['kaynak'] = 'EMSC'; return [json.dumps(r, ensure_ascii=False) + '\n'] + sat[1:]
    kurcala('V7_kaynak_karisirsa_D3', kaynak_karistir, 'D3')
    def ozet_sil(sat):
        r = json.loads(sat[0]); del r['icerik_ozeti']; return [json.dumps(r, ensure_ascii=False) + '\n'] + sat[1:]
    kurcala('V8_koken_alani_eksik_D1', ozet_sil, 'D1')
    kurcala('V9_gecmis_satir_degisirse_D6', lambda sat: [sat[0].replace('"surum":1', '"surum": 1')] + sat[1:], 'D6', git=True)
    # V10: CLI — hata raporu ayrı yazılır, BAŞARISIZ doğrulama kayda geçmez, arşiv dosyası doğrulayıcı tarafından değiştirilmez
    with tempfile.TemporaryDirectory() as k2:
        kk = os.path.join(k2, 'arsiv'); shutil.copytree(kok, kk)
        yol = sorted(glob.glob(f'{kk}/afad/ham/*/*.jsonl'))[0]; sat = open(yol, encoding='utf-8').read().splitlines(True)
        open(yol, 'w', encoding='utf-8').write(''.join(sat + [sat[0]]))
        bozuk = open(yol, 'rb').read(); betik = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'arsiv_dogrula.py')
        r1 = subprocess.run([sys.executable, betik, '--kok', kk, '--rapor', f'{k2}/rapor', '--kayit', f'{kk}/dogrulama_kaydi.jsonl'], capture_output=True, text=True)
        rap = json.load(open(f'{k2}/rapor/dogrulama_raporu.json', encoding='utf-8'))
        dogrula('V10_hata_raporu_ayri_kayit_yok', r1.returncode == 1 and rap['sonuc'] == 'KALDI' and rap['hatalar'] and not os.path.exists(f'{kk}/dogrulama_kaydi.jsonl')
                and open(yol, 'rb').read() == bozuk, (r1.returncode, rap.get('sonuc')))
        open(yol, 'w', encoding='utf-8').write(''.join(sat))
        r2 = subprocess.run([sys.executable, betik, '--kok', kk, '--kayit', f'{kk}/dogrulama_kaydi.jsonl', '--asama', 'sonra'], capture_output=True, text=True)
        kay = [json.loads(x) for x in open(f'{kk}/dogrulama_kaydi.jsonl', encoding='utf-8')]
        dogrula('V11_basarili_dogrulama_kaydedilir', r2.returncode == 0 and len(kay) == 1 and kay[0]['sonuc'] == 'GECTI' and kay[0]['zaman'] and kay[0]['asama'] == 'sonra', kay)
    # V5: git'te kayıtlı dosyaya yalnız SONA yeni sürüm satırı eklenirse D6 hatası çıkmaz
    def ekle_yeni(sat):
        r = json.loads(sat[-1]); k = dict(r['kayit'], magnitude='7.7'); y = dict(r, kayit=k, icerik_ozeti=V.ozet(k), surum=r['surum'] + 1, onceki_ozet=r['icerik_ozeti'])
        return sat + [json.dumps(y, ensure_ascii=False) + '\n']
    with tempfile.TemporaryDirectory() as k2:
        kk = os.path.join(k2, 'arsiv'); shutil.copytree(kok, kk)
        for c in (['git', 'init', '-q'], ['git', 'add', '-A'], ['git', '-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-qm', 'x']): subprocess.run(c, cwd=k2, check=True)
        yol = sorted(glob.glob(f'{kk}/afad/ham/*/*.jsonl'))[0]; sat = open(yol, encoding='utf-8').read().splitlines(True)
        open(yol, 'w', encoding='utf-8').write(''.join(ekle_yeni(sat)))
        eski = os.getcwd(); os.chdir(k2)
        try: _, hh = V.dogrula('arsiv', True)
        finally: os.chdir(eski)
        dogrula('V5_yalniz_sona_ekleme_gecer', not hh, hh[:3])
    # 3. çalışma: bekleyen kalmadı
    durum['cagri'].clear(); A.calistir(['afad'], 1, kok, simdi_dt=T0 + timedelta(hours=4), bekleme=0, getiriciler=G)
    dogrula('K4c_bekleyen_kalmadi', durum['cagri'] == [('afad', gunler[0])], durum['cagri'])

for k, v in sonuc.items(): print(f'{v}  {k}')
if hatalar: print('\n'.join(hatalar)); sys.exit(1)
