"""Analiz manifesti teknik denetleyicisi (İP1-b PR-1).

Standart: docs/ANALIZ_MANIFESTI.md (0.1) · Şema: docs/analiz_manifesti.schema.json

YALNIZ OKUR: hiçbir dosya yazmaz, değiştirmez veya silmez; analiz çalıştırmaz.
TEKNİK denetimdir: bir manifestin bu denetimden geçmesi, içindeki bilimsel
iddianın doğru olduğu anlamına GELMEZ.

Denetimler
  T1 Şema            manifest JSON Schema'ya uyar (zorunlu alanlar, türler, boş değer, SHA-256/commit desenleri,
                     sinirliliklar >= 1, kirli_calisma_agaci = false, ölçek listesi, onceki_analiz -> degisiklik_nedeni)
  T2 Çapraz atıf     G numaraları benzersiz; gozlem.cikti ciktilar içinde; yorum.dayanak var olan gözlemlere işaret eder;
                     çıktı yolları benzersiz
  T3 Kimlik          kimliğin son 8 karakteri = ciktilar[0].sha256[:8]; analizler/ altındaysa dizin adı = kimlik
  T4 Girdi           her veri.yol dosyası, kayıtlı COMMIT'teki içeriğiyle sha256 ve bayt olarak uyuşur
                     (çalışma ağacındaki güncel dosya farklıysa yalnız bilgi verilir: veri sonradan güncellenmiş olabilir)
  T5 Yazılım         commit depoda var; betik bu commit'te var ve sha256'sı uyuşur
  T6 Çıktı           her çıktı dosyası manifest dizininde var ve sha256'sı uyuşur
  T7 Değişmezlik     git HEAD'deki analizler/ dosyaları değiştirilmemiş/silinmemiş; yeniden_uretim.jsonl yalnız sona eklenmiş
  U1 Yorum uyarısı   yorum metninde sayısal sonuç olabilecek değer (tanımlayıcılar hariç) — yalnız UYARI, çıkış kodunu etkilemez

Kullanım
  python scripts/analiz_dogrula.py                      # analizler/*/manifest.json
  python scripts/analiz_dogrula.py yol/manifest.json …  # belirli manifestler
  --depo KÖK   depo kökü (varsayılan: bu betiğin bir üstü)
Çıkış kodu: 0 = teknik hata yok, 1 = en az bir KALDI, 2 = kullanım/ortam hatası.
"""
import argparse, hashlib, json, os, re, subprocess, sys

SEMA = os.path.join('docs', 'analiz_manifesti.schema.json')
UYARI_NOTU = 'Not: Bu teknik denetimdir; bilimsel geçerlilik onayı değildir.'


def sha256_bayt(b):
    return hashlib.sha256(b).hexdigest()


def git(depo, *argv, bayt=False):
    r = subprocess.run(['git', '-C', depo, *argv], capture_output=True)
    if r.returncode != 0:
        return None
    return r.stdout if bayt else r.stdout.decode('utf-8', 'replace')


# ---------------------------------------------------------------- T1
def t1_sema(m, sema):
    try:
        import jsonschema
    except ImportError:
        return ['jsonschema paketi yok (pip install "jsonschema>=4.18")']
    if not hasattr(jsonschema, 'Draft202012Validator'):
        return ['jsonschema sürümü eski; Draft 2020-12 için "jsonschema>=4.18" gerekir']
    v = jsonschema.Draft202012Validator(sema)
    return [f"{'/'.join(map(str, h.absolute_path)) or '(kök)'}: {h.message}"
            for h in sorted(v.iter_errors(m), key=lambda h: list(map(str, h.absolute_path)))]


# ---------------------------------------------------------------- T2
def t2_atif(m):
    h = []
    gz = m.get('gozlem') or []
    nolar = [g.get('no') for g in gz if isinstance(g, dict)]
    if len(nolar) != len(set(nolar)):
        h.append(f'yinelenen gözlem numarası: {sorted(n for n in set(nolar) if nolar.count(n) > 1)}')
    cy = [c.get('yol') for c in (m.get('ciktilar') or []) if isinstance(c, dict)]
    if len(cy) != len(set(cy)):
        h.append('yinelenen çıktı yolu')
    for g in gz:
        if isinstance(g, dict) and g.get('cikti') not in cy:
            h.append(f"{g.get('no')}: çıktı '{g.get('cikti')}' ciktilar içinde yok")
    for i, y in enumerate(m.get('yorum') or []):
        for d in (y.get('dayanak') or []) if isinstance(y, dict) else []:
            if d not in nolar:
                h.append(f'yorum[{i}]: dayanak {d} var olan bir gözlem değil')
    return h


# ---------------------------------------------------------------- T3
def t3_kimlik(m, mdizin, depo):
    h = []
    k = m.get('analiz_kimligi', '')
    c = (m.get('ciktilar') or [{}])[0]
    if isinstance(c, dict) and isinstance(c.get('sha256'), str) and k[-8:] != c['sha256'][:8]:
        h.append(f"kimlik sonu {k[-8:]} ≠ birincil çıktı özeti {c['sha256'][:8]}")
    goreli = os.path.relpath(mdizin, depo).replace(os.sep, '/')
    if goreli.startswith('analizler/') and os.path.basename(mdizin) != k:
        h.append(f'dizin adı {os.path.basename(mdizin)} ≠ analiz_kimligi {k}')
    return h


# ---------------------------------------------------------------- T4
def t4_girdi(m, depo):
    h, bilgi = [], []
    commit = (m.get('yazilim') or {}).get('commit')
    for v in m.get('veri') or []:
        if not isinstance(v, dict):
            continue
        yol = v.get('yol')
        b = git(depo, 'show', f'{commit}:{yol}', bayt=True) if commit else None
        if b is None:
            h.append(f'{yol}: kayıtlı commit {str(commit)[:7]} içinde bulunamadı')
            continue
        if sha256_bayt(b) != v.get('sha256'):
            h.append(f'{yol}: commit içeriği özeti uyuşmuyor ({sha256_bayt(b)[:12]}… ≠ {str(v.get("sha256"))[:12]}…)')
        if 'bayt' in v and len(b) != v['bayt']:
            h.append(f"{yol}: bayt {len(b)} ≠ {v['bayt']}")
        ag = os.path.join(depo, yol)
        if os.path.isfile(ag):
            with open(ag, 'rb') as f:
                if sha256_bayt(f.read()) != v.get('sha256'):
                    bilgi.append(f'{yol}: çalışma ağacındaki güncel dosya farklı (veri sonradan güncellenmiş); denetim commit içeriğiyle yapıldı')
    return h, bilgi


# ---------------------------------------------------------------- T5
def t5_yazilim(m, depo):
    y = m.get('yazilim') or {}
    c = y.get('commit')
    if not isinstance(c, str) or git(depo, 'cat-file', '-e', f'{c}^{{commit}}') is None:
        return [f'commit {c} depoda yok (sığ klon ise tam geçmiş gerekir)']
    bt = y.get('betik') or {}
    b = git(depo, 'show', f"{c}:{bt.get('yol')}", bayt=True)
    if b is None:
        return [f"betik {bt.get('yol')} commit {c[:7]} içinde yok"]
    if sha256_bayt(b) != bt.get('sha256'):
        return [f"betik özeti uyuşmuyor ({sha256_bayt(b)[:12]}… ≠ {str(bt.get('sha256'))[:12]}…)"]
    return []


# ---------------------------------------------------------------- T6
def t6_cikti(m, mdizin):
    h = []
    for c in m.get('ciktilar') or []:
        if not isinstance(c, dict):
            continue
        p = os.path.join(mdizin, c.get('yol', ''))
        if not os.path.isfile(p):
            h.append(f"{c.get('yol')}: dosya yok")
            continue
        with open(p, 'rb') as f:
            o = sha256_bayt(f.read())
        if o != c.get('sha256'):
            h.append(f"{c.get('yol')}: özet uyuşmuyor ({o[:12]}… ≠ {str(c.get('sha256'))[:12]}…)")
    return h


# ---------------------------------------------------------------- T7
def t7_degismezlik(depo):
    """analizler/ altında HEAD'de izlenen her dosya: değişmemiş/silinmemiş; yeniden_uretim.jsonl yalnız sona eklenmiş."""
    h = []
    izlenen = git(depo, 'ls-tree', '-r', '--name-only', 'HEAD', '--', 'analizler')
    if izlenen is None:
        return ['git HEAD okunamadı']
    for yol in [s for s in izlenen.splitlines() if s]:
        eski = git(depo, 'show', f'HEAD:{yol}', bayt=True)
        p = os.path.join(depo, yol)
        if not os.path.isfile(p):
            h.append(f'{yol}: silinmiş')
            continue
        with open(p, 'rb') as f:
            yeni = f.read()
        if os.path.basename(yol) == 'yeniden_uretim.jsonl':
            if not yeni.startswith(eski):
                h.append(f'{yol}: geçmiş satırlar değiştirilmiş (yalnız sona ekleme serbest)')
        elif yeni != eski:
            h.append(f'{yol}: değiştirilmiş (manifest ve çıktılar yazıldıktan sonra değişmez)')
    return h


# ---------------------------------------------------------------- U1
_TANIMLAYICI = [  # sıra önemli: uzun/özgül kalıplar önce silinir
    r'\b\d{4}-\d{2}-\d{2}_[a-z0-9-]+_[0-9a-f]{8}\b',          # analiz kimliği
    r'\b10\.\d{4,9}/\S+',                                     # DOI
    r'\b\d{4}-\d{2}-\d{2}(?:T[\d:]+Z?)?\b',                    # tarih / zaman
    r'\bv?\d+\.\d+\.\d+\b',                                   # sürüm 1.0.0
    r'\b(?:1[89]|20)\d{2}(?:\s*[-–/]\s*(?:1[89]|20)\d{2})?\b',  # yıl ve dönem: 1980, 1980–1989
    r'\bG\d+\b',                                              # gözlem numarası
    r'\bMAXC\s*\+\s*0[.,]2\b', r'\bGFT\s*%\s*(?:90|95)\b', r'\bGK74\b',
    r'§\s*\d+(?:\.\d+)*', r'\bTablo\s+\d+[a-zçğıöşü]*', r'\bŞekil\s+\d+[a-z]*',
    r'\b[0-9a-f]{7,40}\b',                                    # commit
    r'#\d+',                                                  # PR numarası
]


def u1_yorum(m):
    u = []
    for i, y in enumerate(m.get('yorum') or []):
        if not isinstance(y, dict) or not isinstance(y.get('metin'), str):
            continue
        s = y['metin']
        for d in _TANIMLAYICI:
            s = re.sub(d, ' ', s)
        bul = re.findall(r'%\s*\d+(?:[.,]\d+)?|\d+(?:[.,]\d+)?\s*%|\d+[.,]\d+|\b\d+\b', s)
        if bul:
            u.append(f'yorum[{i}]: sayısal sonuç olabilir → {bul} (sayısal sonuçlar gözlemde olmalı; tanımlayıcıysa yok sayılabilir)')
    return u


# ---------------------------------------------------------------- ana akış
def denetle(manifest_yolu, depo, sema):
    mdizin = os.path.dirname(os.path.abspath(manifest_yolu))
    try:
        with open(manifest_yolu, encoding='utf-8') as f:
            m = json.load(f)
    except (OSError, ValueError) as e:
        return {'T1_sema': [f'okunamadı / geçersiz JSON: {e}']}, [], []
    s = {'T1_sema': t1_sema(m, sema), 'T2_capraz_atif': t2_atif(m), 'T3_kimlik': t3_kimlik(m, mdizin, depo)}
    s['T4_girdi'], bilgi = t4_girdi(m, depo)
    s['T5_yazilim'] = t5_yazilim(m, depo)
    s['T6_cikti'] = t6_cikti(m, mdizin)
    return s, u1_yorum(m), bilgi


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('manifestler', nargs='*')
    ap.add_argument('--depo', default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    g = ap.parse_args(argv)
    depo = os.path.abspath(g.depo)
    try:
        with open(os.path.join(depo, SEMA), encoding='utf-8') as f:
            sema = json.load(f)
    except (OSError, ValueError) as e:
        print(f'Şema okunamadı: {e}'); return 2
    yollar = g.manifestler
    if not yollar:
        kok = os.path.join(depo, 'analizler')
        yollar = sorted(os.path.join(kok, d, 'manifest.json') for d in (os.listdir(kok) if os.path.isdir(kok) else [])
                        if os.path.isfile(os.path.join(kok, d, 'manifest.json')))
    kaldi = False
    for y in yollar:
        print(f'== {os.path.relpath(y, depo)}')
        s, uyari, bilgi = denetle(y, depo, sema)
        for k, hl in s.items():
            print(f"{'GEÇTİ' if not hl else 'KALDI'}  {k}")
            for x in hl:
                print(f'       - {x}')
            kaldi |= bool(hl)
        for x in uyari:
            print(f'UYARI  U1_yorum  {x}')
        for x in bilgi:
            print(f'BİLGİ  {x}')
    t7 = t7_degismezlik(depo)
    print(f"{'GEÇTİ' if not t7 else 'KALDI'}  T7_degismezlik (analizler/)")
    for x in t7:
        print(f'       - {x}')
    kaldi |= bool(t7)
    if not yollar:
        print('Denetlenecek manifest yok (analizler/ boş).')
    print(UYARI_NOTU)
    return 1 if kaldi else 0


if __name__ == '__main__':
    sys.exit(main())
