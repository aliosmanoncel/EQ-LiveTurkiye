# -*- coding: utf-8 -*-
"""Vatandaş katmanı ve b duyarlılığı (2026-12-13): Python ↔ JS eşitliği, hesap değişmezliği ve metin denetimi."""
import json
import os
import shutil
import subprocess
import sys

import numpy as np
import pytest

BURADA = os.path.dirname(os.path.abspath(__file__))
KOK = os.path.dirname(os.path.dirname(BURADA))
sys.path.insert(0, BURADA)
import p30_ref as P  # noqa: E402

HTML = os.path.join(KOK, 'index.html')
BLOK = open(HTML, encoding='utf-8').read()
BLOK = BLOK[BLOK.index('/* P30-BASLA'):BLOK.index('/* P30-BITIR */')]
VAKALAR = [(n, mc, b) for n in (1, 10, 25, 50, 91, 100, 250, 500, 1000) for mc in (2.2, 3.0) for b in (0.8, 0.9, 1.0, 1.1, 1.2)]

JS = r"""
const fs = require('fs'), vm = require('vm'); const s = fs.readFileSync(process.argv[1], 'utf8');
const a = s.indexOf('/* P30-BASLA'), b = s.indexOf('/* P30-BITIR */');
const ctx = { Math, Date, Map, Number, JSON, Promise, console }; vm.createContext(ctx);
vm.runInContext(s.slice(a, b) + '\nglobalThis.__P = P30;', ctx);
const v = JSON.parse(process.argv[2]);
const pb = v.map(([n, mc, b]) => ctx.__P.pB({ n, mc }, b));
const vt = [ctx.__P.vatandas({ durum: 'HESAPLANDI', guven: 'yeterli', p30: 0.038, n: 91 }),
            ctx.__P.vatandas({ durum: 'HESAPLANDI', guven: 'güvenilir değil', p30: 0.002, n: 5 })];
const af = [ctx.__P.afadMetni(true), ctx.__P.afadMetni(false)];
process.stdout.write(JSON.stringify({ pb, vt, af }));
"""


@pytest.fixture(scope='module')
def js():
    if not shutil.which('node'):
        pytest.skip('node yok')
    out = subprocess.check_output(['node', '-e', JS, HTML, json.dumps(VAKALAR)], text=True)
    return json.loads(out)


def test_b_duyarlilik_python_js_esit(js):
    py = np.array([P.p_b_duyarlilik(*v) for v in VAKALAR])
    j = np.array(js['pb'], dtype=float)
    assert np.allclose(py, j, rtol=1e-12, atol=0)


def test_b1_ana_degerle_ayni():
    """b = 1 duyarlılık değeri, p30()'un ana değeriyle birebir aynı (hesap değişmedi)."""
    rng = np.random.default_rng(1)
    t = np.sort(rng.uniform(0, 365 * 86400, 400))
    o = dict(t=t, lat=41 + rng.normal(0, .3, 400), lon=29 + rng.normal(0, .3, 400), mag=np.round(2.15 + rng.exponential(1 / np.log(10), 400), 1))
    r = P.p30(o, 41.0, 29.0, 365 * 86400, 2.2)
    assert abs(P.p_b_duyarlilik(r['n'], r['mc'], 1.0) - r['p30']) < 1e-15


def test_istanbul_ornegi():
    """2026-12-13 verisi: N = 91, Mc = 2,2 → b 0,9 / 1,0 / 1,1 = %11,12 / %3,79 / %1,26 (T_obs = 365/365,25 yıl)."""
    v = [round(100 * P.p_b_duyarlilik(91, 2.2, b), 2) for b in (0.9, 1.0, 1.1)]
    assert v == [11.12, 3.79, 1.26]


def test_vatandas_metni(js):
    iyi, kotu = js['vt']
    assert 'Bu ne demek?' in iyi and '%3,8' in iyi and 'binanızın yıkılma olasılığı değildir' in iyi
    # AFAD bağlantıları ilk çizimde yok: yalnız Türkiye kara alanı doğrulanınca eklenir (test_afad_yalniz_turkiye_karasi)
    assert 'afad.gov.tr' not in iyi and 'p30-afad' in iyi and 'Çök-Kapan-Tutun' in iyi
    assert 'yetersiz' in kotu and 'anlamına <b>gelmez</b>' in kotu and '%' not in kotu.split('Bu ne demek?')[1].split('</div>')[0]
    for yasak in ('tahmin ediyor', 'olacak', 'bekleniyor', 'e-devlet', 'turkiye.gov.tr'):
        assert yasak not in (iyi + kotu).lower()


def test_hesapla_degismedi():
    assert 'function hesapla(olaylar, lat, lon, bitis, mcBolge, kapsam, katalogTam = true, simdi = null)' in BLOK
    assert 'const B = 1.0, R_KM = 100, M_HEDEF = 7.0, TOBS_GUN = 365.0, T_YIL = 30.0, DM = 0.1;' in BLOK


def test_afad_yalniz_turkiye_karasi(js):
    """Karar 2026-12-13: AFAD bağlantıları yalnız Türkiye kara alanında; aksi halde tarafsız metin, yanlış ülke kurumu önerilmez."""
    tr, diger = js['af']
    assert 'tdth.afad.gov.tr' in tr and 'www.afad.gov.tr' in tr and 'Çök-Kapan-Tutun' in tr
    assert 'afad' not in diger.lower() and 'o ülkenin yetkili kurumundan' in diger and 'Çök-Kapan-Tutun' in diger


def test_afad_karari_dd_den_bagimsiz_statik():
    """AFAD kararı eqDdRozet.turkiyeKara() ile verilir; DD rozet kararı (karar()) kullanılmaz."""
    blok = BLOK[BLOK.index('function afadBagla'):BLOK.index('function vatandas')]
    assert 'turkiyeKara(' in blok and '.karar(' not in blok and 'rozet' not in blok


def test_afad_yeniden_deneme_statik():
    """Sınır verisi geçici olarak yüklenemezse 1, 3, 10 s yeniden deneme; eski panelde durma; DD/P30 hesabına dokunmaz."""
    bas = BLOK.index('const AFAD_YENIDEN_MS'); blok = BLOK[bas:BLOK.index('dene(0);', bas)]
    assert 'const AFAD_YENIDEN_MS = [1000, 3000, 10000];' in blok
    assert blok.count('el.isConnected') >= 2 and "durum === 'VERI-YOK'" in blok and 'D.yukle()' in blok
    assert '.karar(' not in blok and 'hesapla(' not in blok


def test_yerel_b_mevcut_kestiricileri_kullanir_ve_birlesik_aralik_yayimlamaz():
    """Yerel b yeni bir kestirici yazmaz: mevcut computeBvalue (Aki–Utsu) ve bCiFields (Tinti & Mulargia) çağrılır.
    hesapla() değişmez; ana P30 b = 1 ile kalır; birleşik %95 aralık yayımlanmaz."""
    assert 'function yerelB(olaylar, r)' in BLOK and 'computeBvalue(m, r.mc, DM)' in BLOK and 'bCiFields(b, n' in BLOK
    assert 'Math.LOG10E /' not in BLOK.split('function yerelB')[1].split('function vatandas')[0]   # yeni Aki formülü yazılmadı
    assert 'güven aralığı değildir' in BLOK and 'birleştirilmemiştir' in BLOK
    assert 'r.yb = yerelB(v.olaylar, r);' in BLOK


def test_uc_seviyeli_sunum_ve_mobil_duzen():
    """2026-12-13 (#112): 1. seviye temel sonuçlar, 2. seviye hesap ayrıntıları, 3. seviye yöntem/sınırlamalar; yalnız sunum."""
    for parca in ('class="p30-l1"', '🔬 Uzman: temel sonuçlar', '🧮 Hesap ayrıntıları', '📚 Yöntem ve bilimsel sınırlamalar',
                  'Model-tabanlı ortalama aralık (1/λ₇)', 'Fayın gerçek tekrarlanma aralığı değildir', 'bir sonraki depremin ne zaman olacağını göstermez',
                  'uzun dönemli deprem tehlikesinin doğrudan ölçüsü değildir', '%95 güven aralığı değildir.', 'P30 (b = 1, ana değer)',
                  'Deprem tahmini veya bina güvenliği değerlendirmesi değildir.', 'Poisson modeli:', 'Gutenberg–Richter varsayımı:',
                  'Mc ve katalog yeterliliği:', 'Gözlem süresi:', 'Tahmin değildir:', 'birleşik bir aralık yayımlanmaz'):
        assert parca in BLOK, parca
    css = open(HTML, encoding='utf-8').read()
    mobil = css.index('@media (max-width:600px){\n      #lpP30{font-size:.82rem!important}')
    masaustu = css.index('#lpP30 table.p30-kv td{vertical-align:top;padding:1px 0}')
    assert masaustu < mobil   # masaüstü kuralı (tablo hücresi, iki sütun) medya sorgusunun dışında; blok düzen yalnız mobilde
    assert '@media (max-width:600px){' in css and '#lpP30 table.p30-kv,#lpP30 table.p30-kv tbody,#lpP30 table.p30-kv tr,#lpP30 table.p30-kv td{display:block;width:auto}' in css
    assert '#lpSheet .lpTop{position:sticky;' in css   # ✕ kaydırmada görünür
    assert "regionRect.on('click', () => { if (center && !sheet.classList.contains('show')) lpShow(true); });" in css


def test_t2_iki_yana_yasli_yalniz_uzun_paragraflar_ve_masaustu():
    """T2: iki yana yaslı yalnız uzun açıklama paragraflarında (7); mobilde (≤600 px) ölçüm gereği sola yaslı; heceleme için dil etiketi."""
    css = open(HTML, encoding='utf-8').read()
    assert BLOK.count('p30-yasla') == 7
    assert '#lpP30 .p30-yasla{text-align:justify;text-align-last:left;-webkit-hyphens:auto;hyphens:auto;overflow-wrap:break-word}' in css
    assert '@media (max-width:600px){#lpP30 .p30-yasla{text-align:left}}' in css
    assert "kutu.lang = (document.documentElement.lang || 'tr').slice(0, 2);" in BLOK
    for etiket in ('<dt>', 'class="p30-kv"', '<td>'):   # etiket, tablo ve sayılar yaslanmaz
        assert 'p30-yasla' not in BLOK.split(etiket)[0][-40:]


SURELER = [1, 2, 10, 30, 43, 50, 72, 75, 95, 100, 101, 250, 475, 500]
JS_SURE = r"""
const fs = require('fs'), vm = require('vm'); const s = fs.readFileSync(process.argv[1], 'utf8');
const a = s.indexOf('/* P30-BASLA'), b = s.indexOf('/* P30-BITIR */');
const ctx = { Math, Date, Map, Number, JSON, Promise, console }; vm.createContext(ctx);
vm.runInContext(s.slice(a, b) + '\nglobalThis.__P = P30;', ctx);
const v = JSON.parse(process.argv[2]); const P = ctx.__P;
const out = v.map(([lam, lo, hi, T]) => P.pSure({ lam7: lam, lam7Aralik: [lo, hi] }, T));
const gecersiz = [0, 501, 2.5, NaN, -3].map(T => P.pSure({ lam7: 1e-3, lam7Aralik: [5e-4, 2e-3] }, T));
const metin = [30, 75, 500, 0].map(T => P.sureMetni({ lam7: 1 / 777, lam7Aralik: [1 / 966, 1 / 633] }, T));
process.stdout.write(JSON.stringify({ out, gecersiz, metin }));
"""


def test_sure_secimi_python_js_esit_ve_t30_ana_deger():
    if not shutil.which('node'):
        pytest.skip('node yok')
    rng = np.random.default_rng(7)
    t = np.sort(rng.uniform(0, 365 * 86400, 400))
    o = dict(t=t, lat=41 + rng.normal(0, .3, 400), lon=29 + rng.normal(0, .3, 400), mag=np.round(2.15 + rng.exponential(1 / np.log(10), 400), 1))
    r = P.p30(o, 41.0, 29.0, 365 * 86400, 2.2)
    x30 = P.p_sure(r['lam7'], r['lam7_aralik'], 30)   # T = 30 → ana P30 ve aralığı birebir
    assert abs(x30['p'] - r['p30']) < 1e-15 and abs(x30['lo'] - r['p30_aralik'][0]) < 1e-15 and abs(x30['hi'] - r['p30_aralik'][1]) < 1e-15
    vak = [(lam, lam * 0.6, lam * 1.6, T) for lam in (1e-5, 1 / 777, 5e-3, 2e-2) for T in SURELER]
    j = json.loads(subprocess.check_output(['node', '-e', JS_SURE, HTML, json.dumps(vak)], text=True))
    for (lam, lo, hi, T), js in zip(vak, j['out']):
        py = P.p_sure(lam, (lo, hi), T)
        for k in ('p', 'lo', 'hi'):
            assert abs(py[k] - js[k]) <= 1e-12 * max(py[k], 1e-300), (T, k)
        assert py['lo'] <= py['p'] <= py['hi']
    assert j['gecersiz'] == [None] * 5   # 0, 501, ondalıklı, NaN, negatif reddedilir
    m30, m75, m500, m0 = j['metin']
    assert '30 yıllık' in m30 and '%3,8' in m30 and 'yalnız sayım belirsizliği' in m30 and 'tehlike düzeyi) değildir' in m30
    assert '75 yıllık' in m75 and 'Uzun süre' not in m75
    assert 'Uzun süre' in m500 and '500 yıllık' in m500
    assert '1–500' in m0
    for m in (m30, m75, m500):
        for yasak in ('olacak.', 'bekleniyor', 'tahmin ediliyor'):
            assert yasak not in m


def test_sure_kutusu_yalniz_yeterli_guvenilirlikte_ve_777_uzmanda():
    assert "if (r.durum !== 'HESAPLANDI' || r.guven !== 'yeterli') return '';" in BLOK
    assert '<dt>Model-tabanlı ortalama aralık (1/λ₇)</dt>' in BLOK and 'Model-tabanlı ortalama dönüş süresi' not in BLOK
    assert '[10, 30, 50, 100]' in BLOK and 'SURE_MIN = 1, SURE_MAX = 500' in BLOK
