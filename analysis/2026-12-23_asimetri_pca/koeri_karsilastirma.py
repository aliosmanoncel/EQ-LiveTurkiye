#!/usr/bin/env python3
"""Malatya: kuzeye kayma KOERI konumlarında da var mı, EMSC–KOERI ağ farkı kaymayı açıklar mı?

    python analysis/2026-12-23_asimetri_pca/koeri_karsilastirma.py <koeri.txt>             tabloları ve KOERI.md'yi yeniden üretir
    python analysis/2026-12-23_asimetri_pca/koeri_karsilastirma.py <koeri.txt> --dogrula   yeniden üretir, depodakilerle karşılaştırır (fark varsa çıkış 1)

KOERI listesi kullanım koşulları nedeniyle depoda YOKTUR; nasıl alınacağı KOERI.md'dedir. Dosya depo klasörünün içindeyse betik çalışmaz.
Yalnız numpy gerekir. EMSC verisi, seçim ve küme tanımı asimetri_pca.py ile aynıdır. KOERI.md elle düzenlenmez.
"""
import csv, hashlib, io, json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import numpy as np
import asimetri_pca as ap

SHA = '98943f962f2f73c3'                       # kullanılan listenin SHA-256 başı
BAS, BIT = '2025-12-22', '2026-10-01'          # ortak dönem; KOERI kataloğu 2026-09-30'da biter
T_SN, R_ESLE, ESIK = 10.0, (30, 20, 10), 2.0   # eşleştirme penceresi (s, km) ve ağ farkı eşiği (km)
M_ESIK = (1.0, 1.5, 2.0)


def koeri(yol):
    yol = os.path.realpath(yol)
    if yol.startswith(os.path.realpath(ap.KOK) + os.sep): raise SystemExit('KOERI listesi depo klasörünün içinde: ham liste depoya girmemeli, dosyayı dışarı taşıyın')
    ham = open(yol, 'rb').read(); R = []
    for s in ham.decode('latin-1').splitlines()[1:]:
        p = s.split('\t')
        if len(p) < 14: raise SystemExit('beklenmeyen satır biçimi')
        R.append((p[2].replace('.', '-') + 'T' + p[3], float(p[4]), float(p[5]), float(p[7]), p[13].strip()))
    R.sort()
    return dict(t=np.array([r[0] for r in R], 'datetime64[ms]'), q=np.array([r[1:3] for r in R]), m=np.array([r[3] for r in R]), sm=np.array([r[4] == 'Sm' for r in R])), hashlib.sha256(ham).hexdigest()


def esle(K, E, rmax):
    """Bire bir eşleştirme: |Δt| ≤ 10 s ve uzaklık ≤ rmax adayları birleşik (süre, uzaklık) farkına göre sıralanır; her olay en çok bir kez kullanılır."""
    a, dt = [], np.timedelta64(int(T_SN * 1000), 'ms')
    for i in range(len(K['t'])):
        for j in range(np.searchsorted(E['t'], K['t'][i] - dt), np.searchsorted(E['t'], K['t'][i] + dt, 'right')):
            r = float(np.hypot(*(E['X'][j] - K['X'][i])))
            if r <= rmax: a.append((math.hypot(r / rmax, float((E['t'][j] - K['t'][i]) / np.timedelta64(1, 's')) / T_SN), i, j))
    ui, uj, o = set(), set(), []
    for _, i, j in sorted(a):
        if i not in ui and j not in uj: ui.add(i); uj.add(j); o.append((i, j))
    return np.array(sorted(o)), len(a) - len(o)


def onyukle(v, X, t):
    """Medyan ve ortalama için küme önyüklemesi (asimetri_pca.olc ile aynı küme tanımı, tekrar sayısı ve tohum)."""
    lab = ap.kumele(X, t); c = np.bincount(lab); n = len(c); rng = np.random.default_rng(ap.TOHUM); o = np.argsort(v, kind='stable'); vs, ls, sv = v[o], lab[o], np.bincount(lab, v); M, A = [], []
    for _ in range(ap.B):
        w = np.bincount(rng.integers(0, n, n), minlength=n); cw = np.cumsum(w[ls]); N = cw[-1]
        M.append((vs[np.searchsorted(cw, (N - 1) // 2, 'right')] + vs[np.searchsorted(cw, N // 2, 'right')]) / 2); A.append((w @ sv) / (w @ c))
    y = lambda x: tuple(float(z) for z in np.percentile(x, (2.5, 97.5)))
    return dict(n=len(v), kume=n, neff=c.sum() ** 2 / (c ** 2).sum(), enb=100 * c.max() / c.sum(), med=float(np.median(v)), mga=y(M), ort=float(v.mean()), oga=y(A))


def hesapla(yol):
    K, sha = koeri(yol); b = ap.BOLGE['Malatya']; pr = ap.izdusum(b['m']); S = ap.fay_parcalari(b, pr); e, _ = ap.emsc(); s = np.argsort(e['t'], kind='stable')
    E = dict(t=e['t'][s].astype('datetime64[ms]'), q=e['q'][s], m=e['m'][s]); w = (E['t'] >= np.datetime64(BAS)) & (E['t'] < np.datetime64(BIT)); E = {k: v[w] for k, v in E.items()}
    for C in (K, E): C['X'] = pr(C['q']); C['d'] = ap.isaretli(C['X'], S); C['ic'] = (np.hypot(*C['X'].T) <= ap.R_KM) & (abs(C['d']) <= ap.D_KM) & (C['m'] >= ap.M_MIN)
    o, cok = esle(K, E, R_ESLE[0]); smj = np.zeros(len(E['t']), bool); smj[[j for i, j in o if K['sm'][i]]] = True
    kay = [('KOERI', 'dahil' if d else 'hariç', m, onyukle(K['d'][z], K['X'][z], K['t'][z])) for d in (0, 1) for m in M_ESIK for z in [K['ic'] & (K['m'] >= m) & (~K['sm'] | bool(d))]]
    kay += [('EMSC', 'eşleşenler hariç', ap.M_MIN, onyukle(E['d'][z], E['X'][z], E['t'][z])) for z in [E['ic'] & ~smj]]
    fark, cokt = [], cok
    for rm in R_ESLE:
        q, c = esle(K, E, rm); cokt = max(cokt, c); I, J = q.T
        for d in (0, 1):
            for m in M_ESIK:
                z = K['ic'][I] & (K['m'][I] >= m) & (abs(E['d'][J]) <= ap.D_KM) & (~K['sm'][I] | bool(d)); i, j = I[z], J[z]; r = onyukle(E['d'][j] - K['d'][i], K['X'][i], K['t'][i]); h = np.hypot(*(E['X'][j] - K['X'][i]).T)
                r.update(h50=float(np.median(h)), h90=float(np.percentile(h, 90)), ayni=100 * float(np.mean(h < .1))); fark.append((rm, 'dahil' if d else 'hariç', m, r))
    kd = (np.hypot(*K['X'].T) <= ap.R_KM) & ~K['sm']
    return dict(sha=sha, N=len(K['t']), sm=int(K['sm'].sum()), ilk=str(K['t'][0])[:10], son=str(K['t'][-1])[:10], kay=kay, fark=fark, cok=cokt, eslesen=int(sum(kd[i] for i, _ in o)), aday=int(kd.sum()), smes=int(smj.sum()), smmed=float(np.median(K['d'][K['ic'] & K['sm']])))


def tablolar(o):
    f = lambda x, n=1: f'{x:.{n}f}'; g = lambda a, n=1: f'{a[0]:+.{n}f} … {a[1]:+.{n}f}'
    return {'koeri1_kayma': [['Katalog', 'Sm', 'M ≥', 'Olay', 'Küme', 'Etkin küme', 'En büyük küme (%)', 'Medyan (km)', 'Küme GA95 (km)']] + [[k, s, f(m), r['n'], r['kume'], f(r['neff'], 0), f(r['enb']), f"{r['med']:+.1f}", g(r['mga'])] for k, s, m, r in o['kay']],
            'koeri2_ag_farki': [['Eşleştirme (km)', 'Sm', 'M ≥', 'Ortak olay', 'Küme', 'Medyan fark (km)', 'Medyan GA95 (km)', 'Ortalama fark (km)', 'Ortalama GA95 (km)', 'Konum farkı medyan (km)', 'Konum farkı P90 (km)', 'Aynı konum (%)']] +
            [[rm, s, f(m), r['n'], r['kume'], f"{r['med']:+.2f}", g(r['mga'], 2), f"{r['ort']:+.2f}", g(r['oga'], 2), f(r['h50']), f(r['h90']), f(r['ayni'])] for rm, s, m, r in o['fark']]}


def rapor(T, o):
    tr = ap.tr; a = o['kay'][0][3]; e = o['kay'][-1][3]; f = o['fark'][0][3]; g = lambda x, n=1: f'{tr(x[0], n)} … {tr(x[1], n)}'; hep = [abs(z) for *_, r in o['fark'] for z in r['mga'] + r['oga']]
    ay = [int(r['AFAD_ile_ayni_konum_yuzde']) for r in csv.DictReader(open(os.path.join(ap.BU, 'tablo5_bagimlilik.csv'), encoding='utf-8'))]; ayni = f'%{min(ay)}–{max(ay)}'
    t1, t2 = a['mga'][0] > 0, max(map(abs, f['mga'] + f['oga'])) < ESIK
    return f'''<!-- Bu dosya koeri_karsilastirma.py tarafından üretilir; elle düzenlemeyin. -->
# Malatya: kayma KOERI konumlarında da var mı?

[RAPOR.md](RAPOR.md) içindeki açık maddenin sınanması. EMSC ve AFAD konumları büyük ölçüde aynı olduğundan, kuzeye kayma KOERI'nin ayrı konum çözümleriyle yeniden ölçüldü.

## Sonuç

| Test | Ölçüt | Bulgu (M ≥ 1, `Sm` hariç) | Karşılandı mı? |
| --- | --- | --- | --- |
| 1. Kayma KOERI'de var mı? | Medyanın küme GA95'i sıfırın üstünde | {tr(a['med'])} km ({g(a['mga'])}); {a['n']} olay | {'Evet' if t1 else 'Hayır'} |
| 2. Ağ farkı kaymayı açıklar mı? | EMSC − KOERI farkının GA95'i ±{ESIK:.0f} km içindeyse **açıklamaz** | medyan {tr(f['med'], 2)} km ({g(f['mga'], 2)}); ortalama {tr(f['ort'], 2)} km ({g(f['oga'], 2)}); {f['n']} ortak olay | {'Evet: açıklamaz' if t2 else 'Hayır'} |

Aynı dönemde EMSC medyanı {tr(e['med'])} km'dir ({g(e['mga'])}). Bulgu, kaymanın tek bir ağın konum çözümünden kaynaklanmadığını destekler. Ortak istasyonlardan gelen yanlılığı ve fay geometrisi hatasını **dışlamaz**.

## Katalog notu: neden EMSC, neden KOERI?

**Bölgesel omurga EMSC'dir.** Ege Yayı ve Doğu Akdeniz gibi tektonik kuşaklar siyasi sınırları aşar. EMSC farklı ağların verisini tek bir bölgesel katalogda birleştirir [1]; böylece ulusal katalogları elle birleştirmenin yol açabileceği yinelenen olay, büyüklük ölçeği ve tamlık (Mc) süreksizliklerinin azalması beklenir (bu çalışmada sınanmadı). Tek ulusal kataloğun sınırına örnek: Öncel ve Wilson (2004), 23–31°D / 33–43°K alanında KOERI kataloğunu kullanmış; olay sayısı özellikle Doğu Akdeniz'de bazı zonlarda yetmediği için zonlar birleştirilmiştir [2].

**EMSC bağımsız bir konum referansı değildir.** EMSC istasyon işletmez; yalnız belirgin iyileşme beklediği olayları yeniden konumlandırır [1]. EMSC'nin verdiği orana göre konumların %88'i değiştirilmeden yayımlanır (dönem ve bölge belirtilmemiş) [3]. Bu çalışmanın dört bölgesinde, ortak pencerede EMSC konumlarının {ayni}'ü AFAD ile aynıdır (< 0,1 km; [RAPOR.md](RAPOR.md), Tablo 5). Büyüklükler de tümüyle türdeş değildir: yalnız yerel ağın bildirdiği küçük olaylarda o ağın büyüklüğü korunur [1].

**Çapraz kontrol buna göre seçilir:**

| Katalog | EMSC'ye göre konumu | Yerel kayma sınamasında rolü |
| --- | --- | --- |
| KOERI | Ayrı çözüm: ortak olaylarda aynı konum %{f['ayni']:.0f}, fark medyanı {tr(f['h50'], 1, False)} km | Çapraz kontrol. İstasyonların ne ölçüde ortak olduğu incelenmedi |
| AFAD | Konumların çoğu aynı ({ayni}) | EMSC'den bağımsız **sayılmaz**; aktarımı ve revizyonları denetlemek için |

Kaynaklar: [1] Bossu, Haslinger ve Hébert (2024), *Seismica* 3(1), [doi:10.26443/seismica.v3i1.981](https://doi.org/10.26443/seismica.v3i1.981). [2] Öncel ve Wilson (2004), *J. Geophys. Res.* 109, B11306, [doi:10.1029/2004JB003101](https://doi.org/10.1029/2004JB003101). [3] Bossu ve ark. (EMSC), [CTBTO etkinliğinde sunulan poster P5.1-243](https://conferences.ctbto.org/event/30/contributions/6123/attachments/2852/5473/P5.1-243_Bossu.pdf).

## Veri

- **KOERI:** B.Ü. KRDAE Bölgesel Deprem-Tsunami İzleme ve Değerlendirme Merkezi, [Deprem Sorgulama Sistemi](http://www.koeri.boun.edu.tr/sismo/zeqdb/). Dairesel arama: 38.355 / 38.309, 50 km, M 1,0–9,0, derinlik 0–500 km, 2025-12-22 – 2026-12-22, tür "Hepsi"; 2026-12-23'te indirildi. {o['N']} olay: {o['N'] - o['sm']} deprem (`Ke`), {o['sm']} olası patlatma (`Sm`).
- **Dönem:** Arama 22 Aralık 2026'ya kadar yapıldı, ancak katalog **{o['son']}'da bitiyor**. EMSC aynı aralığa kısıtlandı.
- **İlksel veri:** KOERI, Şubat 2023'ten sonraki kayıtları "ilksel sonuç" olarak tanımlar; sonradan değişebilirler.
- **Ham liste depoda yoktur.** Kaynak gösterilerek kullanılabilir, ticari kullanım yazılı izin gerektirir. Burada yalnız özet tablolar vardır. Kullanılan dosyanın SHA-256 başı: `{o['sha'][:16]}`.
- **EMSC:** depodaki dondurulmuş anlık görüntü.

## Yöntem

- **Ölçülen:** Doğu Anadolu ve Kale faylarına işaretli dik uzaklık (+ = kuzey). Seçim RAPOR.md ile aynı: R ≤ 50 km, |d| ≤ 30 km.
- **`Sm` filtresi:** Ana testte KOERI'nin `Sm` kayıtları çıkarıldı. EMSC'den yalnız bir `Sm` kaydıyla eşleşen olaylar ({o['smes']}) çıkarılabildi; eşleşmeyen EMSC olaylarında patlatma ayrımı yapılamaz.
- **Bire bir eşleştirme:** |Δt| ≤ {T_SN:.0f} s ve uzaklık ≤ 30 km olan çiftler, sınırlara oranlanmış birleşik süre–uzaklık farkına göre küçükten büyüğe sıralanır; her olay en çok bir çiftte kullanılır. Birden çok adayı olduğu için elenen çift: {o['cok']}. KOERI depremlerinin %{100 * o['eslesen'] / o['aday']:.0f}'i ({o['eslesen']}/{o['aday']}) eşleşti.
- **Küme önyüklemesi:** Olaylar değil kümeler yinelemeli çekilir ({ap.B} tekrar, tohum {ap.TOHUM}). Küme: iki olay ≤ {ap.KUME_KM:.0f} km ve ≤ {ap.KUME_GUN:.0f} gün ise bağlı (tek bağlantı). Test 2'de kümeler KOERI konumlarıyla kurulur.
- **Etkin küme sayısı:** N² / Σnᵢ² (nᵢ: i. kümenin olay sayısı). Ana testte {a['kume']} kümenin etkin sayısı {a['neff']:.0f}'dir.
- **Ölçütler ne zaman kondu?** Ölçütler ve ±{ESIK:.0f} km eşiği tam liste incelenmeden önce sabitlendi. Ancak öncesinde aynı kataloğun son 58 kaydıyla (21–30 Eylül) bir ön eşleştirme görülmüştü; bu nedenle test tam anlamıyla kör değildir. Planda Test 2'nin medyanla mı ortalamayla mı yapılacağı yazılmamıştı; **ikisi de raporlandı**, karar aynıdır.

## 1. Faya işaretli uzaklık

{ap.md(T['koeri1_kayma'], 'koeri1_kayma')}

`Sm` kayıtlarının kendi medyanı {tr(o['smmed'])} km'dir: kuzeyde toplanırlar, ama sayıları az olduğundan kaymayı onlar üretmez.

## 2. EMSC − KOERI farkı (ortak olaylar)

{ap.md(T['koeri2_ag_farki'], 'koeri2_ag_farki')}

**Duyarlılık:** 10, 20 ve 30 km eşleştirme sonuçları birbirini tutar. {len(o['fark'])} birleşimin tümünde, hem medyan hem ortalama için GA95 sınırları ±{tr(math.ceil(max(hep) * 10) / 10, 1, False)} km içindedir. Bu birleşimler aynı olayları paylaşır; bağımsız testler sayılmaz.

## Sınırlar

- **Ortak istasyonlar:** KOERI'nin konum çözümü ayrıdır, ama kullandığı istasyon ve fazların AFAD/EMSC ile ne ölçüde ortak olduğu incelenmedi.
- **Fay geometrisi:** İki katalog da aynı fay çizgisine göre ölçülür. Fay izindeki hata veya fay eğimi bu testle sınanamaz.
- **Konum kalitesi:** Listede konum hatası, RMS ve azimut boşluğu yoktur; kaliteye göre süzme yapılamadı.
- **Kümelenme:** Olaylar az sayıda büyük kümede yoğunlaşır; aralıklar özellikle M ≥ 2'de geniştir. Tek küme tanımı kullanıldı.
- **Kapsam:** Yalnız Malatya sınandı; sonuç öteki bölgelere taşınamaz. AFAD ham arşivi KOERI döneminden sonra başladığı için AFAD–KOERI karşılaştırması yapılmadı.

## Yeniden üretme

1. Yukarıdaki aramayı KOERI sayfasında yapıp "Listeyi indir" ile txt dosyasını depo **dışına** kaydedin.
2. `python analysis/2026-12-23_asimetri_pca/koeri_karsilastirma.py <dosya> --dogrula`

KOERI kataloğu güncellerse SHA-256 ve sayılar değişebilir; betik farklı dosyada uyarı verir.
'''


if __name__ == '__main__':
    y = [x for x in sys.argv[1:] if not x.startswith('--')]
    if len(y) != 1 or not os.path.exists(y[0]): raise SystemExit('KOERI txt dosyasının yolu gerekli (depoda yoktur; bkz. KOERI.md, "Yeniden üretme")')
    ap.GEO = json.load(open(ap.FAY, encoding='utf-8'))['features']; O = hesapla(y[0]); T = tablolar(O); C = {}
    if O['sha'][:16] != SHA: print('UYARI: dosya, rapordaki listeden farklı (SHA-256 tutmuyor)', file=sys.stderr)
    for ad, t in T.items(): s = io.StringIO(); csv.writer(s, lineterminator='\n').writerows(t); C[ad + '.csv'] = s.getvalue()
    C['KOERI.md'] = rapor(T, O)
    if '--dogrula' in sys.argv:
        f = [a for a, m in C.items() if not os.path.exists(os.path.join(ap.BU, a)) or open(os.path.join(ap.BU, a), encoding='utf-8', newline='').read() != m]
        print('AYNI: ' + ', '.join(C) if not f else 'FARKLI: ' + ', '.join(f)); sys.exit(1 if f else 0)
    for a, m in C.items(): open(os.path.join(ap.BU, a), 'w', encoding='utf-8', newline='').write(m)
    print('yazıldı: ' + ', '.join(C))
