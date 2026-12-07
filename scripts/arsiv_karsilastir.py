"""AFAD ↔ EMSC katalog karşılaştırma raporu (F2, 2026-12-07).

Girdi : data/arsiv/{afad,emsc}/ham/**.jsonl ve data/arsiv/cekim_kaydi.jsonl (F1). Arşive YAZILMAZ; kayıtlar yalnız bellekte okunur.
Çıktı : data/arsiv/rapor/afad_emsc_karsilastirma.json (makine) ve .md (okuyucu).

Yöntem
 1 Güncel sürüm: her kaynakta her kimliğin en yüksek `surum` satırı.
 2 Ortak dönem: iki kaynağın da TAM UTC gününü başarıyla çektiği günler (cekim_kaydi: durum=basarili, pencere 24 sa).
   Yalnız bu günlerde oluşan olaylar karşılaştırılır; arşiv büyüdükçe dönem kendiliğinden genişler.
 3 Eşleştirme: aday çift |Δt| ≤ ESIK_S sn ve episantr uzaklığı ≤ ESIK_KM km; puan (Δt/ESIK_S)² + (d/ESIK_KM)²;
   en küçük puandan başlayarak bire-bir (açgözlü) eşleştirme. Farklar AFAD − EMSC olarak verilir.
 4 Farklar: Δt (sn), episantr uzaklığı (km) ve kuzey/doğu bileşenleri (km), Δderinlik (km; iki taraf da sayıysa),
   Δbüyüklük — YALNIZ aynı büyüklük türü çiftlerinde (ör. ML↔ML); farklı tür çiftleri ayrı listelenir, doğrudan karşılaştırılmaz.
 5 EMSC kayıtlarının "auth" alanı (katkı veren kurum) raporlanır: EMSC'nin Türkiye kaydının büyük kısmı AFAD/KOERI kaynaklıdır;
   AFAD-kaynaklı EMSC kayıtları bağımsız gözlem değildir. Farklar ayrıca EMSC auth=AFAD ve ≠AFAD gruplarında verilir.
 6 Algılama: büyüklük aralıklarına göre (0,5) eşleşen oran — her iki yönde.
 7 Duyarlılık: eşleşme sayısı üç eşik setinde (30 sn/50 km, 60 sn/100 km, 120 sn/150 km).
 8 Derinlik kalitesi: tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi) her kaynak için ayrı.
 Zaman: AFAD "date" UTC kabul edilir; Δt dağılımı sistematik bir saat kaymasını (ör. +3 sa) ortaya çıkarır ve raporda denetlenir.
Kullanım: python scripts/arsiv_karsilastir.py [--kok data/arsiv]
"""
import argparse, glob, json, math, os, statistics as st
from datetime import datetime, timedelta, timezone

ESIK_S, ESIK_KM = 60.0, 100.0
# Kalıcı yöntem uyarısı (kullanıcı koşulu, 2026-12-07): her raporda, veriden bağımsız olarak yer alır; kaldırılmamalıdır.
BAGIMLILIK_UYARISI = ("Veri bağımlılığı uyarısı: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır. Bu yüzden iki katalog arasındaki yüksek eşleşme oranı ve küçük farklar, iki kataloğun BAĞIMSIZ olarak doğru olduğunun kanıtı DEĞİLDİR; yalnız iki yayının birbirine ne kadar benzediğini gösterir.")
DUYARLILIK = [(30, 50), (60, 100), (120, 150)]

def zaman(s):
    s = str(s).strip().replace(' ', 'T')
    if s.endswith('Z'): s = s[:-1]
    if '+' in s[10:]: s = s[:10] + s[10:].split('+')[0]
    try: return datetime.fromisoformat(s).replace(tzinfo=timezone.utc)
    except ValueError: return None
def sayi(v):
    try: x = float(v); return x if math.isfinite(x) else None
    except (TypeError, ValueError): return None
def km(la1, lo1, la2, lo2):
    p1, p2 = math.radians(la1), math.radians(la2); dp, dl = p2 - p1, math.radians(lo2 - lo1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 6371.0 * 2 * math.asin(math.sqrt(a))

def guncel(kok, kaynak):
    d = {}
    for p in sorted(glob.glob(os.path.join(kok, kaynak, 'ham', '*', '*.jsonl'))):
        with open(p, encoding='utf-8') as fh:
            for s in fh:
                if not s.strip(): continue
                r = json.loads(s)
                if r['kimlik'] not in d or r['surum'] > d[r['kimlik']]['surum']: d[r['kimlik']] = r
    return d

def normal_afad(r):
    k = r['kayit']
    return dict(kimlik=r['kimlik'], t=zaman(k.get('date')), lat=sayi(k.get('latitude')), lon=sayi(k.get('longitude')),
                dep=sayi(k.get('depth')), mag=sayi(k.get('magnitude')), tur=str(k.get('type') or '').strip().upper(), auth='AFAD')
def normal_emsc(r):
    k = r['kayit']; p = k.get('properties') or {}
    return dict(kimlik=r['kimlik'], t=zaman(p.get('time')), lat=sayi(p.get('lat')), lon=sayi(p.get('lon')),
                dep=sayi(p.get('depth')), mag=sayi(p.get('mag')), tur=str(p.get('magtype') or '').strip().upper(), auth=str(p.get('auth') or '').strip().upper())

def ortak_gunler(kok):
    yol = os.path.join(kok, 'cekim_kaydi.jsonl'); tam = {'AFAD': set(), 'EMSC': set()}
    if not os.path.exists(yol): return []
    for s in open(yol, encoding='utf-8'):
        if not s.strip(): continue
        r = json.loads(s)
        if r.get('durum') != 'basarili' or r.get('kaynak') not in tam: continue
        a, b = zaman(r['baslangic']), zaman(r['bitis'])
        if a and b and b - a >= timedelta(hours=24): tam[r['kaynak']].add(r['baslangic'][:10])
    return sorted(tam['AFAD'] & tam['EMSC'])

def ozet(xs):
    xs = [x for x in xs if x is not None]
    if not xs: return dict(n=0)
    xs = sorted(xs); n = len(xs); q = lambda p: xs[min(n - 1, max(0, int(round(p * (n - 1)))))]
    med = st.median(xs)
    return dict(n=n, ortalama=round(st.fmean(xs), 3), medyan=round(med, 3), std=round(st.pstdev(xs), 3) if n > 1 else 0.0,
                mad=round(st.median([abs(x - med) for x in xs]), 3), p05=round(q(.05), 3), p95=round(q(.95), 3), min=round(xs[0], 3), max=round(xs[-1], 3))

def eslestir(A, E, esik_s=ESIK_S, esik_km=ESIK_KM):
    E_sirali = sorted(E, key=lambda e: e['t']); ts = [e['t'] for e in E_sirali]; adaylar = []
    import bisect
    for i, a in enumerate(A):
        lo = bisect.bisect_left(ts, a['t'] - timedelta(seconds=esik_s)); hi = bisect.bisect_right(ts, a['t'] + timedelta(seconds=esik_s))
        for j in range(lo, hi):
            e = E_sirali[j]; dt = (a['t'] - e['t']).total_seconds(); d = km(a['lat'], a['lon'], e['lat'], e['lon'])
            if d <= esik_km: adaylar.append(((dt / esik_s) ** 2 + (d / esik_km) ** 2, i, j, dt, d))
    adaylar.sort(); ka, ke, ciftler = set(), set(), []
    for _, i, j, dt, d in adaylar:
        if i in ka or j in ke: continue
        ka.add(i); ke.add(j); ciftler.append((A[i], E_sirali[j], dt, d))
    return ciftler

def fark_ozeti(ciftler):
    dt = [c[2] for c in ciftler]; dd = [c[3] for c in ciftler]
    kuz = [(a['lat'] - e['lat']) * 111.195 for a, e, *_ in ciftler]
    dog = [(a['lon'] - e['lon']) * 111.195 * math.cos(math.radians((a['lat'] + e['lat']) / 2)) for a, e, *_ in ciftler]
    dz = [a['dep'] - e['dep'] for a, e, *_ in ciftler if a['dep'] is not None and e['dep'] is not None]
    tur = {}
    for a, e, *_ in ciftler:
        if a['mag'] is None or e['mag'] is None: continue
        tur.setdefault(f"{a['tur'] or '?'}↔{e['tur'] or '?'}", []).append(a['mag'] - e['mag'])
    ayni = {k: ozet(v) for k, v in tur.items() if k.split('↔')[0] == k.split('↔')[1]}
    farkli = {k: len(v) for k, v in tur.items() if k.split('↔')[0] != k.split('↔')[1]}
    return dict(dt_sn=ozet(dt), uzaklik_km=ozet(dd), kuzey_km=ozet(kuz), dogu_km=ozet(dog), derinlik_km=ozet(dz),
                buyukluk_ayni_tur=ayni, buyukluk_farkli_tur_cift_sayisi=farkli)

def algilama(olaylar, eslesen_kimlik):
    k = {}
    for o in olaylar:
        if o['mag'] is None: continue
        b = math.floor(o['mag'] * 2) / 2; k.setdefault(b, [0, 0]); k[b][0] += 1; k[b][1] += o['kimlik'] in eslesen_kimlik
    return [dict(aralik=f'{b:.1f}–{b + .5:.1f}', n=n, eslesen=m, oran=round(m / n, 3)) for b, (n, m) in sorted(k.items())]

def tamsayi_payi(olaylar):
    d = [o['dep'] for o in olaylar if o['dep'] is not None]
    return round(sum(1 for x in d if abs(x - round(x)) < 1e-6) / len(d), 3) if d else None

def rapor(kok):
    gunler = ortak_gunler(kok)
    gs = set(gunler)
    A_all = [normal_afad(r) for r in guncel(kok, 'afad').values()]; E_all = [normal_emsc(r) for r in guncel(kok, 'emsc').values()]
    gecerli = lambda o: o['t'] and o['lat'] is not None and o['lon'] is not None and o['t'].strftime('%Y-%m-%d') in gs
    A = [o for o in A_all if gecerli(o)]; E = [o for o in E_all if gecerli(o)]
    ciftler = eslestir(A, E)
    ea, ee = {a['kimlik'] for a, *_ in ciftler}, {e['kimlik'] for _, e, *_ in ciftler}
    auth = {}
    for e in E: auth[e['auth'] or '?'] = auth.get(e['auth'] or '?', 0) + 1
    out = dict(
        uretim=datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        bagimlilik_uyarisi=BAGIMLILIK_UYARISI,
        yontem=dict(esik_sn=ESIK_S, esik_km=ESIK_KM, fark_yonu='AFAD − EMSC', eslestirme='bire-bir, açgözlü, puan (Δt/eşik)²+(d/eşik)²',
                    buyukluk='yalnız aynı tür çiftleri karşılaştırılır', zaman='AFAD date UTC kabul edildi; Δt medyanı sistematik kaymayı gösterir'),
        arsiv=dict(afad_kayit=len(A_all), emsc_kayit=len(E_all)),
        ortak_donem=dict(gun_sayisi=len(gunler), baslangic=gunler[0] if gunler else None, bitis=gunler[-1] if gunler else None, gunler=gunler),
        sayilar=dict(afad=len(A), emsc=len(E), eslesen=len(ciftler), yalniz_afad=len(A) - len(ciftler), yalniz_emsc=len(E) - len(ciftler)),
        emsc_katki_veren=dict(sorted(auth.items(), key=lambda x: -x[1])),
        farklar=fark_ozeti(ciftler),
        farklar_emsc_auth_afad=fark_ozeti([c for c in ciftler if c[1]['auth'] == 'AFAD']),
        farklar_emsc_auth_diger=fark_ozeti([c for c in ciftler if c[1]['auth'] != 'AFAD']),
        algilama_afad_buyuklugune_gore=algilama(A, ea), algilama_emsc_buyuklugune_gore=algilama(E, ee),
        duyarlilik=[dict(esik_sn=s, esik_km=k, eslesen=len(eslestir(A, E, s, k))) for s, k in DUYARLILIK],
        derinlik_tamsayi_payi=dict(afad=tamsayi_payi(A), emsc=tamsayi_payi(E)),
    )
    m = out['farklar']['dt_sn']
    out['uyarilar'] = []
    if not gunler: out['uyarilar'].append('Ortak tam gün yok: arşiv henüz karşılaştırma için yetersiz.')
    if m.get('n') and abs(m['medyan']) > 600: out['uyarilar'].append(f"Δt medyanı {m['medyan']} sn: sistematik saat kayması (saat dilimi) olabilir.")
    if m.get('n') and abs(m['medyan']) <= 5: out['uyarilar'].append(f"Δt medyanı {m['medyan']} sn: AFAD `date` alanının UTC olduğu kabulü veriyle tutarlı.")
    u = out['farklar']['uzaklik_km']
    if u.get('n') and u['medyan'] < 0.1:
        ayni = sum(1 for a, e, dt, d in ciftler if d < 0.1 and a['mag'] is not None and e['mag'] is not None and abs(a['mag'] - e['mag']) < 1e-6)
        yakin = sum(1 for *_, d in ciftler if d < 0.1)
        out['ayni_cozum_payi'] = round(ayni / len(ciftler), 3); out['konum_0_1km_payi'] = round(yakin / len(ciftler), 3)
        out['uyarilar'].append(f"Eşleşen çiftlerde konum farkı <0,1 km olan pay: %{round(100 * yakin / len(ciftler))}; konum ve büyüklüğü birebir aynı olan pay: "
                               f"%{round(100 * ayni / len(ciftler))}. EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır (auth alanı 'EMSC' olsa bile). "
                               "Farklar BAĞIMSIZ doğruluk ölçüsü olarak yorumlanmamalı; ayrışan çiftler (p95 ve üstü) ayrı incelenmelidir.")
    return out

def md(r):
    s = r['sayilar']; f = r['farklar']; od = r['ortak_donem']
    sat = lambda ad, o, b: f"| {ad} | {o.get('n', 0)} | {o.get('ortalama', '–')} | {o.get('medyan', '–')} | {o.get('std', '–')} | {o.get('mad', '–')} | {o.get('p05', '–')} | {o.get('p95', '–')} | {b} |"
    L = [f"# AFAD ↔ EMSC katalog karşılaştırması", '',
         f"> ⚠️ **{r['bagimlilik_uyarisi']}**", '',
         f"Üretim: {r['uretim']} · Ortak dönem: **{od['baslangic']} – {od['bitis']}** ({od['gun_sayisi']} tam gün; arşiv büyüdükçe genişler) · Kutu: 34–43° K, 25–46° D", '',
         '## Sayılar', '| AFAD | EMSC | Eşleşen | Yalnız AFAD | Yalnız EMSC |', '|---|---|---|---|---|',
         f"| {s['afad']} | {s['emsc']} | {s['eslesen']} | {s['yalniz_afad']} | {s['yalniz_emsc']} |", '',
         'EMSC kayıtlarında katkı veren kurum (`auth`): ' + ', '.join(f'{k} {v}' for k, v in r['emsc_katki_veren'].items()) +
         '. **AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir**; aşağıdaki farklar ayrıca auth=AFAD ve auth≠AFAD için verilmiştir (JSON).', '',
         '## Farklar (AFAD − EMSC, eşleşen çiftler)', '| Büyüklük | n | ortalama | medyan | std | MAD | p05 | p95 | birim |', '|---|---|---|---|---|---|---|---|---|',
         sat('Δt', f['dt_sn'], 'sn'), sat('Episantr uzaklığı', f['uzaklik_km'], 'km'), sat('Kuzey bileşeni', f['kuzey_km'], 'km'),
         sat('Doğu bileşeni', f['dogu_km'], 'km'), sat('Δderinlik', f['derinlik_km'], 'km')]
    for k, o in sorted(f['buyukluk_ayni_tur'].items()): L.append(sat(f'Δbüyüklük {k}', o, 'birim'))
    if f['buyukluk_farkli_tur_cift_sayisi']:
        L += ['', 'Farklı büyüklük türü çiftleri (doğrudan karşılaştırılmadı): ' + ', '.join(f'{k} ({v})' for k, v in sorted(f['buyukluk_farkli_tur_cift_sayisi'].items()))]
    L += ['', '## Algılama (eşleşen oran, AFAD büyüklüğüne göre)', '| Aralık | n | eşleşen | oran |', '|---|---|---|---|']
    L += [f"| {x['aralik']} | {x['n']} | {x['eslesen']} | {x['oran']} |" for x in r['algilama_afad_buyuklugune_gore']]
    L += ['', '## Eşleştirme eşiğine duyarlılık', '| Δt eşiği (sn) | uzaklık eşiği (km) | eşleşen |', '|---|---|---|']
    L += [f"| {x['esik_sn']} | {x['esik_km']} | {x['eslesen']} |" for x in r['duyarlilik']]
    dp = r['derinlik_tamsayi_payi']
    L += ['', f"Tam sayı derinlik payı (sabit/varsayılan derinlik belirtisi): AFAD {dp['afad']} · EMSC {dp['emsc']}", '',
          '## Yöntem', f"Eşleştirme: |Δt| ≤ {r['yontem']['esik_sn']:.0f} sn ve uzaklık ≤ {r['yontem']['esik_km']:.0f} km; {r['yontem']['eslestirme']}. "
          "Büyüklük farkı yalnız aynı tür çiftlerinde. Güncel sürüm: her kimliğin en yüksek `surum` satırı. Ham arşiv değiştirilmez. Betik: `scripts/arsiv_karsilastir.py`."]
    if r['uyarilar']: L += ['', '## Uyarılar'] + [f'- {u}' for u in r['uyarilar']]
    return '\n'.join(L) + '\n'

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--kok', default='data/arsiv'); g = ap.parse_args()
    r = rapor(g.kok); os.makedirs(os.path.join(g.kok, 'rapor'), exist_ok=True)
    json.dump(r, open(os.path.join(g.kok, 'rapor', 'afad_emsc_karsilastirma.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    open(os.path.join(g.kok, 'rapor', 'afad_emsc_karsilastirma.md'), 'w', encoding='utf-8').write(md(r))
    print(md(r))
