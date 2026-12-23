"""Birim testleri: artçı dizisi dosyası (scripts/dizi_turet.py). Ağ gerekmez. Kullanım (depo kökünde): python3 scripts/test_dizi_turet.py"""
import copy, json, os, shutil, sys, tempfile
from datetime import datetime, timedelta, timezone
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dizi_turet as D

gecti = kaldi = 0
def ok(c, m, e=None):
    global gecti, kaldi
    if c: gecti += 1
    else: kaldi += 1
    print(('ok   ' if c else 'FAIL ') + m + ('' if c or e is None else f'  {e}'))

T0 = datetime(2026, 12, 19, 21, 36, 22, tzinfo=timezone.utc)
an = lambda gun: (T0 + timedelta(days=gun)).strftime('%Y-%m-%dT%H:%M:%SZ')
TANIM = dict(id='ana', baslik='Deneme', R_km=100, gun=40)
ANA = dict(id='ana', time=an(0), lat=39.0, lon=43.7, dep=10, mag=5.7, mtype='mw')
hk = lambda i, t, m, lat=39.0: dict(id=i, time=an(t), lat=lat, lon=43.7, dep=7, mag=m, mtype='ml')
ak = lambda i, t, m, al, lat=39.0: dict(hk(i, t, m, lat), alinma=an(al), kaynak='arsiv')
hafta = lambda gen, ev: dict(generated=an(gen), hours=168, events=ev)
def kos(ars, haf, onc=None, bitis=3.0, tanim=TANIM):
    return D.birlestir(tanim, {r['id']: r for r in ars}, an(bitis), haf, onc)
M = lambda n: {o['id']: o['mag'] for o in n['olaylar']}
A0 = dict(ANA, alinma=an(1), kaynak='arsiv')

n, h = kos([A0, ak('a', 1, 2.2, 2), ak('b', 2, 1.7, 2.5)], hafta(3, [ANA, hk('a', 1, 2.0), hk('b', 2, 1.7), hk('c', 2.9, 1.9)]))
ok(M(n) == {'a': 2.0, 'b': 1.7, 'c': 1.9}, 'son alınan sürüm geçerli: haftalık daha yeni', M(n))
ok([(f['id'], f['tur']) for f in n['arsivden_farkli']] == [('a', 'büyüklük'), ('c', 'arşivde yok')], 'arşivden farklar yazılır', n['arsivden_farkli'])
n, h = kos([A0, ak('a', 1, 2.4, 3.2)], hafta(3, [ANA, hk('a', 1, 2.0)]), bitis=3.2); ok(M(n) == {'a': 2.4}, 'arşiv daha yeni alındıysa arşiv geçerli', M(n))
n, h = kos([A0, ak('a', 1, 2.4, 3)], hafta(3, [ANA, hk('a', 1, 2.0)])); ok(M(n) == {'a': 2.0}, 'eşit zamanda haftalık önce gelir')
n, h = kos([A0], hafta(3, [ANA, hk('yakin', 1, 2.0), hk('uzak', 1, 3.0, 41.0), hk('once', -1, 3.0), dict(hk('ana2', 0, 5.0), time=an(30 / 86400))])); ok(M(n) == {'yakin': 2.0}, 'yarıçap, ana şoktan önce ve ilk 1 dakika süzülür', M(n))

# Geç eklenen olay (Muradiye 20261221_0000470): arşivin son çekiminden sonra belirir
ok('c' not in M(kos([A0, ak('a', 1, 2, 2)], hafta(3, [ANA, hk('a', 1, 2)]))[0]) and kos([A0, ak('a', 1, 2, 2)], hafta(3.05, [ANA, hk('a', 1, 2), hk('c', 1.6, 2.1)]))[0]['arsivden_farkli'][0]['tur'] == 'arşivde yok', 'geç eklenen olay haftalık dosyadan alınır ve yazılır')
ok(kos([A0], hafta(3.5, [ANA, hk('y', 3.4, 2)]))[0]['arsivden_farkli'] == [], 'arşivin son çekiminden sonraki olay fark sayılmaz')

# Geri çekilen / M < 1,5 olan kayıt: çıkarılır, sonra arşivden geri gelmez; yeni kayıt gelirse döner
g1, _ = kos([A0, ak('a', 1, 1.6, 2), ak('b', 1, 2, 2)], hafta(3, [ANA, hk('b', 1, 2)])); ok(M(g1) == {'b': 2} and g1['cikarilan'][0]['id'] == 'a', 'haftalık dosyada kalmayan kayıt çıkarılır ve yazılır')
g2, _ = kos([A0, ak('a', 1, 1.6, 2), ak('b', 1, 2, 2)], hafta(12, [hk('z', 11, 2)]), g1, bitis=12); ok(M(g2) == {'b': 2, 'z': 2} and [c['id'] for c in g2['cikarilan']] == ['a'], 'pencereden çıkınca arşivden geri gelmez', M(g2))
g3, _ = kos([A0, ak('a', 1, 1.8, 11.5), ak('b', 1, 2, 2)], hafta(12, [hk('z', 11, 2)]), g1, bitis=12); ok(M(g3).get('a') == 1.8 and not g3['cikarilan'], 'daha yeni kayıt gelirse döner')
cok = [ak(f'k{i}', 1 + i / 100, 2, 2) for i in range(40)]; n, h = kos([A0] + cok, hafta(3, [ANA] + [hk(f'k{i}', 1 + i / 100, 2) for i in range(30)])); ok(n is None and '10/40' in h, 'haftalık dosya bozuk görünüyorsa yazılmaz', h)

# 27.12 sonrası: ana şok ve ilk günler haftalık pencerede değil; son geçerli büyüklükler arşivin eski sürümüne dönmez
s1, _ = kos([A0, ak('a', 1, 2.2, 2)], hafta(6.9, [ANA, hk('a', 1, 2.0)]), bitis=6.5); s2, _ = kos([A0, ak('a', 1, 2.2, 2)], hafta(9, [hk('n', 8.5, 2.3)]), s1, bitis=8.5)
ok(M(s2) == {'a': 2.0, 'n': 2.3} and s2['ana_sok']['mag'] == 5.7 and s2['bosluk'] == [], 'ana şok pencereden çıkınca dizi ve son büyüklük korunur', M(s2))
ok(s2['olaylar'][0]['kaynak'] == 'haftalik' and s2['olaylar'][0]['alinma'] == an(6.9), 'korunan kayıt gerçek alınma zamanını taşır')
b, _ = kos([A0, ak('a', 1, 2, 2)], hafta(12, [hk('z', 11, 2)]), None, bitis=2); ok(b['bosluk'] == [[an(2), an(5)]], 'arşiv ile haftalık arasında boşluk varsa yazılır', b['bosluk'])
ok(kos([A0], hafta(2, [ANA]), s1)[1] is not None, 'eski haftalık dosya yeni dizi dosyasını ezmez')
don = dict(s2, uretim=an(40)); ok(kos([A0], hafta(41, [hk('z', 40.5, 2)]), don) == (None, None), '40 gün dolunca dosya donar')
ok('d' not in M(kos([A0], hafta(41, [hk('i', 39.9, 2), hk('d', 40.1, 2)]), dict(s2, uretim=an(39)), bitis=40)[0]), '40. günden sonraki olay alınmaz')

# Zaman biçimi: ofset UTC'ye çevrilir (2026-12-24; önceden +03:00 yok sayılıyor, kayıt 3 saat geç okunuyordu)
def hata_verir(s):
    try: D.zaman(s); return False
    except ValueError: return True
ok(D.zaman('2026-12-23T13:00:00+03:00') == D.zaman('2026-12-23T10:00:00Z') == D.zaman('2026-12-23T10:00:00') and D.zaman('2026-12-23T13:00:00.5+03:00') == D.zaman('2026-12-23T10:00:00.5Z'), '+03:00 = UTC − 3 saat; ek yoksa UTC')
ok(hata_verir('23.12.2026 10:00') and hata_verir('2026-12-23') and hata_verir(None), 'tanınmayan zaman biçimi hata verir')
tsi = lambda gun: (T0 + timedelta(days=gun, hours=3)).strftime('%Y-%m-%dT%H:%M:%S+03:00')
n, h = kos([A0, dict(ak('a', 1, 2.4, 2.95), alinma=tsi(2.95))], hafta(3, [ANA, hk('a', 1, 2.0)])); ok(M(n) == {'a': 2.0}, 'ofsetli alınma zamanı (haftalıktan 72 dk önce) haftalık kaydı geçmez', M(n))
n, h = kos([A0, dict(ak('a', 1, 2.4, 3.05), alinma=tsi(3.05))], hafta(3, [ANA, hk('a', 1, 2.0)]), bitis=3.05); ok(M(n) == {'a': 2.4}, 'ofsetli ama gerçekten daha yeni arşiv kaydı geçerli', M(n))
g = tempfile.mkdtemp()
try:
    os.mkdir(os.path.join(g, 'arsiv'))
    with open(os.path.join(g, 'arsiv', 'cekim_kaydi.jsonl'), 'w', encoding='utf-8') as f:
        for b in ('2026-12-23T11:00:00Z', '2026-12-23T12:00:00+03:00'): f.write(json.dumps(dict(kaynak='EMSC', durum='basarili', bitis=b)) + '\n')
    ok(D.arsiv_oku(g)[1] == '2026-12-23T11:00:00Z', 'son çekim zamana göre seçilir, metne göre değil', D.arsiv_oku(g)[1])
finally: shutil.rmtree(g)

# Dosyadan dosyaya, gerçek veriyle: yinelenebilir, girdilere dokunmaz
kok = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data'); g = tempfile.mkdtemp()
try:
    shutil.copytree(os.path.join(kok, 'arsiv'), os.path.join(g, 'arsiv')); os.mkdir(os.path.join(g, 'diziler')); shutil.copy(os.path.join(kok, 'diziler', 'index.json'), os.path.join(g, 'diziler'))
    d = json.load(open(os.path.join(kok, 'diziler', 'emsc-20261219_0000266.json'), encoding='utf-8'))
    json.dump(dict(generated=d['uretim'], hours=168, events=[{k: o[k] for k in ('id', 'time', 'lat', 'lon', 'dep', 'mag', 'mtype')} for o in [d['ana_sok']] + d['olaylar'] if D.zaman(o['time']) >= D.zaman(d['uretim']) - 168 * 3600]), open(os.path.join(g, 'eq_week.json'), 'w'))
    sys.stdout, eski = open(os.devnull, 'w'), sys.stdout
    try: c1 = D.main(g); y = os.path.join(g, 'diziler', 'emsc-20261219_0000266.json'); b1 = open(y, 'rb').read(); c2 = D.main(g); b2 = open(y, 'rb').read()
    finally: sys.stdout = eski
    ok(c1 == c2 == 0 and b1 == b2, 'aynı girdi → aynı bayt')
    ok(d['olay_sayisi'] == len(d['olaylar']) >= 278 and d['bosluk'] == [] and all(o['mag'] >= 1.5 for o in d['olaylar']) and len({o['id'] for o in d['olaylar']}) == len(d['olaylar']), 'depodaki Muradiye dosyası tutarlı')
finally: shutil.rmtree(g)
print(f'\n{gecti} geçti, {kaldi} başarısız'); sys.exit(1 if kaldi else 0)
