#!/usr/bin/env python3
"""scripts/izleme_referans.py birim testleri (ağ yok; EMSC yanıtı taklit edilir). Kullanım: python scripts/test_izleme_referans.py"""
import contextlib, hashlib, io, json, os, shutil, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import izleme_referans as Z  # noqa: E402

KOK = Z.KOK
BASLIK = '#EventID|Time|Latitude|Longitude|Depth/km|Author|Catalog|Contributor|ContributorID|MagType|Magnitude|MagAuthor|EventLocationName'
# Canlı sitede (2026-12-23) Bölge Analizi'nin bu presetler için gönderdiği EMSC adresleri (tarayıcı kaynak listesinden; Malatya birebir,
# öbür üçünün kutusu sitenin L.latLngBounds(rpoly).toFixed(3) değerinden)
SITE = {
    'muradiye-ercis-koridor': (38.718, 39.261, 43.215, 44.109), 'sindirgi-simav-koridor': (38.896, 39.457, 27.750, 28.866),
    'malatya-dafz-koridor': (37.830, 38.581, 37.610, 39.021), 'mugla-gokova-koridor': (36.884, 37.235, 27.692, 28.619)}
SITE_MALATYA = ('https://www.seismicportal.eu/fdsnws/event/1/query?format=text&minlat=37.830&maxlat=38.581&minlon=37.610&maxlon=39.021'
                '&starttime=2025-12-22T00:00:00&endtime=2026-12-22T23:59:59&minmagnitude=0&limit=20000&orderby=time')


def satir(i, lat, lon, mag):
    return f'2026{i:08d}|2026-06-01T00:00:{i % 60:02d}.0Z|{lat}|{lon}|10.0|AFAD|EMSC-RTS|AFAD|{i}|ml|{mag}|AFAD|TURKEY'


def preset(ad, n, **ek):
    j = {'_olay_sayisi': n, '_koridor': {'W_km': 2}, 'rminlat': 39.0, 'rmaxlat': 40.0, 'rminlon': 30.0, 'rmaxlon': 31.0,
         'rlimit': 20000, 'rorder': 'time', 'rfrom': '2025-12-22', 'rto': '2026-12-22', 'rpoly': '39,30;40,30;40,31;39,31'}
    j.update(ek); return j


class Kok:
    def __init__(self, presets):
        self.d = tempfile.mkdtemp(); os.makedirs(os.path.join(self.d, 'presets'))
        json.dump({'vakalar': list(presets) + ['eski-daire']}, open(os.path.join(self.d, 'presets', 'index.json'), 'w'))
        json.dump({'rcirc': '39,30,50'}, open(os.path.join(self.d, 'presets', 'eski-daire.json'), 'w'))   # koridor değil: atlanır
        for ad, j in presets.items():
            json.dump(j, open(os.path.join(self.d, 'presets', ad + '.json'), 'w'))
    def yol(self, ad): return Z.dosya_yolu(self.d, ad)
    def kapat(self): shutil.rmtree(self.d)


ICERDE = [satir(1, 39.5, 30.5, 1.2), satir(2, 39.6, 30.4, 4.3), satir(3, 39.2, 30.9, 2.0)]
DISARI = [satir(9, 39.5, 31.5, 1.0)]   # kutu sorgusunda gelir, poligon dışında
YANIT = '\n'.join([BASLIK] + ICERDE + DISARI) + '\n'


class Testler(unittest.TestCase):
    def test_url_sitedekiyle_ayni(self):
        P = dict(Z.presetler(KOK))
        self.assertEqual(Z.sorgu_url(P['malatya-dafz-koridor']), SITE_MALATYA)
        for ad, (s, n, w, e) in SITE.items():
            self.assertIn(f'minlat={s:.3f}&maxlat={n:.3f}&minlon={w:.3f}&maxlon={e:.3f}&', Z.sorgu_url(P[ad]), ad)

    def test_poligon_kurali(self):
        R = Z.halka('39,30;40,30;40,31;39,31')
        self.assertTrue(Z.icinde(39.5, 30.5, R)); self.assertFalse(Z.icinde(39.5, 31.5, R)); self.assertFalse(Z.icinde(40.5, 30.5, R))

    def test_ham_sayim_ve_ayristirma(self):
        sat = Z.satirlar(YANIT + 'bozuk|satir\n')
        self.assertEqual(len(sat), 5)                    # ham sayım: '|' içeren her satır (sitedeki rawCount)
        self.assertEqual(len(Z.ayristir(sat)), 4)        # 11 alandan az olan atılır (parseEMSCText)

    def test_uret_yazar_ve_satirlari_degistirmez(self):
        k = Kok({'a-koridor': preset('a', 3)})
        try:
            rapor, hata = Z.uret(k.d, getirici=lambda u: YANIT)
            self.assertEqual(hata, []); D = json.load(open(k.yol('a-koridor'), encoding='utf-8'))
            self.assertEqual(D['satirlar'], ICERDE + DISARI); self.assertEqual(D['poligon_ici'], 3); self.assertEqual(D['satir_sayisi'], 4)
            self.assertEqual(D['sha256'], hashlib.sha256('\n'.join(ICERDE + DISARI).encode()).hexdigest())
            self.assertEqual(D['sorgu']['url'], Z.sorgu_url(preset('a', 3))); self.assertFalse(D['sinirda'])
        finally: k.kapat()

    def test_uret_var_olan_dosyanin_uzerine_yazmaz(self):
        k = Kok({'a-koridor': preset('a', 3)})
        try:
            Z.uret(k.d, getirici=lambda u: YANIT); once = open(k.yol('a-koridor'), 'rb').read()
            rapor, hata = Z.uret(k.d, getirici=lambda u: YANIT.replace('4.3', '4.4'))
            self.assertEqual(hata, ['a-koridor']); self.assertEqual(open(k.yol('a-koridor'), 'rb').read(), once)
        finally: k.kapat()

    def test_uret_bir_preset_tutmazsa_hicbiri_yazilmaz_ve_hepsi_raporlanir(self):
        k = Kok({'a-koridor': preset('a', 3), 'b-koridor': preset('b', 5)})
        try:
            orj = Z.getir; Z.getir = lambda u, **kw: YANIT
            try:
                with contextlib.redirect_stdout(io.StringIO()) as o:
                    kod = Z.main(['--uret', '--kok', k.d, '--rapor', os.path.join(k.d, 'r')])
            finally: Z.getir = orj
            self.assertEqual(kod, 2); self.assertFalse(os.path.exists(k.yol('a-koridor'))); self.assertFalse(os.path.exists(k.yol('b-koridor')))
            R = {r['preset']: r for r in json.load(open(os.path.join(k.d, 'r', 'rapor.json'), encoding='utf-8'))['presetler']}
            self.assertEqual((R['a-koridor']['durum'], R['a-koridor']['fark']), ('tutuyor', 0))
            self.assertEqual((R['b-koridor']['durum'], R['b-koridor']['beklenen'], R['b-koridor']['poligon_ici'], R['b-koridor']['fark']), ('sayı tutmuyor', 5, 3, -2))
            self.assertIn('Hiçbir dosya yazılmadı', o.getvalue())
        finally: k.kapat()

    def test_uret_sinira_ulasan_sorguyu_reddeder(self):
        k = Kok({'a-koridor': preset('a', 3, rlimit=4)})
        try:
            rapor, hata = Z.uret(k.d, getirici=lambda u: YANIT)
            self.assertEqual(hata, ['a-koridor']); self.assertEqual(rapor[0]['durum'], 'sınıra ulaştı'); self.assertFalse(os.path.exists(k.yol('a-koridor')))
        finally: k.kapat()

    def _dogrula(self, yeni, n=3):
        k = Kok({'a-koridor': preset('a', n)})
        try:
            Z.uret(k.d, getirici=lambda u: YANIT); once = open(k.yol('a-koridor'), 'rb').read()
            rapor, kritik = Z.dogrula(k.d, getirici=lambda u: yeni)
            self.assertEqual(open(k.yol('a-koridor'), 'rb').read(), once)   # doğrulama dosyaya dokunmaz
            return rapor[0], kritik
        finally: k.kapat()

    def test_dogrula_ayni(self):
        r, kritik = self._dogrula(YANIT)
        self.assertFalse(kritik); self.assertEqual(r['durum'], 'aynı'); self.assertTrue(r['sha_ayni'])
        self.assertEqual((r['dosya_poligon_ici'], r['yeni_poligon_ici']), (3, 3)); self.assertEqual(r['dosya_sha256'], r['yeni_sha256'])

    def test_dogrula_kucuk_fark_kritik_degil(self):
        satirlar = [satir(100 + i, 39.5, 30.5, 1.0) for i in range(300)]   # 303'te 1 ek olay < %1
        taban = '\n'.join([BASLIK] + ICERDE + satirlar + DISARI)
        k = Kok({'a-koridor': preset('a', 303)})
        try:
            Z.uret(k.d, getirici=lambda u: taban)
            r, kritik = Z.dogrula(k.d, getirici=lambda u: taban + '\n' + satir(999, 39.4, 30.4, 1.1))
            r = r[0]; self.assertFalse(kritik); self.assertEqual(r['durum'], 'küçük fark'); self.assertFalse(r['sha_ayni'])
            self.assertEqual((r['eklenen'], r['silinen'], r['yeni_poligon_ici']), (1, 0, 304))
        finally: k.kapat()

    def test_dogrula_kritik_sayi(self):
        r, kritik = self._dogrula(YANIT.replace(ICERDE[0] + '\n', ''))
        self.assertTrue(kritik); self.assertTrue(any('poligon içi sayı' in x for x in r['kritik']))

    def test_dogrula_kritik_buyuk_olay(self):
        r, kritik = self._dogrula(YANIT.replace('|4.3|', '|3.9|'))
        self.assertTrue(kritik); self.assertTrue(any('büyüklük 3.9' in x for x in r['kritik']))
        r, kritik = self._dogrula(YANIT.replace('|39.6|30.4|', '|39.75|30.4|'))
        self.assertTrue(any('konum' in x for x in r['kritik']))
        r, kritik = self._dogrula(YANIT.replace(ICERDE[1] + '\n', '') + satir(77, 39.3, 30.3, 1.0))
        self.assertTrue(any('artık yok' in x for x in r['kritik']))

    def test_dogrula_kritik_sinir_ve_cikis_kodu(self):
        k = Kok({'a-koridor': preset('a', 3)})
        try:
            Z.uret(k.d, getirici=lambda u: YANIT)
            P = json.load(open(os.path.join(k.d, 'presets', 'a-koridor.json'))); P['rlimit'] = 4
            json.dump(P, open(os.path.join(k.d, 'presets', 'a-koridor.json'), 'w'))
            orj = Z.getir; Z.getir = lambda u, **kw: YANIT
            try:
                with contextlib.redirect_stdout(io.StringIO()) as o:
                    kod = Z.main(['--dogrula', '--kok', k.d])
            finally: Z.getir = orj
            self.assertEqual(kod, 1); self.assertIn('sorgu sınıra ulaştı', o.getvalue()); self.assertIn('Kritik fark var', o.getvalue())
        finally: k.kapat()

    def test_koridor_disi_presetler_atlanir(self):
        self.assertEqual([a for a, _ in Z.presetler(KOK)], ['muradiye-ercis-koridor', 'sindirgi-simav-koridor', 'malatya-dafz-koridor', 'mugla-gokova-koridor'])


if __name__ == '__main__':
    r = unittest.main(exit=False, verbosity=1).result
    sys.exit(0 if r.wasSuccessful() else 1)
