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
console.log(`\n${pass} geçti, ${fail} başarısız`); process.exit(fail ? 1 : 0);
