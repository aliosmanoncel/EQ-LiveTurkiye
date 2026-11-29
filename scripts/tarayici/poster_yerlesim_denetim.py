#!/usr/bin/env python3
"""poster_yerlesim_regresyon.js çıktısı: main (ref) ile bu dalın (F) poster PNG'leri arasındaki piksel farklarının bölgelere göre dağılımı
ve karşılaştırma kesitleri. Beklenen: farklar yalnız 1. sütunda (harita kutusu, altyazılar, Şekil 2 kutusu) ve Şekil 3'ün olay sayısı
şeridinde; 3. sütunda (G-R, Sonuçlar), başlıkta ve Kaynaklar'da fark yok. Kullanım: python3 poster_yerlesim_denetim.py <SP>"""
import sys, json, pathlib
from PIL import Image, ImageChops, ImageDraw, ImageFont
SP = pathlib.Path(sys.argv[1]); out = {}
BOL = {'baslik': (0, 0, 1920, 168), 'sutun1': (36, 168, 606, 908), 'sutun2': (614, 168, 1306, 908), 'sutun3': (1314, 168, 1886, 908), 'alt_serit': (0, 910, 1920, 1080)}
for s in ['kisa', 'uzun', 'cok_uzun', 'uzun_yontemsiz']:
    a, b = Image.open(SP / f'ref_{s}.png').convert('RGB'), Image.open(SP / f'F_{s}.png').convert('RGB'); df = ImageChops.difference(a, b).convert('L').point(lambda v: 255 if v > 8 else 0)
    o = {}
    for k, bb in BOL.items(): c = df.crop(bb); bx = c.getbbox(); o[k] = None if not bx else [bx[0] + bb[0], bx[1] + bb[1], bx[2] + bb[0], bx[3] + bb[1]]
    out[s] = o
def kes(ad, bb, olcek=1.0):
    ims = [Image.open(SP / f'{v}_{ad}.png').convert('RGB').crop(bb) for v in ('ref', 'F')]
    if olcek != 1: ims = [i.resize((int(i.width * olcek), int(i.height * olcek)), Image.LANCZOS) for i in ims]
    W, H = ims[0].width * 2 + 30, ims[0].height + 34; o = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(o)
    try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
    except Exception: F = ImageFont.load_default()
    d.text((6, 6), 'ÖNCE (main)', fill='#b91c1c', font=F); d.text((ims[0].width + 36, 6), 'SONRA (bu dal)', fill='#15803d', font=F)
    o.paste(ims[0], (0, 30)); o.paste(ims[1], (ims[0].width + 30, 30)); return o
kes('uzun', (36, 168, 606, 908)).save(SP / 'kesit_sutun1_uzun.png')
kes('kisa', (700, 420, 1220, 580), 1.6).save(SP / 'kesit_sekil3_serit.png')
kes('uzun_yontemsiz', (36, 168, 606, 908)).save(SP / 'kesit_sutun1_uzun_yontemsiz.png')
kes('kisa', (36, 300, 606, 470), 1.4).save(SP / 'kesit_harita_kisa.png')
json.dump(out, open(SP / 'poster_yerlesim_denetim.json', 'w'), indent=1); print(json.dumps(out, indent=1))
