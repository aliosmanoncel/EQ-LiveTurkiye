// Arayüz dili TR/EN, 1. dilim (2026-12-22): sözlük kapsamı ve tutarlılığı, dil önceliği, geri dönüş, kodun yazdığı metinler, izleme kartı.
// Ağ ve ek paket gerekmez. Kullanım (depo kökünde): node scripts/test_dil.js [index.html]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const s = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0; const ok = (c, m, a) => { if (c) { pass++; console.log('ok  ', m); } else { fail++; console.log('FAIL', m, a !== undefined ? JSON.stringify(a) : ''); } };
const blok = s.slice(s.indexOf('/* DIL-BASLA'), s.indexOf('/* DIL-BITIR */'));
ok(blok.length > 1000 && s.indexOf('/* DIL-BASLA') < s.indexOf('const EMSC_WS'), 'DIL bloğu var ve ana betikten önce');

// ── Küçük sahte DOM: gövdedeki sabit HTML'i ayrıştırır (yalnız bloğun kullandığı özellikler) ──
const VAR = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: '\u00a0', '#39': "'" }, coz = t => t.replace(/&(#?\w+);/g, (m, k) => k in VAR ? VAR[k] : /^#\d+$/.test(k) ? String.fromCodePoint(+k.slice(1)) : /^#x/i.test(k) ? String.fromCodePoint(parseInt(k.slice(2), 16)) : m);
const BOS = new Set(['br', 'img', 'input', 'hr', 'meta', 'link', 'path', 'source', 'wbr', 'col', 'area']);
class El { constructor(ad, oz = {}) { this.ad = ad; this.oz = oz; this.cocuk = []; this.parentElement = null; this.id = oz.id || ''; this.nodeType = 1; this.dinle = {}; }
  get children() { return this.cocuk.filter(x => x.nodeType === 1); }
  uygun(sec) { return sec.split(',').some(q => q[0] === '#' ? this.id === q.slice(1) : this.ad === q); } matches(q) { return this.uygun(q); }
  closest(q) { for (let e = this; e; e = e.parentElement) if (e.uygun(q)) return e; return null; }
  get bagli() { let e = this; while (e.parentElement) e = e.parentElement; return e.ad === 'body'; }
  setAttribute(k, v) { this.oz[k] = v; } addEventListener(t, f) { this.dinle[t] = f; }
  get textContent() { return this.cocuk.map(x => x.nodeType === 3 ? x.data : x.textContent).join(''); }
  set textContent(t) { this.cocuk.forEach(x => { x.parentElement = null; }); const n = new Metin(t, this); this.cocuk = [n]; bildir(this, [n]); } }
class Metin { constructor(d, p) { this.data = d; this.parentElement = p; this.nodeType = 3; } get isConnected() { return !!this.parentElement && this.parentElement.bagli; } }
let bildir = () => {};
const govde = s.slice(s.indexOf('<body>') + 6);
function agac() {
  const body = new El('body'), yigin = [body]; const re = /<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<\/([a-z0-9]+)\s*>|<([a-z0-9]+)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+|<)/gi;
  let m; while ((m = re.exec(govde))) { const ust = yigin[yigin.length - 1];
    if (m[2]) { for (let i = yigin.length - 1; i > 0; i--) if (yigin[i].ad === m[2].toLowerCase()) { yigin.length = i; break; } }
    else if (m[3]) { const oz = {}; (m[4] || '').replace(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g, (_, k, a, b) => { oz[k] = coz(a ?? b); }); const e = new El(m[3].toLowerCase(), oz); e.parentElement = ust; ust.cocuk.push(e); if (!BOS.has(e.ad) && !m[5]) yigin.push(e); }
    else if (m[6]) ust.cocuk.push(new Metin(coz(m[6]), ust)); }
  return body;
}
const gez = (e, f) => e.cocuk.forEach(x => x.nodeType === 3 ? f(x) : gez(x, f));
function ac(arama = '', depo = {}, hash = '') {
  const body = agac(), id = {}; const tum = e => e.children.forEach(x => { if (x.id) id[x.id] = x; tum(x); }); tum(body);
  const loc = { search: arama, href: 'https://x.test/EQ/' + arama, hash }, atif = [], olay = [], izlenen = [];
  const c = { URLSearchParams, URL, WeakSet, Map, Object, console, location: loc, NodeFilter: { SHOW_TEXT: 4 }, Event: class { constructor(t) { this.type = t; } },
    localStorage: { getItem: k => k in depo ? depo[k] : null, setItem: (k, v) => { depo[k] = v; } }, history: { replaceState: (a, b, u) => { loc.href = String(u); loc.search = new URL(u).search; } },
    MutationObserver: class { constructor(f) { this.f = f; } observe(x) { izlenen.push(x); bildir = (h, ek) => { for (let e = h; e; e = e.parentElement) if (izlenen.includes(e)) { this.f([{ target: h, addedNodes: ek }]); return; } }; } },
    document: { body, documentElement: {}, getElementById: k => id[k] || null, createTreeWalker: kok => { const l = []; gez(kok, n => l.push(n)); let i = 0; return { nextNode: () => l[i++] || null }; } },
    dispatchEvent: e => olay.push(e.type), eqAtifDil: d => atif.push(d) };
  c.window = c; vm.createContext(c); vm.runInContext(blok, c); return { c, body, id, depo, loc, atif, olay, D: c.eqDil };
}
const metin = b => { const l = []; gez(b, n => { if (!n.parentElement.closest('script,style,#citeDlg,#citeLink,#litRegionGroupSel')) l.push(n.data.replace(/\s+/g, ' ').trim()); }); return l.filter(Boolean); };

// 1) Öncelik ve varsayılan
let o = ac(); const TR = metin(o.body);
ok(o.D.d === 'tr' && o.c.document.documentElement.lang === undefined && TR.includes('🔍 Bölge Analizi'), 'varsayılan Türkçe; metinlere dokunulmaz');
ok(o.id.btnDil.textContent === 'EN' && !('eqliveDil' in o.depo), 'TR kipinde düğme EN gösterir; tercih kendiliğinden yazılmaz');
o = ac('?lang=en'); ok(o.D.d === 'en' && o.c.document.documentElement.lang === 'en' && !('eqliveDil' in o.depo) && o.atif[0] === 'en', '?lang=en İngilizce açar, kayıtlı tercihi değiştirmez');
ok(ac('', { eqliveDil: 'en' }).D.d === 'en', 'kayıtlı tercih hatırlanır');
ok(ac('?lang=tr', { eqliveDil: 'en' }).D.d === 'tr' && ac('?lang=en', { eqliveDil: 'tr' }).D.d === 'en', '?lang= kayıtlı tercihe baskın');
ok(ac('?lang=de').D.d === 'tr' && ac('?lang=de', { eqliveDil: 'en' }).D.d === 'en' && ac('', { eqliveDil: 'xx' }).D.d === 'tr', 'geçersiz dil yok sayılır');
ok(!/navigator\.language/.test(blok), 'tarayıcı diline bakılmaz');
ok(ac('?lang=en', {}, '#atif').atif.length === 0, '#atif bağlantısının kendi dili korunur');

// 2) Kapsam: çevrilmemiş sabit metin kalmasın
o = ac('?lang=en'); const EN = metin(o.body), OZEL = [/^🇹🇷 Türkiye$/, /Öncel( & (Wyss|Wilson))? \(?20\d\d/, /^\d{4} (Mürefte|Yenice|Adapazarı|Gediz|Elazığ|Pazarcık|Elbistan)$/, /^Çıvgın & Scordilis/, /^Türkçe \(TR\)$/, /^↗ KANDİLLİ$/, /^Türkçe$/, /ETH Zürich/, /^Haritada:/];
const DIS = new Set(Object.values(o.D.SOZLUK));
const kalan = EN.filter(t => /[çğıöşüÇĞİÖŞÜ]/.test(t) && !DIS.has(t) && !OZEL.some(r => r.test(t)));
ok(kalan.length === 0, 'EN kipinde çevrilmemiş Türkçe sabit metin yok (yeni metin eklendiyse SOZLUK\'e ekleyin)', kalan);
ok(EN.length === TR.length, 'metin düğümü sayısı değişmez');
const sayi = x => x.replace(/(\d)[.,](?=\d)/g, '$1').match(/\d+/g) || [];
const fark = Object.entries(o.D.SOZLUK).filter(([a, b]) => sayi(a).sort().join() !== sayi(b).sort().join());
ok(fark.length === 0, 'çevirilerdeki sayılar Türkçesiyle aynı', fark);
const kopya = [...blok.matchAll(/^    ("(?:[^"\\]|\\.)*"): /gm)].map(m => m[1]); ok(new Set(kopya).size === kopya.length && kopya.length > 450, 'sözlükte yinelenen anahtar yok', kopya.length);
ok(Object.entries(o.D.SOZLUK).every(([a, b]) => a.trim() === a && b.trim() === b && b), 'anahtar ve çevirilerde baş/son boşluk ya da boş metin yok');

// 3) Seçenek değerleri çeviriden etkilenmez
const deger = []; (function g(e) { e.children.forEach(x => { if (x.ad === 'option' && !('value' in x.oz)) deger.push(x.textContent); g(x); }); })(o.body);
ok(deger.length === 0, 'her <option> value taşır (metin çevrilince seçim değeri değişmez)', deger);

// 4) Düğme: geçiş, geri dönüş, adres, tercih
o = ac('?izle=1'); const b0 = metin(o.body); o.id.btnDil.dinle.click();
ok(o.D.d === 'en' && o.depo.eqliveDil === 'en' && o.loc.search === '?izle=1&lang=en' && o.D.ek() === '&lang=en' && o.id.btnDil.textContent === 'Türkçe', 'EN: tercih saklanır, adrese lang=en yazılır, öteki parametreler kalır');
o.id.btnDil.dinle.click();
ok(o.D.d === 'tr' && o.depo.eqliveDil === 'tr' && o.loc.search === '?izle=1' && o.D.ek() === '' && metin(o.body).join('|') === b0.join('|'), 'TR\'ye dönünce metinler birebir geri gelir, lang adresten çıkar');
ok(o.olay.length === 2 && o.atif.join() === 'en,tr', 'eqdil olayı ve atıf penceresi eşlenir');

// 5) Kodun sonradan yazdığı metinler
o = ac('?lang=en'); const kor = o.id.btnKorEdit;
kor.textContent = '✓ Düzenlemeyi Bitir'; ok(kor.textContent === '✓ Finish Editing', 'sabit düğmenin sözlükteki yeni durumu çevrilir');
kor.textContent = '✋ Sınırları Elle Düzenle'; o.D.sec('tr'); ok(kor.textContent === '✋ Sınırları Elle Düzenle', 'dil değişince kod metni Türkçeye döner');
o.D.sec('en'); o.id.btnRegionDecluster.textContent = '✅ GK74 AÇIK · 10 → 5 ana şok'; o.D.sec('tr'); o.D.sec('en');
ok(o.id.btnRegionDecluster.textContent === '✅ GK74 AÇIK · 10 → 5 ana şok', 'sözlükte olmayan dinamik metne dokunulmaz');

// 6) İzleme kartı ve bağlantılar
const izle = s.slice(s.indexOf('/* IZLEME-BASLA'), s.indexOf('/* IZLEME-BITIR */')), kart = izle.slice(izle.indexOf('function panelYaz()'), izle.indexOf('function stilEkle()'));
const disi = kart.replace(/dil\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, '').replace(/\/\/.*$/gm, '').match(/['`][^'`\n]*[çğıöşüÇĞİÖŞÜ][^'`\n]*['`]/g);
ok(!disi, 'izleme kartında dil() dışında Türkçe metin yok', disi);
ok(/addEventListener\('eqdil', \(\) => \{ if \(panel\) panelYaz\(\); \}\)/.test(izle), 'dil değişince izleme kartı yeniden yazılır');
ok(/window\.eqDil \? window\.eqDil\.ek\(\) : ''/.test(s), 'Vaka Kütüphanesi bağlantısı ?lang= parametresini korur');

// 7) Durum satırı (2. dilim): setStatus çağrılarındaki BÜTÜN metin parçaları çevrilir
o = ac('?lang=en'); const DU = o.D.durum;
function parcalar(kod, hepsi) {   // koddaki dize sabitleri; ${…} → 7, içindeki dizeler ayrıca
  const l = []; let i = 0;
  const kod2 = son => { let d = 0; for (; i < kod.length; i++) { const c = kod[i];
    if (c === '/' && kod[i + 1] === '/') { while (i < kod.length && kod[i] !== '\n') i++; continue; }
    if (c === "'" || c === '"') { let t = ''; for (i++; kod[i] !== c; i++) { if (kod[i] === '\\') i++; t += kod[i]; } l.push(t); }
    else if (c === '`') { let t = ''; for (i++; kod[i] !== '`'; i++) { if (kod[i] === '\\') { i++; t += kod[i]; } else if (kod[i] === '$' && kod[i + 1] === '{') { i += 2; kod2('}'); t += '7'; } else t += kod[i]; } l.push(t); }
    else if ('({['.includes(c)) d++; else if (')}]'.includes(c)) { if (!d && c === son) return; d--; } } };
  if (hepsi) { kod2(); return { l, n: 1 }; }
  const re = /(?<!function )\bsetStatus\(/g; let m, n = 0; while ((m = re.exec(kod))) { i = m.index + m[0].length; kod2(')'); n++; }
  return { l, n };
}
const { l: DP, n: DN } = parcalar(s), TRK = /[çğıöşüÇĞİÖŞÜ]|\b(nokta|deprem|olay|katman|veri|parça|bölge|önce|yok|hata)\b/;
const OZ = t => t.replace(/Öncel|Zürich|Türkiye|"Yeniden dene"/g, ''), 
  // Değişkenle kurulan iletiler tek başına sınanamaz; tam hâlleri aşağıdaki ORNEK listesindedir
  AYRIK = new Set(['hatası', 'genis', 'dar', 'başarısız oldu', 'yeniden üretilen ', ', 7 olay', 'Bölge sorgusu 7 (7)7', 'Bölgede 7 deprem (7, canlı) — bbox ilk 7 (7) gösteriliyor 77',
    'Daha önce başlatılan bir bölge sorgusu (7) 7; ekrandaki sonuç daha yeni bir sorguya ait, etkilenmedi.']);
const kalanD = [...new Set(DP)].filter(t => !AYRIK.has(t) && TRK.test(OZ(DU(t)))).map(t => [t, DU(t)]);
ok(DN > 150 && kalanD.length === 0, `durum satırı: ${DN} çağrının bütün metinleri çevrilir (eksikse DURUM'a ekleyin)`, kalanD);
const ORNEK = [
  ['216 deprem · GitHub/EMSC · 90g · Güncellendi: 18:31 UTC', '216 earthquakes · GitHub/EMSC · 90 d · Updated: 18:31 UTC'],
  ['419 deprem · EMSC (doğrudan) · 1g', '419 earthquakes · EMSC (direct) · 1 d'], ['40 deprem · GitHub/AFAD · 1 hafta', '40 earthquakes · GitHub/AFAD · 1 week'], ['9 deprem · USGS (doğrudan) · 1s', '9 earthquakes · USGS (direct) · 1 h'],
  ['Bölgede poligon (27/27 bbox içinde) deprem gösteriliyor (USGS, canlı)', 'Showing region earthquakes: in the polygon (27/27 in the bbox) (USGS, live)'],
  ['Bölgede daire (500/900 bbox içinde) deprem (EMSC, canlı) — bbox ilk 500 (en yeni) gösteriliyor · limiti artırabilirsiniz', 'Region earthquakes: in the circle (500/900 in the bbox) (EMSC, live) — showing the first 500 in the bbox (newest) · you can raise the limit'],
  ['GK74 uygulandı: 12.345 → 6.789 ana şok (45% artçı ayıklandı, 12 ms)', 'GK74 applied: 12,345 → 6,789 mainshocks (45% aftershocks removed, 12 ms)'],
  ['Fay izinden araştırma poligonu: L_birleşik = 55,3 km, W = 10 km, A = 1.234 km² (WGS84)', 'Research polygon from the fault trace: L_combined = 55.3 km, W = 10 km, A = 1,234 km² (WGS84)'],
  ['Bölge sorgusu hatası (EMSC): EMSC HTTP 503 — sorgu başarısız, boş katalog kabul edilmedi — ekrandaki sayılar ve Mc/b önceki sorguya ait (USGS, 2026-01-01 → 2026-02-01); güncel değil.', 'Region query error (EMSC): EMSC HTTP 503 — query failed; an empty catalogue was not accepted — the counts and Mc/b on screen belong to the previous query (USGS, 2026-01-01 → 2026-02-01); not up to date.'],
  ['Bölge sorgusu iptal edildi (USGS)', 'Region query cancelled (USGS)'],
  ['Daha önce başlatılan bir bölge sorgusu (EMSC) başarısız oldu; ekrandaki sonuç daha yeni bir sorguya ait, etkilenmedi.', 'An earlier region query (EMSC) failed; the result on screen belongs to a newer query and is not affected.'],
  ['Bölgede 90 deprem — USGS parçalı sorgu: 2 parça, 90 benzersiz olay, katalog 2020-01-01 → 2021-01-01 — 🔴 EKSİK İNDİRME (HTTP 500, 7 olay)', 'Region earthquakes: 90 — USGS chunked query: 2 chunks, 90 unique events, catalogue 2020-01-01 → 2021-01-01 — 🔴 INCOMPLETE DOWNLOAD (HTTP 500, 7 events)'],
  ['D5 yüklendi: kayıttaki iz ve parametrelerden yeniden üretildi; alan kayıt 1.234,567 km² · yeniden üretilen 1.234,5 km² (fark 0,067 km²)', 'D5 loaded: rebuilt from the recorded trace and parameters; area recorded 1,234.567 km² · rebuilt 1,234.5 km² (difference 0.067 km²)'],
  ['Araştırma Bölgesi: Öncel & Wyss (2000) — Zone 4 çizildi', 'Research Region: Öncel & Wyss (2000) — Zone 4 drawn'],
  ['a-Üretkenlik yüklenemedi: HTTP 404', 'a-Productivity could not be loaded: HTTP 404'], ['Auto zoom → Micro (R=10 km)', 'Auto zoom → Micro (R=10 km)'] ];
const yanlis = ORNEK.filter(([a, b]) => DU(a) !== b).map(([a, b]) => [DU(a), b]); ok(yanlis.length === 0, 'durum satırı: tam iletiler (değişkenler, sayı biçimi, ekler)', yanlis);
o.D.sec('tr'); ok(ORNEK.every(([a]) => DU(a) === a), 'Türkçe kipte ileti aynen kalır');
const ago = vm.runInNewContext(s.slice(s.indexOf('function agoDuration('), s.indexOf('// Kart: en büyük 5 deprem')) + ';agoDuration');
ok(ago(97200e3) === '1 gün 3 sa' && ago(97200e3, true) === '1 d 3 h' && ago(28680e3, true) === '7 h 58 min' && ago(65e3, true) === '1 min 5 s', 'son M4.5+ sayacı');
ok(/addEventListener\('eqdil', \(\) => \{ updateEqList\(\); updateLastCard\(\); if \(sonDurum\) setStatus\(\.\.\.sonDurum\); const ri = [^;]+; if \(ri && ri\.innerHTML\) kutuYaz\(\); \}\)/.test(s), 'dil değişince başlık, sayaç ve durum satırı yenilenir');

// 8) Bölge Analizi sonuç kutusu (3. dilim)
o = ac('?lang=en'); const KU = o.D.kutu;
const govdeAl = ad => { const i = s.indexOf('\nfunction ' + ad + '(') + 1; if (!i) throw new Error(ad + ' yok'); const satir = s.slice(i, s.indexOf('\n', i)); return satir.endsWith('}') ? satir : s.slice(i, s.indexOf('\n}', i) + 2); };
const sabit = ad => { const i = s.indexOf('const ' + ad + ' ='); return s.slice(i, s.indexOf(';\n', i) + 1); };
const kutuKod = ['renderRegionInfo', 'computeRegionStatsLine', 'usgsKaynakQcSatiri', 'regionBoundsLine', 'regionSourceLabel', 'dkKesmeMetni', 'dkDonemKesmeMetni', 'qcKapsamNotu', 'regionPolyDesc', 'regionCatalog'].map(govdeAl)
  .concat(s.slice(s.indexOf('function dkOzetSatiri('), s.indexOf('function parseEMSCText(')), ['QC_KAPSAM_NOTU', 'POIS_CI_AD', 'AREA_METHOD_AD'].map(sabit)).join('\n').replace(/^.*const esc = .*$/m, '');
const KP = parcalar(kutuKod, true).l, KSKIP = new Set(['hatası', 'genis', 'dar', 'belirlenemez', 'eksik', 'olasi_sabit', 'sifir_belirsiz', 'dusuk_kalite', 'olcum', 'tarihsel', '; tablo ']);
const TRK2 = /[çğıöşüÇĞİÖŞÜ]|\b(deprem|olay|katman|veri|bölge|yok|ham|elle|poligon|daire|pencere|kaynak|statik)\b/i;
const kalanK = [...new Set(KP)].filter(t => !KSKIP.has(t) && TRK2.test(OZ(KU(t)).replace(/bgrid=ham/g, ''))).map(t => [t, KU(t)]);
ok(KP.length > 80 && kalanK.length === 0, 'sonuç kutusu: kaynak koddaki bütün metinler çevrilir (eksikse KUTU\'ya ekleyin)', kalanK);
const KORNEK = [
  ['Kaynak: <b>USGS (canlı sorgu)</b><br>Pencere: seçilen tarihler (01 Oca 1976 00:00 – 01 Ara 2026 23:59 UTC)<br>Gösterilen: 24 Kas 1976 12:22 – 21 Tem 2018 06:15 UTC (27 deprem)<br>Bölge: 38.95,43.58 – 39.30,44.21 (poligon, 4 köşe — sınırlar kapsayan dikdörtgen)',
   'Source: <b>USGS (live query)</b><br>Window: selected dates (01 Jan 1976 00:00 – 01 Dec 2026 23:59 UTC)<br>Shown: 24 Nov 1976 12:22 – 21 Jul 2018 06:15 UTC (27 earthquakes)<br>Region: 38.95,43.58 – 39.30,44.21 (polygon, 4 vertices — bounds are the enclosing rectangle)'],
  ['📊 Analiz kataloğu: <b>GK74 bağımsız</b>, N = <b>1.372</b> (ham 5.838)', '📊 Analysis catalogue: <b>GK74 independent</b>, N = <b>1,372</b> (raw 5,838)'],
  ['Auto-Mc = <b>4.5</b> (Maximum Curvature) · b = <b>0.69 [0.36–1.15]</b> <span>(%95)</span> · N(M≥Mc) = 12 · Aktivite Yoğunluğu = <b>111.33</b>/10⁶km²/yıl [57.53–194.47, Poisson modeline dayalı %95 güven aralığı] · A = 2.117 km² <span>(WGS84 jeodezik (üyelik bölgesi))</span>',
   'Auto-Mc = <b>4.5</b> (Maximum Curvature) · b = <b>0.69 [0.36–1.15]</b> <span>(95%)</span> · N(M≥Mc) = 12 · Activity Density = <b>111.33</b>/10⁶ km²/yr [57.53–194.47, 95% confidence interval based on the Poisson model] · A = 2,117 km² <span>(WGS84 geodesic (membership region))</span>'],
  ["⚠ Az olay: N(M ≥ Mc) = 34 (< 50). b'nin %95 aralığı geniştir; b'yi bu aralıkla birlikte yorumlayın. Otomatik Mc de az olayda oynak olabilir; gösterilen b aralığı bu belirsizliği içermez.",
   '⚠ Few events: N(M ≥ Mc) = 34 (< 50). The 95% interval of b is wide; interpret b together with this interval. The automatic Mc can also be unstable with few events; the b interval shown does not include this uncertainty.'],
  ['USGS kaynak ağ: us %100 · tr %0.5 · olay türü: tümü earthquake', 'USGS source network: us 100% · tr 0.5% · event type: all earthquake'],
  ['Katalog M 2,0 değerinde kesilmiş görünüyor: histogram tepesinin (40/120 olay) altında keskin basamak — kaynak veri tabanı bu değerin altını (neredeyse) vermiyor. Altında yalnız 2 olay (%1,7) var.', 'The catalogue appears truncated at M 2.0: a sharp step below the histogram peak (40/120 events) — the source database returns (almost) nothing below this value. Only 2 events (1.7%) lie below it.'],
  ["⚠ Katalog dönemin bir bölümünde kesilmiş görünüyor: 2018–2022 (M 2,0), 2024–2025 (M 2,1); bu yıllarda bu değerin altında (neredeyse) olay yok. Kullanılan Mc (1,6) kesmenin üstünde değil; b ve oranlar yanlı olabilir. Mc'yi en az 2,2 olarak elle girin ya da tarih aralığını daraltın.",
   '⚠ The catalogue appears truncated in part of the period: 2018–2022 (M 2.0), 2024–2025 (M 2.1); in these years there are (almost) no events below this value. The Mc used (1.6) is not above the cut-off; b and rates may be biased. Enter an Mc of at least 2.2 manually or narrow the date range.'],
  ['🔴 Son sorgu tamamlanamadı (EMSC: hata — EMSC HTTP 503 — sorgu başarısız, boş katalog kabul edilmedi; 21:05 UTC). Aşağıdaki sayılar ve Mc/b önceki sorguya aittir (USGS, pencere 2026-01-01 → 2026-02-01) — güncel değil.', '🔴 The last query could not be completed (EMSC: error — EMSC HTTP 503 — query failed; an empty catalogue was not accepted; 21:05 UTC). The counts and Mc/b below belong to the previous query (USGS, window 2026-01-01 → 2026-02-01) — not up to date.'] ];
const kYanlis = KORNEK.filter(([a, b]) => KU(a) !== b).map(([a, b]) => [KU(a), b]); ok(kYanlis.length === 0, 'sonuç kutusu: tam satırlar (tarih, sayı, yüzde biçimi)', kYanlis);
const yalnizSayi = x => (x.replace(/<[^>]*>/g, '').match(/\d+/g) || []).join(' ');
ok(KORNEK.every(([a]) => yalnizSayi(KU(a)) === yalnizSayi(a)), 'sonuç kutusu: çeviri hiçbir sayıyı değiştirmez, sırasını bozmaz');
const etiket = x => (x.match(/<[^>]*>/g) || []).join(''); ok(KORNEK.every(([a]) => etiket(KU(a)) === etiket(a)), 'sonuç kutusu: HTML etiketleri korunur');
o.D.sec('tr'); ok(KORNEK.every(([a]) => KU(a) === a), 'sonuç kutusu: Türkçe kipte aynen kalır');
ok((s.match(/eqDil\.kutu\(/g) || []).length === 1 && /function kutuYaz\(\)/.test(s), 'çeviri yalnız gösterim noktasında (poster ve CSV metinleri etkilenmez)');

// 9) Vaka kutusu ve kütüphanesi (4. dilim)
const PD = path.join(__dirname, '..', 'presets'), ALAN = ['baslik', 'bilgi', 'aciklama', 'kaynak'], ISR = ['metin', 'ayrinti', 'kaynak'];
const say2 = x => sayi(String(x).replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, m => ' ' + (1 + 'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(m) / 3) + ' ')).join().split(',').sort().join();
JSON.parse(fs.readFileSync(path.join(PD, 'index.json'), 'utf8')).vakalar.forEach(ad => {
  const v = JSON.parse(fs.readFileSync(path.join(PD, ad + '.json'), 'utf8'))._vaka, cift = [];
  ALAN.forEach(a => v[a] && cift.push([a, v[a], v[a + '_en']])); (v.isaretler || []).forEach((i, n) => ISR.forEach(a => i[a] && (a !== 'kaynak' || i.kaynak_en) && cift.push([`isaret ${n} ${a}`, i[a], i[a + '_en']])));
  const var_ = cift.filter(c => c[2]);
  ok(!var_.length || var_.length === cift.length, `vaka ${ad}: İngilizce metinler tam ya da hiç yok`, cift.filter(c => !c[2]).map(c => c[0]));
  const f = var_.filter(c => say2(c[1].replace(/(\d\d)\.(\d\d)\.(\d{4})/g, (m, g, a, y) => `${g} ${+a} ${y}`)) !== say2(c[2])); ok(!f.length, `vaka ${ad}: çevirideki sayılar aynı`, f);
  ok(var_.every(c => !/[ğışİĞŞ]|\b(ve|olay|fay|merkez|kaynak)\b/i.test(c[2].replace(/Çaldıran|Erciş|Sındırgı|Muğla/g, ''))), `vaka ${ad}: İngilizce metinde Türkçe parça yok`);
});
const vk = s.slice(s.indexOf('const vakaDil ='), s.indexOf("document.addEventListener('DOMContentLoaded', () => { if (window.eqPreset.P) vakaGoster"));
const vc = { window: { addEventListener() {}, eqDil: { d: 'en' } } }; vm.createContext(vc); const VM = vm.runInContext(vk.slice(0, vk.indexOf('let vakaLayer')) + ';({ vakaMetin, vakaBaslik })', vc);
ok(VM.vakaMetin({ bilgi: 'A', bilgi_en: 'B' }, 'bilgi') === 'B' && VM.vakaMetin({ bilgi: 'A', bilgi_en: '' }, 'bilgi') === 'A', 'İngilizcesi olmayan (ya da boş) alan Türkçe gösterilir');
ok(VM.vakaBaslik('x', { baslik: 'Van', baslik_en: 'Van (EN)', yil: 2011 }) === 'Van (EN) 2011' && VM.vakaBaslik('x', null) === 'x', 'başlık: yıl eklenir, vaka yoksa ad');
vc.window.eqDil.d = 'tr'; ok(VM.vakaMetin({ bilgi: 'A', bilgi_en: 'B' }, 'bilgi') === 'A', 'Türkçe kipte _en alanı kullanılmaz');
const vd = vk.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/vakaDil\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, '').match(/['`][^'`\n]*[çğıöşüÇĞİÖŞÜ][^'`\n]*['`]/g); ok(!vd, 'vaka kodunda vakaDil() dışında Türkçe metin yok', vd);
// 10) #274 — Reasenberg hesap sürerken katalog satırı: gerçek syncCatRow ve rbHesapta, sahte durum
{ const satir = (dil, S, kip = 'rb', tur = 'ind') => { const el = {}, evs = [1, 2, 3], c = { window: { __rbDyn: S && { ...S, lastSrc: S.lastSrc === 'bu' ? evs : S.lastSrc || null }, eqDil: { d: dil } }, regionEvents: evs, regionRect: {}, regionDeclusterOn: false, catMethod: kip, catKind: tur, gk74Keep: e => e,
      catLabel: () => 'Ham katalog', applyGk74Filter: e => e, document: { querySelectorAll: () => [], getElementById: k => el[k] || (el[k] = { style: {} }) } };
    vm.createContext(c); vm.runInContext(s.slice(s.indexOf('const vakaDil ='), s.indexOf('\n', s.indexOf('const vakaDil ='))) + '\n' + ['rbPartitionFor', 'rbHesapta', 'regionCatalog', 'syncCatRow'].map(govdeAl).join('\n') + '\nsyncCatRow();', c);
    return [el.catRowNote.innerHTML.split('<br>')[1] || '', el.catStRb.title].map(x => x.replace(/<[^>]*>/g, '')); };
  const TR = '⏳ Reasenberg hesaplanıyor; bitene kadar analizler ham katalogla.', EN = '⏳ Computing Reasenberg; analyses use the raw catalogue until it finishes.', ESKI = '⚠ Reasenberg sonucu yok: yukarıdaki 🧪 Reasenberg düğmesini açın. Şimdilik analizler ham katalogla.';
  ok(satir('tr', { on: true, busy: true })[0] === TR && satir('en', { on: true, busy: true })[0] === EN, '#274: hesap sürerken "hesaplanıyor" (TR / EN)', satir('en', { on: true, busy: true }));
  ok(satir('tr', { on: true, busy: false, lastSrc: 'eski' })[0] === TR, '#274: yeni katalog geldi, hesap birazdan başlayacak: yine "hesaplanıyor"');
  ok(satir('tr', { on: false, busy: false })[0] === ESKI && satir('tr', null)[0] === ESKI, '#274: Reasenberg kapalı: eski metin');
  ok(satir('tr', { on: true, busy: false, lastSrc: 'bu', partition: { ok: true, events: [] } })[0] === '', '#274: sonuç hazır: not yok');
const YOK = '⚠ Reasenberg sonucu üretilemedi; nedeni aşağıdaki Reasenberg raporunda. Şimdilik analizler ham katalogla.', NO = '⚠ No Reasenberg result; see the Reasenberg report below for the reason. Analyses use the raw catalogue for now.';
  const KAPI = { on: true, busy: false, lastSrc: 'bu', partition: null }, HATA = { on: true, busy: false, result: { error: 'x' } };
  ok([KAPI, HATA].every(S => satir('tr', S)[0] === YOK && satir('en', S)[0] === NO), '#274: kapı ya da hata: "üretilemedi" (TR / EN), "hesaplanıyor" takılı kalmaz', [satir('tr', KAPI), satir('en', HATA)]);
  ok(satir('tr', { ...HATA, busy: true })[0] === TR && satir('tr', { ...KAPI, lastSrc: 'eski' })[0] === TR, '#274: başarısız sonuçtan sonra yeniden hesap: yine "hesaplanıyor"');
  ok([[{ on: true, busy: true }, 'Reasenberg hesaplanıyor'], [KAPI, 'Reasenberg sonucu üretilemedi'], [{ on: true, busy: false, lastSrc: 'bu', partition: { ok: true, events: [] } }, 'Reasenberg sonucu hazır'], [{ on: false }, 'Reasenberg sonucu yok (yukarıdaki 🧪 Reasenberg düğmesi)']].every(([S, t]) => satir('tr', S)[1] === t), '#274: ipucu metni durumla birlikte değişir');
  ok(satir('tr', { on: true, busy: true }, 'rb', 'raw')[0] === '' && !/Reasenberg hesap/.test(satir('tr', { on: true, busy: true }, 'gk74')[0]), '#274: ham katalog ya da GK74 seçiliyken not çıkmaz'); }

// 11) #278 — Analiz kataloğu kutusu: durum satırları ve ipuçları iki dilde; düğmeler kutunun üstünde olduğu için "yukarıdaki"
{ const kutu = (dil, kip, S, gkAcik = false) => { const el = {}, evs = Array(1234).fill(0), c = { window: { __rbDyn: S && { ...S, lastSrc: evs }, eqDil: { d: dil }, addEventListener() {} }, regionEvents: evs, regionRect: {}, regionDeclusterOn: gkAcik, catMethod: kip, catKind: 'ind', gk74Keep: e => e, applyGk74Filter: e => e,
      document: { querySelectorAll: () => [], getElementById: k => el[k] || (el[k] = { style: {} }) } };
    vm.createContext(c); vm.runInContext([/const vakaDil =.*/, /const CAT_AD = \{[\s\S]*?\} \};/].map(r => s.match(r)[0]).join('\n') + '\n' + ['rbPartitionFor', 'rbHesapta', 'regionCatalog', 'catLabel', 'renderCatCompare', 'syncCatRow'].map(govdeAl).join('\n') + '\nwindow.renderCatCompare = () => { if (regionCatalog().method === "none") renderCatCompare(); }; syncCatRow();', c);
    return [el.catRowNote.innerHTML.replace('<br>', ' | '), (el.catCompare || {}).innerHTML || '', el.catStGk.title, el.catStRb.title].map(x => x.replace(/<[^>]*>/g, '')); };
  const HAZIR = { on: true, partition: { ok: true, events: [], ind: [], dep: [] } }, bek = (ad, g, b) => ok(JSON.stringify(g) === JSON.stringify(b), '#278: ' + ad, g);
  bek('TR GK74 kapalı', kutu('tr', 'gk74'), ['Uygulanan: Ham katalog, N = 1.234 / ham 1.234 | ⚠ GK74 kapalı: yukarıdaki GK74 düğmesini açın. Şimdilik analizler ham katalogla.', 'Karşılaştırma için GK74 sonucu gerekli.', 'GK74 kapalı (yukarıdaki GK74 düğmesi)', 'Reasenberg sonucu yok (yukarıdaki 🧪 Reasenberg düğmesi)']);
  bek('EN GK74 kapalı', kutu('en', 'gk74'), ['Applied: raw catalogue, N = 1,234 / raw 1,234 | ⚠ GK74 is off: turn on the GK74 button above. Analyses use the raw catalogue for now.', 'Comparison needs a GK74 result.', 'GK74 is off (GK74 button above)', 'No Reasenberg result (🧪 Reasenberg button above)']);
  bek('TR Reasenberg kapalı', kutu('tr', 'rb').slice(0, 2), ['Uygulanan: Ham katalog, N = 1.234 / ham 1.234 | ⚠ Reasenberg sonucu yok: yukarıdaki 🧪 Reasenberg düğmesini açın. Şimdilik analizler ham katalogla.', 'Karşılaştırma için Reasenberg sonucu gerekli.']);
  bek('EN Reasenberg kapalı', kutu('en', 'rb').slice(0, 2), ['Applied: raw catalogue, N = 1,234 / raw 1,234 | ⚠ No Reasenberg result: turn on the 🧪 Reasenberg button above. Analyses use the raw catalogue for now.', 'Comparison needs a Reasenberg result.']);
  bek('TR GK74 kapalı, Reasenberg hazır', kutu('tr', 'gk74', HAZIR)[0].split(' | ')[1], "⚠ GK74 kapalı. Reasenberg sonucu hazır: Reasenberg'e geç ya da GK74 düğmesini açın. Şimdilik analizler ham katalogla.");
  bek('EN GK74 kapalı, Reasenberg hazır', kutu('en', 'gk74', HAZIR)[0].split(' | ')[1], '⚠ GK74 is off. Reasenberg result ready: switch to Reasenberg or turn on the GK74 button. Analyses use the raw catalogue for now.');
  bek('EN hazır ipuçları', kutu('en', 'gk74', HAZIR, true).slice(2), ['GK74 result ready', 'Reasenberg result ready']);
  const cv = fs.readFileSync(path.join(__dirname, '..', 'lab', 'reasenberg-pyodide', 'cat_view.mjs'), 'utf8');
  ok(/ing \? `Visibility: needs a \$\{yontem\} result\.` : `Görünürlük: \$\{yontem\} sonucu gerekli\.`/.test(cv), '#278: görünürlük satırı iki dilde');
  ok(s.indexOf('id="btnRegionRb"') < s.indexOf('id="regionCatRow"') && s.indexOf('id="btnRegionDecluster"') < s.indexOf('id="regionCatRow"') && !/aşağıdaki 🧪/.test(s), '#278: iki düğme de kutunun üstünde; "aşağıdaki 🧪" kalmadı');
  ok(/addEventListener\('eqdil', \(\) => syncCatRow\(\)\)/.test(s), '#278: dil değişince kutu yeniden yazılır'); }

console.log(`\n${pass} geçti, ${fail} başarısız`); process.exit(fail ? 1 : 0);
