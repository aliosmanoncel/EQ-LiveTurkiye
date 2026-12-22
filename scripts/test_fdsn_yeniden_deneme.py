"""FDSN (EMSC/USGS) sorgusunda geçici hataların yeniden denenmesi (2026-12-23). Ağ ve bekleme yok.
Kullanım: python scripts/test_fdsn_yeniden_deneme.py"""
import io, json, os, re, sys, tempfile, urllib.error, urllib.request
sys.path.insert(0, os.path.dirname(__file__))
import eq_fetch_turkey as q

gecti = kaldi = 0
def ok(c, ad, ek=''):
    global gecti, kaldi
    gecti, kaldi = gecti + bool(c), kaldi + (not c)
    print('ok  ' if c else 'FAIL', ad, '' if c else ek)

SATIR = '#EventID|Time|...\n20261222_0000001|2026-12-22T21:32:41.09Z|39.1|43.8|7.0|A|B|C|D|ml|3.1|A|EASTERN TURKEY\n'
H = lambda kod: urllib.error.HTTPError('u', kod, 'x', {}, io.BytesIO())
def kos(yanitlar, calistir):
    """yanitlar: sırayla döndürülecek metin ya da yükseltilecek hata. Döner: (sonuç ya da hata, istek sayısı, beklemeler)"""
    import time
    n, uyku, kalan = [0], [], list(yanitlar)
    def ac(req, timeout=None):
        n[0] += 1; y = kalan.pop(0)
        if isinstance(y, Exception): raise y
        return io.BytesIO(y.encode())
    a, b = urllib.request.urlopen, time.sleep
    urllib.request.urlopen, time.sleep = ac, uyku.append
    try: sonuc = calistir()
    except Exception as ex: sonuc = ex
    finally: urllib.request.urlopen, time.sleep = a, b
    return sonuc, n[0], uyku
sorgu = lambda: q.fetch_fdsn_text('emsc', 1, 1.0)

s, n, u = kos([SATIR], sorgu); ok(len(s) == 1 and n == 1 and u == [], 'hatasız yanıt: tek istek, bekleme yok')
s, n, u = kos([H(500), SATIR], sorgu); ok(isinstance(s, list) and len(s) == 1 and n == 2 and u == [10], 'HTTP 500 sonrası yeniden denenir', (s, n, u))
s, n, u = kos([H(503), urllib.error.URLError('ağ'), TimeoutError(), SATIR], sorgu); ok(isinstance(s, list) and n == 4 and u == [10, 30, 60], 'bekleme artar (10, 30, 60 sn); ağ hatası ve zaman aşımı da denenir', (s, n, u))
s, n, u = kos([H(500)] * 9, sorgu); ok(isinstance(s, urllib.error.HTTPError) and n == 4, 'sürekli hata: 4 istekten sonra yükseltilir', (s, n))
s, n, u = kos([H(400), SATIR], sorgu); ok(isinstance(s, urllib.error.HTTPError) and s.code == 400 and n == 1 and u == [], '4xx istek hatası denenmez', (s, n))
s, n, u = kos([H(429), SATIR], sorgu); ok(isinstance(s, list) and n == 2, 'HTTP 429 denenir')
with tempfile.TemporaryDirectory() as d:
    yol = os.path.join(d, 'x.json'); open(yol, 'w').write('eski')
    argv, sys.argv = sys.argv, ['x', '--hours', '1', '--minmag', '1.0', '--output', yol, '--source', 'emsc']
    s, n, u = kos([H(500)] * 9, q.main); ok(isinstance(s, Exception) and open(yol).read() == 'eski', 'tümü başarısızsa eski dosya değişmez')
    s, n, u = kos([H(500), SATIR], q.main); ok(json.load(open(yol))['count'] == 1, 'yeniden denemeden sonra dosya yazılır', s)
    sys.argv = argv
yml = open(os.path.join(os.path.dirname(__file__), '..', '.github', 'workflows', 'eq-update.yml'), encoding='utf-8').read()
ok(re.search(r"cron: '17 \* \* \* \*'", yml) and len(re.findall(r'cron:', yml)) == 1, 'zamanlama: her saat 17. dakika')
print(f'\n{gecti} geçti, {kaldi} başarısız'); sys.exit(1 if kaldi else 0)
