"""Ham katalog arşivi bütünlük doğrulayıcı (F1, 2026-12-07).

Arşivin her çalışmada (commit'ten ÖNCE) sağlaması gereken değişmezler; biri bozulursa çıkış kodu 1 ve iş akışı commit etmez:
  D1 Her satır geçerli JSON; zorunlu köken alanları var (kaynak, kimlik, alinma_zamani, sorgu.url/baslangic/bitis, icerik_ozeti, surum, kayit).
  D2 Kurcalama denetimi: icerik_ozeti == sha256(kayit). Bir kayıt sonradan değiştirilmişse özet tutmaz.
  D3 Kaynak ayrımı: afad/ dizininde yalnız "AFAD", emsc/ dizininde yalnız "EMSC" satırları.
  D4 Mükerrer yok: aynı (kaynak, kimlik, icerik_ozeti) ikinci kez yazılmamış.
  D5 Sürüm zinciri: her kimlik için sürümler 1, 2, 3… kesintisiz; surum>1 satırında onceki_ozet bir önceki sürümün özetine eşit.
  D6 Yalnız sona ekleme (--git ile): git HEAD'deki her arşiv dosyası, çalışma dizinindeki dosyanın BAŞ KISMI olarak aynen duruyor
     (hiçbir geçmiş satır değiştirilmemiş ya da silinmemiş; hiçbir arşiv dosyası silinmemiş).
Doğrulayıcı arşivi YALNIZ OKUR: hiçbir satırı düzeltmez, silmez ya da yeniden yazmaz.
  --rapor DİZİN : sonucu (geçti/hatalar) DİZİN/dogrulama_raporu.{json,md} olarak yazar (arşiv dışında; hata raporu ayrı).
  --kayit DOSYA : yalnız GEÇTİ ise doğrulama tarihini ve sonucunu DOSYA'ya (jsonl) SONA EKLER (ör. data/arsiv/dogrulama_kaydi.jsonl).
Kullanım: python scripts/arsiv_dogrula.py [--kok data/arsiv] [--git] [--asama once|sonra] [--rapor DİZİN] [--kayit DOSYA]
"""
import argparse, glob, hashlib, json, os, subprocess, sys

ZORUNLU = ('kaynak', 'kimlik', 'alinma_zamani', 'sorgu', 'icerik_ozeti', 'surum', 'kayit')
def ozet(k): return 'sha256:' + hashlib.sha256(json.dumps(k, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode('utf-8')).hexdigest()

def dogrula(kok, git=False):
    hatalar, say = [], dict(dosya=0, satir=0, kimlik=0, revizyon=0)
    zincir = {}   # (kaynak, kimlik) -> [(surum, ozet, onceki_ozet, yer)]
    for kaynak in ('afad', 'emsc'):
        for p in sorted(glob.glob(os.path.join(kok, kaynak, 'ham', '*', '*.jsonl'))):
            say['dosya'] += 1
            for n, s in enumerate(open(p, encoding='utf-8'), 1):
                if not s.strip(): continue
                yer = f'{os.path.relpath(p, kok)}:{n}'; say['satir'] += 1
                try: r = json.loads(s)
                except ValueError: hatalar.append(f'D1 geçersiz JSON {yer}'); continue
                eksik = [a for a in ZORUNLU if a not in r] + [f'sorgu.{a}' for a in ('url', 'baslangic', 'bitis') if a not in (r.get('sorgu') or {})]
                if eksik: hatalar.append(f'D1 eksik alan {eksik} {yer}'); continue
                if ozet(r['kayit']) != r['icerik_ozeti']: hatalar.append(f'D2 özet tutmuyor (kayıt değişmiş) {yer}')
                if r['kaynak'] != kaynak.upper(): hatalar.append(f"D3 {kaynak}/ dizininde {r['kaynak']} satırı {yer}")
                zincir.setdefault((r['kaynak'], r['kimlik']), []).append((r['surum'], r['icerik_ozeti'], r.get('onceki_ozet'), yer))
    say['kimlik'] = len(zincir)
    for (kay, kim), z in zincir.items():
        oz = [x[1] for x in z]
        if len(oz) != len(set(oz)): hatalar.append(f'D4 mükerrer {kay}/{kim}: {[x[3] for x in z]}')
        z = sorted(z)
        if [x[0] for x in z] != list(range(1, len(z) + 1)): hatalar.append(f'D5 sürüm zinciri kesik {kay}/{kim}: {[x[0] for x in z]}')
        for i in range(1, len(z)):
            say['revizyon'] += 1
            if z[i][2] != z[i - 1][1]: hatalar.append(f'D5 onceki_ozet tutmuyor {kay}/{kim} surum {z[i][0]} {z[i][3]}')
    if git:
        try:
            dosyalar = subprocess.run(['git', 'ls-tree', '-r', '--name-only', 'HEAD', '--', kok], capture_output=True, text=True, check=True).stdout.split()
        except subprocess.CalledProcessError:
            dosyalar = []
        for f in dosyalar:
            if not f.endswith('.jsonl'): continue
            eski = subprocess.run(['git', 'show', f'HEAD:{f}'], capture_output=True, check=True).stdout
            if not os.path.exists(f): hatalar.append(f'D6 arşiv dosyası silinmiş: {f}'); continue
            if not open(f, 'rb').read().startswith(eski): hatalar.append(f'D6 geçmiş satır değişmiş/silinmiş (yalnız sona ekleme kuralı): {f}')
    return say, hatalar

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--kok', default='data/arsiv'); ap.add_argument('--git', action='store_true')
    ap.add_argument('--asama', default=''); ap.add_argument('--rapor', default=''); ap.add_argument('--kayit', default='')
    g = ap.parse_args()
    from datetime import datetime, timezone
    zaman = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    say, h = dogrula(g.kok, g.git)
    kont = 'D1–D6' if g.git else 'D1–D5'; sonuc = 'GECTI' if not h else 'KALDI'
    ozet_satir = (f"Arşiv doğrulama{' (' + g.asama + ')' if g.asama else ''}: {say['dosya']} dosya · {say['satir']} satır · {say['kimlik']} kimlik · "
                  f"{say['revizyon']} revizyon · {kont} → {'GEÇTİ' if not h else f'{len(h)} HATA'}")
    print(ozet_satir)
    for x in h[:50]: print('  ' + x)
    kayit = dict(zaman=zaman, asama=g.asama or None, sonuc=sonuc, kontroller=kont, **say, hata_sayisi=len(h))
    if g.rapor:
        os.makedirs(g.rapor, exist_ok=True)
        json.dump(dict(kayit, hatalar=h), open(os.path.join(g.rapor, 'dogrulama_raporu.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        open(os.path.join(g.rapor, 'dogrulama_raporu.md'), 'w', encoding='utf-8').write(
            f"# Arşiv doğrulama raporu\n\n{ozet_satir}\n\nZaman: {zaman}\n\n" +
            ('Hata yok.\n' if not h else '## Hatalar (arşive yazılmadı; arşiv otomatik DÜZELTİLMEDİ)\n\n' + '\n'.join(f'- {x}' for x in h) + '\n'))
    if g.kayit and not h:   # yalnız başarılı doğrulama kayda geçer; dosyaya yalnız SONA eklenir
        os.makedirs(os.path.dirname(g.kayit) or '.', exist_ok=True)
        with open(g.kayit, 'a', encoding='utf-8') as fh: fh.write(json.dumps(kayit, ensure_ascii=False) + '\n')
    sys.exit(1 if h else 0)
