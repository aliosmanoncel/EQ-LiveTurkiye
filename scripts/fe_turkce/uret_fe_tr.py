#!/usr/bin/env python3
"""fe1995_tr.txt (insan tarafından düzenlenen kaynak) → fe1995_tr.json (sitenin yüklediği tablo) + denetim.
Denetimler: 757 kayıt, 1..757 eksiksiz/tekrarsız, boş ad yok, Türkçe adlar benzersiz, sitedeki el yapımı PB_FE_TR ile çelişki yok."""
import json, re, sys, pathlib
K = pathlib.Path(__file__).resolve().parents[2]; L = K / 'lab/flinn-engdahl'
adlar = json.load(open(L / 'fe1995.json', encoding='utf-8'))['adlar']
tr = {}
for sat in open(L / 'fe1995_tr.txt', encoding='utf-8'):
    sat = sat.rstrip('\n')
    if not sat or sat.startswith('#'): continue
    no, ad = sat.split('|', 1); no = int(no); ad = ad.strip()
    assert no not in tr, f'tekrar: {no}'; assert ad, f'boş: {no}'; tr[no] = ad
assert sorted(tr) == list(range(1, len(adlar) + 1)), 'numara kümesi eksik/fazla'
dup = {v for v in tr.values() if list(tr.values()).count(v) > 1}; assert not dup, f'yinelenen Türkçe ad: {dup}'
html = (K / 'index.html').read_text(encoding='utf-8')
m = re.search(r'const PB_FE_TR = \{(.*?)\};', html, re.S); el = dict(re.findall(r"'([^']+)':\s*'([^']+)'", m.group(1)))
cel = {e: (v, tr[adlar.index(e) + 1]) for e, v in el.items() if e in adlar and tr[adlar.index(e) + 1] != v}
assert not cel, f'PB_FE_TR ile çelişki: {cel}'
cikti = {'meta': {'kaynak': 'Flinn–Engdahl 1995 (Young vd. 1996) bölge adlarının Türkçe karşılıkları; kaynak lab/flinn-engdahl/fe1995_tr.txt',
                  'bicim': 'tr: {İNGİLİZCE FE ADI: Türkçe ad}', 'bolge_sayisi': len(adlar)},
         'tr': {adlar[i - 1]: tr[i] for i in range(1, len(adlar) + 1)}}
(L / 'fe1995_tr.json').write_text(json.dumps(cikti, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(f'tamam: {len(tr)} ad; PB_FE_TR ({len(el)} ad) ile uyumlu; yazıldı {L / "fe1995_tr.json"}')
