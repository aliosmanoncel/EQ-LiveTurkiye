"""Analiz manifesti denetleyicisi testi (İP1-b PR-1) — ağ gerekmez; git geçmişi (commit 3a9ea8d) gerekir.

Kullanıcı koşulları (2026-12-08):
  K1 Denetleyici yalnız okur: çalıştırma öncesi ve sonrası depo ağacı aynı (Y1).
  K2 Teknik denetim ≠ bilimsel onay: çıktı her zaman bunu söyler (Y2); sayısal yorum yalnız UYARI verir (U1–U3).
  K3 Gerçek verilerle: #89 tamlık denetimi; girdi (commit 3a9ea8d'deki data/eq_historical.json),
     commit, betik özeti, ortam, parametreler ve çıktı birbirine bağlı ve hepsi doğrulanıyor (R1).

Ret testleri (her biri gerçek manifestin tek bir alanı bozularak):
  S1 boş sinirliliklar · S2 geçersiz SHA-256 · S3 kısa commit · S4 kirli_calisma_agaci=true · S5 boş zorunlu dize
  S6 bilinmeyen alan · S7 onceki_analiz var, degisiklik_nedeni yok · S8 ham_tur_bazli ama turler yok
  A1 var olmayan gözleme dayanak · A2 çıktısı listelenmemiş gözlem · A3 yinelenen G numarası
  I1 kimlik sonu ≠ birincil çıktı özeti
  D1 girdi özeti yanlış (değiştirilmiş veri) · D2 betik özeti yanlış · D3 depoda olmayan commit · D4 değiştirilmiş çıktı dosyası
  M1–M6 değişmezlik (geçici git deposunda): değiştirilmiş manifest (commit edilmiş olsa da), silinmiş çıktı,
        bağlantıya çevrilmiş çıktı, yeniden_uretim.jsonl'de geçmiş satırın değişmesi reddedilir; yalnız sona ekleme geçer.
  J1–J3 eksik/eski jsonschema: çökme yok, açık iletiyle çıkış 2, hiçbir denetim yapılmaz.
  P1–P4 yol güvenliği: '..', mutlak yol, depo dışına sembolik bağlantı reddedilir.
  H1–H2 tarihsel commit: girdi/betik commit nesnesinden okunur; güncel dosya farkı veya bağlantısı sonucu etkilemez.
  R2 commit 3a9ea8d girdileriyle bayt düzeyinde yeniden üretim.
  F1–F3 geçersiz yapı: üst düzey liste/null/sayı/metin, bozuk JSON ve iç alanlarda yanlış tür -> çökme yok, KALDI.
  M7–M9 commit edilmiş silme (çıktı, tüm analiz) ve taşıma yakalanır.
Kullanım: python scripts/test_analiz_dogrula.py
"""
import copy, contextlib, hashlib, io, json, os, shutil, subprocess, sys, tempfile
sys.path.insert(0, os.path.dirname(__file__))
import analiz_dogrula as AD

DEPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIKSTUR = os.path.join(DEPO, 'scripts', 'test_veri', 'analiz', '2026-12-08_tamlik-mc-denetimi_0358588b')
SEMA = json.load(open(os.path.join(DEPO, AD.SEMA), encoding='utf-8'))
GERCEK = json.load(open(os.path.join(FIKSTUR, 'manifest.json'), encoding='utf-8'))
sonuc = {}


def kaydet(ad, kosul, ayrinti=''):
    sonuc[ad] = (bool(kosul), ayrinti)


def denetle_kopya(m, cikti_degistir=None):
    """Manifesti geçici bir dizine (gerçek çıktıyla) yazar, denetler; depo içinde hiçbir şey yazmaz."""
    with tempfile.TemporaryDirectory() as t:
        shutil.copytree(os.path.join(FIKSTUR, 'cikti'), os.path.join(t, 'cikti'))
        if cikti_degistir:
            with open(os.path.join(t, 'cikti', 'mc_tablosu.tsv'), 'ab') as f:
                f.write(cikti_degistir)
        p = os.path.join(t, 'manifest.json')
        json.dump(m, open(p, 'w', encoding='utf-8'), ensure_ascii=False)
        return AD.denetle(p, DEPO, SEMA)


def kaldi_mi(s, anahtar):
    return bool(s[anahtar])


def bozuk(yol, deger=None, sil=False):
    m = copy.deepcopy(GERCEK)
    h = m
    for k in yol[:-1]:
        h = h[k]
    if sil:
        del h[yol[-1]]
    else:
        h[yol[-1]] = deger
    return m


def agac_ozeti():
    r = subprocess.run(['git', '-C', DEPO, 'status', '--porcelain', '--untracked-files=all'], capture_output=True, text=True).stdout
    h = hashlib.sha256()
    for satir in sorted(r.splitlines()):
        yol = satir[3:]
        h.update(satir.encode())
        p = os.path.join(DEPO, yol)
        if os.path.isfile(p):
            h.update(open(p, 'rb').read())
    return h.hexdigest()


# ---- R1 gerçek veri: her şey bağlı ve doğrulanıyor
s, u, b = AD.denetle(os.path.join(FIKSTUR, 'manifest.json'), DEPO, SEMA)
kaydet('R1_gercek_manifest_tum_denetimler', not any(s.values()) and not u, {k: v for k, v in s.items() if v} or u)
kaydet('R1b_baglar', GERCEK['veri'][0]['sha256'].startswith('bd303aa3') and GERCEK['yazilim']['commit'].startswith('3a9ea8d')
       and GERCEK['analiz_kimligi'].endswith(GERCEK['ciktilar'][0]['sha256'][:8]) and GERCEK['yazilim']['ortam']['paketler'].get('numpy'))

# ---- Şema retleri
for ad, m in [
    ('S1_bos_sinirliliklar', bozuk(['sinirliliklar'], [])),
    ('S2_gecersiz_sha256', bozuk(['veri', 0, 'sha256'], 'abc123')),
    ('S3_kisa_commit', bozuk(['yazilim', 'commit'], '3a9ea8d')),
    ('S4_kirli_calisma_agaci', bozuk(['yazilim', 'kirli_calisma_agaci'], True)),
    ('S5_bos_zorunlu_dize', bozuk(['soru'], '   ')),
    ('S6_bilinmeyen_alan', bozuk(['sonuc_onaylandi'], True)),
    ('S7_onceki_analiz_gerekcesiz', bozuk(['onceki_analiz'], '2026-12-01_eski-analiz_0123abcd')),
    ('S8_ham_tur_bazli_turler_yok', bozuk(['yontem', 'parametreler', 'buyukluk', 'olcek'], 'ham_tur_bazli')),
]:
    s, _, _ = denetle_kopya(m)
    kaydet(ad, kaldi_mi(s, 'T1_sema'), s['T1_sema'][:1])

# ---- Çapraz atıf ve kimlik
m = copy.deepcopy(GERCEK); m['yorum'][0]['dayanak'] = ['G1', 'G9']
s, _, _ = denetle_kopya(m); kaydet('A1_olmayan_gozleme_dayanak', kaldi_mi(s, 'T2_capraz_atif'), s['T2_capraz_atif'])
m = copy.deepcopy(GERCEK); m['gozlem'][0]['cikti'] = 'cikti/yok.tsv'
s, _, _ = denetle_kopya(m); kaydet('A2_listelenmemis_cikti', kaldi_mi(s, 'T2_capraz_atif'), s['T2_capraz_atif'])
m = copy.deepcopy(GERCEK); m['gozlem'][1]['no'] = 'G1'
s, _, _ = denetle_kopya(m); kaydet('A3_yinelenen_G', kaldi_mi(s, 'T2_capraz_atif'), s['T2_capraz_atif'])
m = copy.deepcopy(GERCEK); m['analiz_kimligi'] = '2026-12-08_tamlik-mc-denetimi_deadbeef'
s, _, _ = denetle_kopya(m); kaydet('I1_kimlik_ozet_uyumsuz', kaldi_mi(s, 'T3_kimlik'), s['T3_kimlik'])

# ---- Gerçek dosyalarla bütünlük
s, _, _ = denetle_kopya(bozuk(['veri', 0, 'sha256'], '0' * 64)); kaydet('D1_girdi_ozeti_yanlis', kaldi_mi(s, 'T4_girdi'), s['T4_girdi'])
s, _, _ = denetle_kopya(bozuk(['yazilim', 'betik', 'sha256'], '1' * 64)); kaydet('D2_betik_ozeti_yanlis', kaldi_mi(s, 'T5_yazilim'), s['T5_yazilim'])
s, _, _ = denetle_kopya(bozuk(['yazilim', 'commit'], 'f' * 40)); kaydet('D3_olmayan_commit', kaldi_mi(s, 'T5_yazilim'), s['T5_yazilim'])
s, _, _ = denetle_kopya(GERCEK, cikti_degistir=b'\n# eklenti'); kaydet('D4_degistirilmis_cikti', kaldi_mi(s, 'T6_cikti'), s['T6_cikti'])

# ---- U1 yorum uyarısı: bilimsel denetim değil, uyarı
def yorum_uyar(metin):
    m = copy.deepcopy(GERCEK); m['yorum'][0]['metin'] = metin; return AD.u1_yorum(m)
kaydet('U1_sayisal_sonuc_uyarir', bool(yorum_uyar('1980–1989 eşiği 4.4 kestiriminin altında (G1).')))
kaydet('U2_tanimlayicilar_uyarmaz', not yorum_uyar('1980–1989 ve 1900–1964 (G1, G2): MAXC+0.2 ve GFT %90 ile; §6, Tablo 2, '
                                                   'doi 10.1785/0220200231, sürüm 1.0.0, commit 3a9ea8d, #89, 2026-12-08.'))
m = copy.deepcopy(GERCEK); m['yorum'][0]['metin'] = 'Oran %74 olarak bulundu (G1).'
s, u, _ = denetle_kopya(m); kaydet('U3_uyari_kaldi_sayilmaz', bool(u) and not any(s.values()), u)

# ---- M değişmezlik: geçici git deposunda
with tempfile.TemporaryDirectory() as t:
    def g(*a): subprocess.run(['git', '-C', t, *a], check=True, capture_output=True)
    g('init', '-q'); g('config', 'user.email', 't@t'); g('config', 'user.name', 't')
    os.makedirs(os.path.join(t, 'docs')); shutil.copy(os.path.join(DEPO, AD.SEMA), os.path.join(t, AD.SEMA))
    hedef = os.path.join(t, 'analizler', GERCEK['analiz_kimligi'])
    shutil.copytree(FIKSTUR, hedef)
    open(os.path.join(hedef, 'yeniden_uretim.jsonl'), 'w').write('{"tarih":"2026-12-08","sonuc":"esit"}\n')
    g('add', '-A'); g('commit', '-q', '-m', 'ilk')
    kaydet('M0_temiz_gecer', AD.t7_degismezlik(t) == [])
    with open(os.path.join(hedef, 'yeniden_uretim.jsonl'), 'a') as f:
        f.write('{"tarih":"2026-12-09","sonuc":"esit"}\n')
    kaydet('M1_yalniz_sona_ekleme_gecer', AD.t7_degismezlik(t) == [])
    open(os.path.join(hedef, 'yeniden_uretim.jsonl'), 'w').write('{"tarih":"2026-12-08","sonuc":"fark"}\n')
    kaydet('M2_gecmis_satir_degisimi_red', bool(AD.t7_degismezlik(t)))
    g('checkout', '-q', '--', '.')
    mp = os.path.join(hedef, 'manifest.json'); open(mp, 'a').write(' ')
    kaydet('M3_manifest_degisimi_red', bool(AD.t7_degismezlik(t)))
    g('checkout', '-q', '--', '.')
    os.remove(os.path.join(hedef, 'cikti', 'mc_tablosu.tsv'))
    kaydet('M4_cikti_silme_red', bool(AD.t7_degismezlik(t)))

# ---- Y yalnız okuma ve uyarı notu (CLI)
once = agac_ozeti()
tampon = io.StringIO()
with contextlib.redirect_stdout(tampon):
    kod = AD.main([os.path.join(FIKSTUR, 'manifest.json'), '--depo', DEPO])
kaydet('Y1_depo_agaci_degismedi', agac_ozeti() == once)
kaydet('Y2_bilimsel_onay_degil_notu', AD.UYARI_NOTU in tampon.getvalue() and kod == 0, tampon.getvalue()[-200:])

# ---- J bağımlılık: eksik veya eski jsonschema -> çökmeden, açık iletiyle çıkış 2
import importlib.metadata as _im, types
def cli_calistir():
    tmp = io.StringIO()
    try:
        with contextlib.redirect_stdout(tmp):
            kod = AD.main([os.path.join(FIKSTUR, 'manifest.json'), '--depo', DEPO])
    except Exception as e:  # çökme = test başarısız
        return 'COKTU', f'{type(e).__name__}: {e}'
    return kod, tmp.getvalue()
_gercek_mod, _gercek_ver = sys.modules.get('jsonschema'), _im.version
sys.modules['jsonschema'] = None                                  # import -> ImportError
kod, cik = cli_calistir()
kaydet('J1_eksik_jsonschema_temiz_cikis', kod == 2 and 'jsonschema>=4.18' in cik and 'Hiçbir denetim yapılmadı' in cik, cik)
sys.modules['jsonschema'] = types.ModuleType('jsonschema')        # Draft202012Validator yok
_im.version = lambda ad: '3.2.0' if ad == 'jsonschema' else _gercek_ver(ad)
kod, cik = cli_calistir()
kaydet('J2_eski_jsonschema_temiz_cikis', kod == 2 and '3.2.0' in cik and '4.18' in cik, cik)
_im.version = _gercek_ver
if _gercek_mod is not None:
    sys.modules['jsonschema'] = _gercek_mod
else:
    del sys.modules['jsonschema']
kod, _ = cli_calistir(); kaydet('J3_uygun_surumle_normal', kod == 0)

# ---- P yol güvenliği: depo/analiz dizini dışına çıkılamaz
s, _, _ = denetle_kopya(bozuk(['ciktilar', 0, 'yol'], '../../etc/passwd'))
kaydet('P1_cikti_noktanokta_red', kaldi_mi(s, 'T6_cikti') and any('güvensiz' in x for x in s['T6_cikti']), s['T6_cikti'])
s, _, _ = denetle_kopya(bozuk(['veri', 0, 'yol'], '/etc/passwd'))
kaydet('P2_girdi_mutlak_yol_red', kaldi_mi(s, 'T4_girdi') and any('güvensiz' in x for x in s['T4_girdi']), s['T4_girdi'])
s, _, _ = denetle_kopya(bozuk(['yazilim', 'betik', 'yol'], 'docs/../../disari.py'))
kaydet('P3_betik_noktanokta_red', kaldi_mi(s, 'T5_yazilim') and 'güvensiz' in s['T5_yazilim'][0], s['T5_yazilim'])
with tempfile.TemporaryDirectory() as t, tempfile.TemporaryDirectory() as disari:
    open(os.path.join(disari, 'gizli.tsv'), 'wb').write(open(os.path.join(FIKSTUR, 'cikti', 'mc_tablosu.tsv'), 'rb').read())
    os.makedirs(os.path.join(t, 'cikti'))
    os.symlink(os.path.join(disari, 'gizli.tsv'), os.path.join(t, 'cikti', 'mc_tablosu.tsv'))  # özet tutsa bile
    json.dump(GERCEK, open(os.path.join(t, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    s, _, _ = AD.denetle(os.path.join(t, 'manifest.json'), DEPO, SEMA)
    kaydet('P4_cikti_sembolik_bag_red', kaldi_mi(s, 'T6_cikti') and 'sembolik' in s['T6_cikti'][0], s['T6_cikti'])

# ---- H tarihsel commit: girdi/betik commit 3a9ea8d nesnesinden okunur, güncel dosya karışmaz
with tempfile.TemporaryDirectory() as t:
    klon = os.path.join(t, 'klon')
    subprocess.run(['git', 'clone', '-q', '--shared', '--no-checkout', DEPO, klon], check=True)
    subprocess.run(['git', '-C', klon, 'checkout', '-q', GERCEK['yazilim']['commit']], check=True)
    os.makedirs(os.path.join(klon, 'docs'), exist_ok=True)
    shutil.copy(os.path.join(DEPO, AD.SEMA), os.path.join(klon, AD.SEMA))
    p = os.path.join(klon, 'data', 'eq_historical.json')
    open(p, 'ab').write(b'\n')                                    # güncel dosya artık farklı
    s, _, bilgi = AD.denetle(os.path.join(FIKSTUR, 'manifest.json'), klon, SEMA)
    kaydet('H1_guncel_dosya_farkli_commit_icerigi_gecer', not s['T4_girdi'] and not s['T5_yazilim'] and bilgi
           and 'commit içeriğiyle' in bilgi[0], (s['T4_girdi'], bilgi))
    os.remove(p); os.symlink('/etc/hostname', p)                 # güncel dosya dışarıya bağlantı
    s, _, bilgi = AD.denetle(os.path.join(FIKSTUR, 'manifest.json'), klon, SEMA)
    kaydet('H2_calisma_agaci_bagi_izlenmez', not s['T4_girdi'] and not bilgi, (s['T4_girdi'], bilgi))

# ---- R2 bayt düzeyinde yeniden üretim (commit 3a9ea8d girdileri, güncel dosyalar değil)
with tempfile.TemporaryDirectory() as t:
    c = GERCEK['yazilim']['commit']
    for yol, ad in [(GERCEK['yazilim']['betik']['yol'], 'betik.py'), (GERCEK['veri'][0]['yol'], 'girdi.json')]:
        open(os.path.join(t, ad), 'wb').write(subprocess.run(['git', '-C', DEPO, 'show', f'{c}:{yol}'], capture_output=True, check=True).stdout)
    girdi_ozet = hashlib.sha256(open(os.path.join(t, 'girdi.json'), 'rb').read()).hexdigest()
    r = subprocess.run([sys.executable, '-I', os.path.join(t, 'betik.py'), os.path.join(t, 'girdi.json')], capture_output=True)
    ozet = hashlib.sha256(r.stdout).hexdigest()
    fikstur = open(os.path.join(FIKSTUR, 'cikti', 'mc_tablosu.tsv'), 'rb').read()
    kaydet('R2_yeniden_uretim_bayt_esit', r.returncode == 0 and r.stdout == fikstur and ozet == GERCEK['ciktilar'][0]['sha256']
           and girdi_ozet == GERCEK['veri'][0]['sha256'], f'girdi {girdi_ozet[:12]} · çıktı {ozet[:12]} · beklenen {GERCEK["ciktilar"][0]["sha256"][:12]}')
    print(f'R2 ayrıntı: commit {c[:7]} · girdi sha256 {girdi_ozet} · çıktı sha256 {ozet} · bayt {len(r.stdout)}')

# ---- M5 commit edilmiş sonradan değişiklik de yakalanır
with tempfile.TemporaryDirectory() as t:
    def g(*a): subprocess.run(['git', '-C', t, *a], check=True, capture_output=True)
    g('init', '-q'); g('config', 'user.email', 't@t'); g('config', 'user.name', 't')
    hedef = os.path.join(t, 'analizler', GERCEK['analiz_kimligi']); shutil.copytree(FIKSTUR, hedef)
    g('add', '-A'); g('commit', '-q', '-m', 'ilk')
    open(os.path.join(hedef, 'manifest.json'), 'a').write(' ')
    g('commit', '-qam', 'sessiz düzeltme')
    kaydet('M5_commitli_degisiklik_red', bool(AD.t7_degismezlik(t)), AD.t7_degismezlik(t))
    os.remove(os.path.join(hedef, 'cikti', 'mc_tablosu.tsv')); os.symlink('/etc/hostname', os.path.join(hedef, 'cikti', 'mc_tablosu.tsv'))
    kaydet('M6_bag_ile_degistirme_red', any('bağlantı' in x for x in AD.t7_degismezlik(t)), AD.t7_degismezlik(t))

# ---- F geçersiz yapı: hiçbir girdide çökme yok, kontrollü KALDI
def ham_denetle(icerik):
    with tempfile.TemporaryDirectory() as t:
        p = os.path.join(t, 'manifest.json'); open(p, 'w', encoding='utf-8').write(icerik)
        try:
            return AD.denetle(p, DEPO, SEMA), None
        except Exception as e:
            return None, f'{type(e).__name__}: {e}'
ust_tur_hatalari = []
for icerik in ['[]', 'null', '42', '"metin"', 'true', '[{"sema_surumu": "0.1"}]', '{bozuk json', '']:
    r, hata = ham_denetle(icerik)
    if hata or not r[0]['T1_sema'] or not all(r[0][k] for k in AD.DENETIMLER):
        ust_tur_hatalari.append((icerik, hata or {k: v for k, v in r[0].items() if not v}))
kaydet('F1_ust_duzey_tur_hatasi_cokmez_KALDI', not ust_tur_hatalari, ust_tur_hatalari)
r, _ = ham_denetle('[]'); kaydet('F1b_ileti_turu_soyler', r and 'list' in r[0]['T1_sema'][0], r and r[0]['T1_sema'])
ic_hatalar = []
for anahtar in ['veri', 'yazilim', 'yontem', 'ciktilar', 'gozlem', 'yorum', 'sinirliliklar', 'dogrulama', 'analiz_kimligi']:
    for yanlis in [None, [], {}, 7, 'x', [None], [7], [[]]]:
        if anahtar == 'yorum' and yanlis == []:
            continue  # yorum isteğe bağlıdır; boş liste geçerlidir
        m = copy.deepcopy(GERCEK); m[anahtar] = yanlis
        r, hata = ham_denetle(json.dumps(m, ensure_ascii=False))
        if hata or not r[0]['T1_sema']:
            ic_hatalar.append((anahtar, repr(yanlis), hata or 'T1 geçti'))
for yol in [['yazilim', 'betik'], ['yazilim', 'ortam'], ['yontem', 'parametreler'], ['veri', 0], ['ciktilar', 0], ['gozlem', 0], ['yorum', 0]]:
    for yanlis in [None, [], 'x', 7]:
        r, hata = ham_denetle(json.dumps(bozuk(yol, yanlis), ensure_ascii=False))
        if hata or not r[0]['T1_sema']:
            ic_hatalar.append(('/'.join(map(str, yol)), repr(yanlis), hata or 'T1 geçti'))
kaydet('F2_ic_alan_tur_hatalari_cokmez_KALDI', not ic_hatalar, ic_hatalar[:5])
tampon = io.StringIO()
with tempfile.TemporaryDirectory() as t:
    p = os.path.join(t, 'manifest.json'); open(p, 'w').write('null')
    try:
        with contextlib.redirect_stdout(tampon):
            kod = AD.main([p, '--depo', DEPO])
    except Exception as e:
        kod = f'COKTU {e}'
kaydet('F3_cli_null_manifest_cikis1', kod == 1 and 'KALDI  T1_sema' in tampon.getvalue(), (kod, tampon.getvalue()[:200]))

# ---- M7–M8 commit edilmiş silinme ve taşıma
with tempfile.TemporaryDirectory() as t:
    def g(*a): subprocess.run(['git', '-C', t, *a], check=True, capture_output=True)
    g('init', '-q'); g('config', 'user.email', 't@t'); g('config', 'user.name', 't')
    hedef = os.path.join(t, 'analizler', GERCEK['analiz_kimligi']); shutil.copytree(FIKSTUR, hedef)
    g('add', '-A'); g('commit', '-q', '-m', 'ilk')
    open(os.path.join(t, 'BENIOKU'), 'w').write('x'); g('add', '-A'); g('commit', '-q', '-m', 'ilgisiz')
    g('rm', '-q', os.path.join('analizler', GERCEK['analiz_kimligi'], 'cikti', 'mc_tablosu.tsv'))
    g('commit', '-q', '-m', 'çıktıyı sil')
    s7 = AD.t7_degismezlik(t)
    kaydet('M7_commitli_cikti_silme_red', any('mc_tablosu.tsv' in x and "HEAD'de yok" in x for x in s7), s7)
    g('rm', '-rq', 'analizler'); g('commit', '-q', '-m', 'tüm analizi sil')
    s7 = AD.t7_degismezlik(t)
    kaydet('M8_commitli_manifest_silme_red', any('manifest.json' in x and "HEAD'de yok" in x for x in s7), s7)
with tempfile.TemporaryDirectory() as t:
    def g(*a): subprocess.run(['git', '-C', t, *a], check=True, capture_output=True)
    g('init', '-q'); g('config', 'user.email', 't@t'); g('config', 'user.name', 't')
    hedef = os.path.join(t, 'analizler', GERCEK['analiz_kimligi']); shutil.copytree(FIKSTUR, hedef)
    g('add', '-A'); g('commit', '-q', '-m', 'ilk')
    g('mv', os.path.join('analizler', GERCEK['analiz_kimligi']), os.path.join('analizler', 'yeni-ad'))
    g('commit', '-q', '-m', 'taşı')
    s7 = AD.t7_degismezlik(t)
    kaydet('M9_commitli_tasima_red', any(GERCEK['analiz_kimligi'] in x and "HEAD'de yok" in x for x in s7), s7)

hatali = 0
for ad, (ok, ayr) in sonuc.items():
    print(f"{'GEÇTİ' if ok else 'KALDI'}  {ad}" + ('' if ok or not ayr else f'  {ayr}'))
    hatali += not ok
print(f'{len(sonuc) - hatali}/{len(sonuc)} geçti')
sys.exit(1 if hatali else 0)
