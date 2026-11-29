#!/usr/bin/env python3
"""poster_pdf_regresyon.js çıktısını denetler: qpdf --check (yapı), pdfinfo (sayfa ölçüsü → cm), pdfimages -list (görüntü boyutu, ppi,
kodlama), PDF içindeki görüntünün 8K PNG ile piksel düzeyinde aynılığı (kayıpsızlık), PNG çıktısının main ile aynılığı.
Kullanım: python3 poster_pdf_denetim.py <SP>"""
import json, sys, subprocess, pathlib, hashlib, re, tempfile
from PIL import Image
SP = pathlib.Path(sys.argv[1]); R = json.load(open(SP / 'poster_pdf_rapor.json')); out, hata = {}, 0
pk = lambda f: hashlib.sha256(Image.open(f).convert('RGB').tobytes()).hexdigest()
png = pk(SP / 'F_png_agu.png'); out['png_main_ile_ayni'] = png == pk(SP / 'ref_png_agu.png'); hata += not out['png_main_ile_ayni']
BEK = {'F_pdf_agu': (180.0, 101.25), 'F_pdf_ssa': (202.07, 113.67), 'F_pdf_ozel': (150.0, 84.375)}
for k, (w, h) in BEK.items():
    f = SP / f'{k}.pdf'; o = {'ad': R[k]['ad_indirilen'], 'boyut_MB': round(f.stat().st_size / 1e6, 2)}
    q = subprocess.run(['qpdf', '--check', str(f)], capture_output=True, text=True); o['qpdf'] = 'hatasız' if q.returncode == 0 and 'No syntax or stream encoding errors' in q.stdout else q.stdout[-300:] + q.stderr[-300:]
    info = subprocess.run(['pdfinfo', str(f)], capture_output=True, text=True).stdout; m = re.search(r'Page size:\s+([\d.]+) x ([\d.]+) pts', info)
    o['sayfa_cm'] = [round(float(m.group(1)) / 72 * 2.54, 2), round(float(m.group(2)) / 72 * 2.54, 2)]; o['pdf_surum'] = re.search(r'PDF version:\s+(\S+)', info).group(1)
    o['sayfa'] = re.search(r'Pages:\s+(\d+)', info).group(1)
    li = subprocess.run(['pdfimages', '-list', str(f)], capture_output=True, text=True).stdout.strip().split('\n')[2].split()
    o['goruntu'] = {'genislik': int(li[3]), 'yukseklik': int(li[4]), 'renk': li[5], 'bit': li[7], 'kodlama': li[8], 'x_ppi': int(li[12]), 'y_ppi': int(li[13])}
    with tempfile.TemporaryDirectory() as td:
        subprocess.run(['pdfimages', '-png', str(f), td + '/g'], check=True); o['goruntu_8K_png_ile_ayni'] = pk(td + '/g-000.png') == png
    o['olcu_dogru'] = abs(o['sayfa_cm'][0] - w) < 0.05 and abs(o['sayfa_cm'][1] - h) < 0.05
    ok = o['qpdf'] == 'hatasız' and o['olcu_dogru'] and o['goruntu_8K_png_ile_ayni'] and o['goruntu']['kodlama'] == 'image' and o['sayfa'] == '1'
    o['GECTI'] = ok; hata += not ok; out[k] = o
y = R['F_pdf_yok']; out['F_pdf_yok'] = {'dosya_uretilmedi': y['dosya'] is None, 'uyari': y['uyari']}; hata += not (y['dosya'] is None and y['uyari'])
out['sayfa_hatasi'] = {k: v['hata'] for k, v in R.items() if v['hata']}; hata += bool(out['sayfa_hatasi'])
out['HATA_SAYISI'] = hata; json.dump(out, open(SP / 'poster_pdf_denetim.json', 'w'), ensure_ascii=False, indent=1); print(json.dumps(out, ensure_ascii=False, indent=1))
