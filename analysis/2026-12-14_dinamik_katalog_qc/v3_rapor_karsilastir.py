# ref ile aday (D/F/H) raporlarında ORTAK alanları karşılaştırır. Ölçüm süreleri atlanır.
import json, sys, os, glob, re
ATLA = re.compile(r'(sure|_ms|\bms\b|zaman|\bt\b)$', re.I)
def duz(o, p=''):
    if isinstance(o, dict):
        for k, v in o.items(): yield from duz(v, f'{p}.{k}' if p else k)
    elif isinstance(o, list):
        for i, v in enumerate(o): yield from duz(v, f'{p}[{i}]')
    else: yield p, o
def kars(klasor, yalniz_hesap):
    top = fark = 0; fl = []
    for f in sorted(glob.glob(os.path.join(klasor, '*_rapor.json'))):
        d = json.load(open(f)); nt = nf = 0
        for sen, v in d.items():
            if not isinstance(v, dict) or 'ref' not in v: continue
            for var in [k for k in v if k != 'ref']:
                a = dict(duz(v['ref'])); b = dict(duz(v[var]))
                for k in sorted(set(a) & set(b)):
                    if ATLA.search(k) or (yalniz_hesap and '.hesap.' not in '.' + k): continue
                    nt += 1
                    if a[k] != b[k]: nf += 1; fl.append((os.path.basename(f), sen, var, k, str(a[k])[:60], str(b[k])[:60]))
        print(f'  {os.path.basename(f):34} alan {nt:5}  fark {nf}')
        top += nt; fark += nf
    print(f'  TOPLAM alan {top}, fark {fark}')
    for x in fl[:20]: print('   ', x)
for k in sys.argv[1:]:
    for yh in (True, False):
        print('==', k, '(yalnız hesap.*)' if yh else '(tüm ortak alanlar)'); kars(k, yh)
