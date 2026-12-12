"""EQ-LiveTurkiye ham katalog arşivi — günlük toplayıcı (F1, 2026-12-07).

Amaç: AFAD ve EMSC kataloglarının EQ-LiveTurkiye'ye ait, BAĞIMSIZ ve DEĞİŞTİRİLMEMİŞ ham arşivi. Geçmiş AFAD verisi şu anda API'den
geriye dönük alınamadığı için (AFAD_INTEGRATION_PHASE1.md, F0 tanısı) arşiv bugünden başlayarak her gün biriktirilir.

Kurallar (kullanıcı koşulları 1–6):
 1 Bağımsız arşiv     : data/arsiv/afad/ ve data/arsiv/emsc/ ayrı dizinler; kaynaklar birbirine karıştırılmaz, birleştirilmez.
 2 Kayıt değişmez     : her satırın "kayit" alanı kaynağın gönderdiği nesnenin AYNISIDIR (AFAD JSON nesnesi, EMSC GeoJSON Feature).
                        Dosyalar yalnız SONA EKLENEREK büyür; var olan satır asla düzenlenmez ya da silinmez.
 3 Otomatik           : .github/workflows/arsiv-gunluk.yml her gün çalıştırır.
 4 Yeniden deneme     : her pencere çalışma içinde AFAD/EMSC başına DENEME kez (artan bekleme) denenir; yine başarısızsa
                        cekim_kaydi.jsonl'e "basarisiz" yazılır ve SONRAKİ çalışmalarda (BEKLEYEN_GUN gün boyunca) yeniden denenir.
 5 Yineleme denetimi  : (kimlik, içerik özeti) zaten arşivdeyse kayıt yazılmaz (yinelenen). Aynı kimlik FARKLI içerikle gelirse
                        (kaynak kaydı revize etmiş) eski satıra dokunulmaz; yeni satır surum+1 ve onceki_ozet ile eklenir.
 6 Köken              : her satırda kaynak, kimlik, alinma_zamani (UTC), sorgu (url + pencere), icerik_ozeti (sha256), surum.

Pencereler: UTC günleri [G 00:00, G+1 00:00). Her çalışmada son --gun gün (varsayılan 3; bugün dahil) yeniden çekilir:
geç eklenen kayıtlar ve revizyonlar böylece yakalanır. Kutu: Türkiye (34–43 K, 25–46 D); büyüklük alt sınırı yok.
Satırın yazıldığı gün dosyası kaydın kendi oluş zamanından (AFAD "date", EMSC "properties.time") alınır.

Kullanım: python scripts/arsiv_topla.py [--kaynak afad,emsc] [--gun 3] [--kok data/arsiv]
"""
import argparse, hashlib, json, os, sys, time, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone

KUTU = dict(minlat=34.0, maxlat=43.0, minlon=25.0, maxlon=46.0)
LIMIT = 5000
DENEME = 3
BEKLEYEN_GUN = 30
UA = {'User-Agent': 'EQ-LiveTurkiye-arsiv/1 (+https://github.com/aliosmanoncel/EQ-LiveTurkiye)'}

def log(m): print(f"[{datetime.now(timezone.utc).strftime('%H:%M:%S')}] {m}", flush=True)
def iso(d): return d.strftime('%Y-%m-%dT%H:%M:%SZ')
def ozet(kayit): return 'sha256:' + hashlib.sha256(json.dumps(kayit, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode('utf-8')).hexdigest()

# ── Kaynaklar: (pencere) → (url, ham kayıt listesi). Kayıtlar dokunulmadan döndürülür. ───────────────────────────────────
def afad_url(a, b):
    f = lambda d: d.strftime('%Y-%m-%dT%H:%M:%S')
    return ('https://deprem.afad.gov.tr/apiv2/event/filter?' + urllib.parse.urlencode(dict(
        start=f(a), end=f(b), minlat=KUTU['minlat'], maxlat=KUTU['maxlat'], minlon=KUTU['minlon'], maxlon=KUTU['maxlon'],
        minmag=0, format='json', limit=LIMIT)))

def emsc_url(a, b):
    f = lambda d: d.strftime('%Y-%m-%dT%H:%M:%S')
    return ('https://www.seismicportal.eu/fdsnws/event/1/query?' + urllib.parse.urlencode(dict(
        format='json', starttime=f(a), endtime=f(b), minlat=KUTU['minlat'], maxlat=KUTU['maxlat'],
        minlon=KUTU['minlon'], maxlon=KUTU['maxlon'], limit=LIMIT, orderby='time-asc', nodata=404)))

def http_json(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
            return json.loads(r.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        if e.code in (204, 404): return None   # FDSN: pencerede olay yok
        raise

def afad_getir(a, b):
    url = afad_url(a, b); j = http_json(url)
    return url, (j or [])

def emsc_getir(a, b):
    url = emsc_url(a, b); j = http_json(url)
    return url, ((j or {}).get('features') or [])

KAYNAKLAR = {
    # ad: (getir, kimlik(kayit), olus_zamani(kayit) -> 'YYYY-MM-DD…')
    'afad': (afad_getir, lambda k: str(k.get('eventID', '')), lambda k: str(k.get('date', ''))),
    'emsc': (emsc_getir, lambda k: str(k.get('id') or (k.get('properties') or {}).get('unid') or ''),
             lambda k: str((k.get('properties') or {}).get('time', ''))),
}

# ── Arşiv dosyaları ───────────────────────────────────────────────────────────────────────────────────────────────────────
def gun_dosyasi(kok, kaynak, gun):   # gun: 'YYYY-MM-DD'
    return os.path.join(kok, kaynak, 'ham', gun[:4], f'{gun}.jsonl')

def dizin_oku(yol):
    """kimlik → (son surum, son özet, tüm özetler kümesi)"""
    d = {}
    if not os.path.exists(yol): return d
    with open(yol, encoding='utf-8') as fh:
        for satir in fh:
            if not satir.strip(): continue
            s = json.loads(satir); k = s['kimlik']
            sv, _, tum = d.get(k, (0, None, set()))
            tum.add(s['icerik_ozeti'])
            if s['surum'] >= sv: d[k] = (s['surum'], s['icerik_ozeti'], tum)
            else: d[k] = (sv, d[k][1], tum)
    return d

def ekle(yol, satirlar):
    os.makedirs(os.path.dirname(yol), exist_ok=True)
    with open(yol, 'a', encoding='utf-8') as fh:   # yalnız SONA EKLEME
        for s in satirlar: fh.write(json.dumps(s, ensure_ascii=False, separators=(',', ':')) + '\n')

def kayit_yaz(kok, kaynak, kimlik_f, zaman_f, kayitlar, url, a, b, simdi):
    sayac = dict(gelen=len(kayitlar), yeni=0, yinelenen=0, revizyon=0, kimliksiz=0)
    gruplar = {}
    for k in kayitlar:
        kim = kimlik_f(k)
        if not kim: kim = ozet(k); sayac['kimliksiz'] += 1   # kimlik yoksa içerik özeti kimlik olur
        gun = (zaman_f(k) or iso(a))[:10]
        gruplar.setdefault(gun, []).append((kim, k))
    for gun, liste in gruplar.items():
        yol = gun_dosyasi(kok, kaynak, gun); dz = dizin_oku(yol); yeni = []
        for kim, k in liste:
            oz = ozet(k)
            if kim in dz and oz in dz[kim][2]: sayac['yinelenen'] += 1; continue
            onceki = dz.get(kim)
            surum = (onceki[0] + 1) if onceki else 1
            s = dict(kaynak=kaynak.upper(), kimlik=kim, alinma_zamani=simdi, sorgu=dict(url=url, baslangic=iso(a), bitis=iso(b)),
                     icerik_ozeti=oz, surum=surum, kayit=k)
            if onceki: s['onceki_ozet'] = onceki[1]; sayac['revizyon'] += 1
            else: sayac['yeni'] += 1
            yeni.append(s); dz[kim] = (surum, oz, (onceki[2] if onceki else set()) | {oz})
        if yeni: ekle(yol, yeni)
    return sayac

def cekim_kaydi_oku(kok):
    yol = os.path.join(kok, 'cekim_kaydi.jsonl'); out = []
    if os.path.exists(yol):
        with open(yol, encoding='utf-8') as fh: out = [json.loads(s) for s in fh if s.strip()]
    return out

def bekleyenler(kayitlar, simdi_dt):
    """Başarısız olup sonradan başarıyla çekilmemiş (kaynak, gün) pencereleri — son BEKLEYEN_GUN gün içinde."""
    durum = {}
    for r in kayitlar: durum[(r['kaynak'], r['baslangic'])] = r['durum']   # son kayıt geçerli (dosya sırası = zaman sırası)
    sinir = simdi_dt - timedelta(days=BEKLEYEN_GUN)
    return sorted({(k, b) for (k, b), d in durum.items() if d == 'basarisiz' and datetime.fromisoformat(b.replace('Z', '+00:00')) >= sinir})

def calistir(kaynaklar, gun_sayisi, kok, simdi_dt=None, bekleme=2.0, getiriciler=None):
    simdi_dt = simdi_dt or datetime.now(timezone.utc).replace(microsecond=0)
    simdi = iso(simdi_dt); getiriciler = getiriciler or {}
    bugun = simdi_dt.replace(hour=0, minute=0, second=0)
    pencereler = {(k, iso(bugun - timedelta(days=i))) for k in kaynaklar for i in range(gun_sayisi)}
    eski = bekleyenler(cekim_kaydi_oku(kok), simdi_dt)
    pencereler |= {(k, b) for k, b in eski if k.lower() in kaynaklar}
    rapor = []
    for kaynak, bas in sorted(pencereler, key=lambda x: (x[0].lower(), x[1])):
        kaynak = kaynak.lower(); a = datetime.fromisoformat(bas.replace('Z', '+00:00')); b = min(a + timedelta(days=1), simdi_dt)
        getir, kim_f, zam_f = KAYNAKLAR[kaynak]; getir = getiriciler.get(kaynak, getir)
        sonuc, hata = None, None
        for deneme in range(1, DENEME + 1):
            try:
                url, kayitlar = getir(a, b); sonuc = (url, kayitlar); break
            except Exception as ex:
                hata = f'{type(ex).__name__}: {str(ex)[:120]}'; log(f'{kaynak} {bas[:10]} deneme {deneme}/{DENEME}: {hata}')
                if bekleme and deneme < DENEME: time.sleep(bekleme * deneme)
        satir = dict(calisma=simdi, kaynak=kaynak.upper(), baslangic=bas, bitis=iso(b), deneme=deneme,
                     yeniden_deneme=(kaynak.upper(), bas) in {(k.upper(), x) for k, x in eski})
        if sonuc is None:
            satir.update(durum='basarisiz', hata=hata)
        else:
            url, kayitlar = sonuc
            satir.update(durum='basarili', sinirda=len(kayitlar) >= LIMIT, **kayit_yaz(kok, kaynak, kim_f, zam_f, kayitlar, url, a, b, simdi))
        ekle(os.path.join(kok, 'cekim_kaydi.jsonl'), [satir]); rapor.append(satir)
        log(f"{kaynak} {bas[:10]} {satir['durum']} " + (f"gelen {satir.get('gelen')} yeni {satir.get('yeni')} yinelenen {satir.get('yinelenen')} revizyon {satir.get('revizyon')}" if sonuc else satir['hata']))
        if bekleme: time.sleep(bekleme / 2)
    return rapor

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--kaynak', default='afad,emsc'); ap.add_argument('--gun', type=int, default=3); ap.add_argument('--kok', default='data/arsiv')
    g = ap.parse_args()
    r = calistir([k.strip().lower() for k in g.kaynak.split(',') if k.strip()], g.gun, g.kok)
    basarisiz = [x for x in r if x['durum'] == 'basarisiz']
    log(f'Bitti: {len(r)} pencere · başarısız {len(basarisiz)} (sonraki çalışmada yeniden denenecek)')
