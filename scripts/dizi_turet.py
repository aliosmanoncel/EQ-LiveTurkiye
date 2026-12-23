"""Artçı dizisi dosyaları (2026-12-23): data/arsiv/ + data/eq_week.json'dan türetilir, YENİ VERİ ÇEKİLMEZ.

Neden: haftalık EMSC dosyası 7 günlüktür; ana şok pencereden çıkınca Omori–Utsu paneli diziyi kaybeder (aylık dosya M 2,5'te kesik).
Liste elle tutulur: data/diziler/index.json → { id (EMSC unid), baslik, R_km, gun }. Çıktı: data/diziler/emsc-<id>.json (M ≥ 1,5, en çok `gun` gün).

KURAL: Aynı EMSC kimliğinde en son alınan kayıt geçerlidir (arşiv: alinma_zamani, haftalık: generated, önceki dizi dosyası: alinma); eşitlikte haftalık > önceki > arşiv.

Haftalık dosya, kendi penceresinde M ≥ 1,5 için tam görüntü sayılır: orada artık bulunmayan daha eski kayıt "geri çekildi ya da M < 1,5'e
revize edildi" diye `cikarilan` listesine yazılır ve sonraki çalışmalarda arşivden geri gelmez. Haftalık dosya beklenmedik ölçüde eksikse
(kapsadığı kayıtların %5'inden ve 5'ten çoğu yoksa) dosya yazılmaz, çıkış 1. Arşivin kapsadığı dönemde ondan farklı her kayıt `arsivden_farkli` listesinde durur.
Aynı girdi → aynı bayt. Dizi `gun` günü geçince dosya donar. Kullanım: python scripts/dizi_turet.py [--kok data]
"""
import argparse, glob, json, math, os, re, sys
from datetime import datetime, timezone

MMIN = 1.5            # haftalık EMSC dosyasının alt sınırı (eq-update.yml)
ANA_BOSLUK_S = 60     # ana şok ± 1 dk (panel: omoriCollect)
KENAR_S = 600         # haftalık pencerenin ilk 10 dakikası "eksik" denetimine girmez
ONCELIK = {'haftalik': 2, 'onceki': 1, 'arsiv': 0}


ISO = re.compile(r'(\d{4}-\d\d-\d\d[T ]\d\d:\d\d:\d\d)(\.\d+)?(Z|[+-]\d\d:\d\d)?')


def zaman(s):
    """ISO 8601 → UTC saniye. Ofset UTC'ye çevrilir; ek yoksa UTC sayılır; tanınmayan biçim hata verir (sessizce yanlış okunmaz)."""
    e = ISO.fullmatch(str(s))
    if not e:
        raise ValueError(f'zaman biçimi tanınmadı: {s!r}')
    return datetime.fromisoformat(e[1] + ('+00:00' if e[3] in (None, 'Z') else e[3])).timestamp() + float(e[2] or 0)


def km(a, b, c, d):
    a, b, c, d = map(math.radians, (a, b, c, d))
    h = math.sin((c - a) / 2) ** 2 + math.cos(a) * math.cos(c) * math.sin((d - b) / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def arsiv_oku(kok):
    """→ ({kimlik: son sürüm}, son başarılı çekimin bitişi)"""
    son = {}
    for yol in sorted(glob.glob(os.path.join(kok, 'arsiv', 'emsc', 'ham', '*', '*.jsonl'))):
        for satir in open(yol, encoding='utf-8'):
            r = json.loads(satir); p = r['kayit']['properties']; k = r['kimlik']
            if k in son and son[k]['_surum'] >= r['surum']:
                continue
            son[k] = dict(id=k, time=p['time'], lat=p['lat'], lon=p['lon'], dep=p.get('depth'), mag=p['mag'], mtype=p.get('magtype'),
                          alinma=r['alinma_zamani'], kaynak='arsiv', _surum=r['surum'])
    bitis = ''
    yol = os.path.join(kok, 'arsiv', 'cekim_kaydi.jsonl')
    if os.path.isfile(yol):
        for satir in open(yol, encoding='utf-8'):
            r = json.loads(satir)
            if r['kaynak'] == 'EMSC' and r['durum'] == 'basarili':
                bitis = max(bitis or r['bitis'], r['bitis'], key=zaman)   # metin değil zaman sırası
    return son, bitis


def birlestir(tanim, arsiv, arsiv_bitis, hafta, onceki):
    """Saf çekirdek → (çıktı nesnesi | None, hata metni | None). None, None: dizi donmuş, dosyaya dokunulmaz."""
    gen = hafta['generated']; bas = zaman(gen) - hafta['hours'] * 3600
    haf = {e['id']: dict(id=e['id'], time=e['time'], lat=e['lat'], lon=e['lon'], dep=e.get('dep'), mag=e['mag'], mtype=e.get('mtype'), alinma=gen, kaynak='haftalik')
           for e in hafta['events'] if e.get('id')}
    onc = {e['id']: dict(e, kaynak='onceki', _asil=e['kaynak']) for e in (onceki or {}).get('olaylar', [])}
    if onceki:
        onc[onceki['ana_sok']['id']] = dict(onceki['ana_sok'], kaynak='onceki', _asil=onceki['ana_sok']['kaynak'])
    cik = {c['id']: dict(c) for c in (onceki or {}).get('cikarilan', [])}
    sira = lambda r: (zaman(r['alinma']), ONCELIK[r['kaynak']])
    sec = {}
    for kume in (arsiv, onc, haf):
        for k, r in kume.items():
            if k not in sec or sira(r) > sira(sec[k]):
                sec[k] = r
    ana = sec.get(tanim['id'])
    if not ana:
        return None, f"ana şok {tanim['id']} arşivde ve haftalık dosyada yok"
    t0, son = zaman(ana['time']), zaman(ana['time']) + tanim['gun'] * 86400
    if onceki and zaman(onceki['uretim']) >= son:
        return None, None
    if onceki and zaman(gen) < zaman(onceki['uretim']):
        return None, f"haftalık dosya ({gen}) önceki dizi dosyasından ({onceki['uretim']}) eski"
    icinde = lambda r: t0 + ANA_BOSLUK_S < zaman(r['time']) <= son and km(ana['lat'], ana['lon'], r['lat'], r['lon']) <= tanim['R_km']
    kapsar = lambda r: bas + KENAR_S <= zaman(r['time']) <= zaman(r['alinma']) <= zaman(gen)
    olay, kapsanan, eksik = {}, 0, []
    for k, r in sec.items():
        if k == tanim['id'] or not icinde(r) or r['mag'] < MMIN:
            continue
        if k in cik and zaman(r['alinma']) <= zaman(cik[k]['alinma']):
            continue   # daha önce çıkarıldı; daha yeni bir kayıt gelmedikçe geri gelmez
        if kapsar(r):
            kapsanan += 1
            if k not in haf:
                eksik.append(r); continue
        olay[k] = r; cik.pop(k, None)
    if len(eksik) > max(5, 0.05 * kapsanan):
        return None, f"haftalık dosyada {len(eksik)}/{kapsanan} kayıt eksik: bozuk olabilir, dizi dosyası değiştirilmedi"
    for r in eksik:
        cik[r['id']] = dict(id=r['id'], time=r['time'], mag=r['mag'], alinma=gen, neden='haftalık dosyada yok: geri çekildi ya da M < 1,5')
    temiz = lambda r: {a: (r.get('_asil') if a == 'kaynak' and r['kaynak'] == 'onceki' else r.get(a)) for a in ('id', 'time', 'lat', 'lon', 'dep', 'mag', 'mtype', 'alinma', 'kaynak')}
    liste = sorted((temiz(r) for r in olay.values()), key=lambda r: (zaman(r['time']), r['id']))
    fark = []
    for r in liste:
        a = arsiv.get(r['id'])
        if a is None:
            if arsiv_bitis and zaman(r['time']) > zaman(arsiv_bitis):
                continue   # arşivin son çekiminden sonraki olay: henüz arşivlenmedi, fark değildir
            fark.append(dict(id=r['id'], tur='arşivde yok', mag=r['mag'], time=r['time']))
        elif a['mag'] != r['mag']:
            fark.append(dict(id=r['id'], tur='büyüklük', arsiv=a['mag'], gecerli=r['mag']))
    # Kapsam boşluğu: haftalık pencere, bilinen son kapsamdan sonra başlıyorsa arası hiçbir kaynakta yoktur
    bosluk = list((onceki or {}).get('bosluk', []))
    kap = max([x for x in (arsiv_bitis, (onceki or {}).get('uretim')) if x], key=zaman, default=None)
    if kap is None or bas > max(zaman(kap), t0):
        bosluk.append([kap or ana['time'], datetime.fromtimestamp(bas, timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')])
    return dict(surum=1, aciklama='EMSC artçı dizisi; data/arsiv/ ve data/eq_week.json dosyalarından türetilir (scripts/dizi_turet.py). Büyüklükler özgündür.',
                uretim=gen, baslik=tanim['baslik'], ana_sok=temiz(ana), R_km=tanim['R_km'], gun=tanim['gun'], Mmin=MMIN, olay_sayisi=len(liste),
                bosluk=bosluk, arsivden_farkli=fark, cikarilan=sorted(cik.values(), key=lambda c: c['id']), olaylar=liste), None


def yaz(yol, n):
    ust = {k: v for k, v in n.items() if k != 'olaylar'}; j = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    m = '{\n' + ''.join(f' {j(k)}:{j(v)},\n' for k, v in ust.items()) + ' "olaylar":[\n' + ',\n'.join('  ' + j(o) for o in n['olaylar']) + '\n ]\n}\n'
    with open(yol, 'w', encoding='utf-8', newline='\n') as f:
        f.write(m)


def main(kok='data'):
    klasor, hatali = os.path.join(kok, 'diziler'), 0
    tanimlar = json.load(open(os.path.join(klasor, 'index.json'), encoding='utf-8'))['diziler']
    arsiv, bitis = arsiv_oku(kok); hafta = json.load(open(os.path.join(kok, 'eq_week.json'), encoding='utf-8'))
    print('### Artçı dizisi dosyaları (arşiv + haftalık EMSC)')
    for t in tanimlar:
        yol = os.path.join(klasor, f"emsc-{t['id']}.json")
        onceki = json.load(open(yol, encoding='utf-8')) if os.path.isfile(yol) else None
        n, hata = birlestir(t, arsiv, bitis, hafta, onceki)
        if hata:
            print(f"- ❌ {t['baslik']}: {hata}"); hatali += 1; continue
        if n is None:
            print(f"- {t['baslik']}: {t['gun']} gün doldu, dosya donmuş"); continue
        yaz(yol, n); say = lambda k: sum(o['kaynak'] == k for o in n['olaylar'])
        print(f"- {t['baslik']}: {n['olay_sayisi']} olay (M ≥ {MMIN}, R ≤ {t['R_km']} km; geçerli kayıt: haftalık {say('haftalik')}, arşiv {say('arsiv')}), {n['uretim']}")
        for f in n['arsivden_farkli']:
            print(f"  - {f['id']}: " + (f"arşivde yok, M {f['mag']}" if f['tur'] == 'arşivde yok' else f"M {f['arsiv']} (arşiv) → {f['gecerli']}"))
        for c in n['cikarilan']:
            print(f"  - {c['id']}: çıkarıldı, M {c['mag']} ({c['neden']})")
        for b in n['bosluk']:
            print(f'  - ⚠️ kapsam boşluğu: {b[0]} → {b[1]}')
    return 1 if hatali else 0


if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('--kok', default='data')
    sys.exit(main(a.parse_args().kok))
