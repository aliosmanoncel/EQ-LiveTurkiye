#!/usr/bin/env python3
"""poster_baski_olcusu_regresyon.js çıktısını denetler: PNG geçerliliği, pHYs (dpi) ve fiziksel ölçü, piksel verisinin
'yalnız piksel' çıktısıyla ve main (ref) ile birebir aynılığı. Kullanım: python3 poster_baski_olcusu_denetim.py <SP>"""
import json, sys, struct, zlib, hashlib, pathlib
from PIL import Image
SP = pathlib.Path(sys.argv[1]); R = json.load(open(SP / 'poster_baski_rapor.json'))
def parcalar(f):
    b = open(f, 'rb').read(); assert b[:8] == b'\x89PNG\r\n\x1a\n'; i, out = 8, []
    while i < len(b):
        n = struct.unpack('>I', b[i:i+4])[0]; t = b[i+4:i+8]; d = b[i+8:i+8+n]; c = struct.unpack('>I', b[i+8+n:i+12+n])[0]
        assert zlib.crc32(t + d) & 0xffffffff == c, f'CRC hatası {t}'; out.append((t.decode(), d)); i += 12 + n
    return out
def piks(f): im = Image.open(f); im.load(); return hashlib.sha256(im.tobytes()).hexdigest(), im.size
BEK = {'F_ssa_1x': (202.07, 113.665), 'F_agu_1x': (180, 101.25), 'F_ozel_1x': (150, 84.375), 'F_ozel_dar_1x': (100, 56.25), 'F_agu_8k': (180, 101.25)}
ozet, hata = {}, 0; ref = piks(SP / 'ref_1x.png'); yok = piks(SP / 'F_yok_1x.png')
for k, v in R.items():
    if not isinstance(v, dict) or 'dosya' not in v: continue
    P = parcalar(v['dosya']); tip = [t for t, _ in P]; ph = [d for t, d in P if t == 'pHYs']; h, size = piks(v['dosya'])
    o = {'ad': v['ad_indirilen'], 'boyut': size, 'parca_sirasi': tip[:3], 'not': v['not']}
    if ph:
        x, y, u = struct.unpack('>IIB', ph[0]); o['ppm'] = x; o['dpi'] = round(x * 0.0254, 2); o['genislik_cm'] = round(size[0] / x * 100, 2); o['yukseklik_cm'] = round(size[1] / y * 100, 2)
    if k in BEK:
        w, hh = BEK[k]; ok = ph and abs(o['genislik_cm'] - w) / w < 0.001 and abs(o['yukseklik_cm'] - hh) / hh < 0.001   # pHYs tamsayı piksel/metre: 1×'te ≈ 0,05 cm yuvarlama and tip.index('pHYs') < tip.index('IDAT')
        o['olcu_dogru'] = bool(ok); hata += not ok
    else:
        o['pHYs_yok'] = not ph; hata += bool(ph)
    if size == ref[1]: o['piksel_main_ile_ayni'] = h == ref[0]; o['piksel_yalniz_piksel_ile_ayni'] = h == yok[0]; hata += (h != yok[0])
    ozet[k] = o
ozet['main_ve_yalniz_piksel_ayni'] = ref[0] == yok[0]; hata += ref[0] != yok[0]
ozet['sayfa_hatasi'] = {'ref': R['ref_hata'], 'F': R['F_hata']}; hata += bool(R['ref_hata'] or R['F_hata'])
ozet['HATA_SAYISI'] = hata
json.dump(ozet, open(SP / 'poster_baski_denetim.json', 'w'), ensure_ascii=False, indent=1); print(json.dumps(ozet, ensure_ascii=False, indent=1))
