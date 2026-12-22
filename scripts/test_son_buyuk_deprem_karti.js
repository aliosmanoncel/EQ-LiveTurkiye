// Son büyük deprem kartı (2026-12-22): konum, hap biçimi, küçült / kapat / geri aç, mobil şerit.
// Kullanım (depo kökünde): node scripts/test_son_buyuk_deprem_karti.js [index.html]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('ok  ', m); } else { fail++; console.log('FAIL', m); } };

// 1) CSS: merkezde değil, sağ altta; hap biçimi; mobilde tam genişlik alt şerit; lpOpen gizler
const css = src.slice(src.indexOf('/* ── SON BÜYÜK DEPREM KARTI'), src.indexOf('/* Yakınım (konum) düğmesi'));
const kural = css.match(/#lastCard\{[^}]*\}/)[0];
ok(!/left:50%|translateX\(-50%\)|top:120px/.test(kural), 'kart artık ekranın üst ortasında değil');
ok(/right:10px/.test(kural) && /bottom:72px/.test(kural), 'masaüstünde sağ alt köşe (Legend ile aynı taban çizgisi)');
ok(/border-radius:999px/.test(kural) && /white-space:nowrap/.test(kural), 'tek satırlık hap biçimi');
ok(/body\.mobileDock #lastCard\{top:auto;bottom:118px;left:8px;right:8px;max-width:none/.test(src), 'mobilde alt bara yakın tam genişlik şerit');
ok(/body\.lpOpen #lastCard,body\.lpOpen #lcRestore\{display:none !important\}/.test(src), 'Yakınımdaki depremler paneli açıkken kart ve ⏱ gizli');
ok(/#lastCard\.lc-kucuk \.lc-place/.test(css), 'küçük durumda yer adı gizli');
// ⏱ geri aç: harita üstünde sabit konumlu değil, alttaki durum çubuğunun ilk öğesi (şehir etiketleriyle çakışmaz)
const rbKural = css.match(/#lcRestore\{[^}]*\}/)[0];
ok(!/position:fixed|right:|bottom:/.test(rbKural), '⏱ harita üstünde sabit konumlu değil');
ok(!/body\.mobileDock #lcRestore/.test(src), 'mobilde ⏱ için ayrı harita konumu yok');
ok(/<div class="sbar sbar-stats">\s*<button type="button" id="lcRestore"/.test(src), '⏱ durum çubuğunun ilk öğesi');
ok((src.match(/id="lcRestore"/g) || []).length === 1, '⏱ tek kez tanımlı');

// 2) HTML: küçült, kapat ve geri aç düğmeleri
for (const id of ['lcMin', 'lcClose', 'lcRestore', 'lcPrev', 'lcNext', 'lcBody', 'lcTimer']) ok(src.includes(`id="${id}"`), `#${id} var`);

// 3) Durum makinesi: acik → kucuk → acik → kapali → (⏱) acik; tarayıcı belleği yoksa oturum içinde tutulur
const a = src.indexOf("// Kart durumu (2026-12-22)"), b = src.indexOf('(function initLastCardNav()', a);
function dom() {
  const el = {}; const mk = id => (el[id] = { id, style: {}, dataset: {}, title: '', textContent: '', _cls: new Set(), _l: {},
    classList: { toggle(c, on) { on ? el[id]._cls.add(c) : el[id]._cls.delete(c); }, contains(c) { return el[id]._cls.has(c); } },
    setAttribute(k, v) { this[k] = v; }, addEventListener(t, f) { this._l[t] = f; } });
  ['lastCard', 'lcRestore', 'lcMin', 'lcClose'].forEach(mk);
  return { el, document: { getElementById: id => el[id] || null } };
}
function kur(depo) {
  const d = dom(); const ctx = { document: d.document, console, localStorage: depo };
  vm.createContext(ctx); vm.runInContext(src.slice(a, b) + '\nthis.API={lcDurum,lcUygula,lcDurumYaz};', ctx); return { ctx, el: d.el };
}
const bellek = {}; const ls = { getItem: k => (k in bellek ? bellek[k] : null), setItem: (k, v) => { bellek[k] = String(v); } };
let { ctx, el } = kur(ls); const A = ctx.API;
A.lcUygula(); ok(!el.lastCard._cls.has('lc-acik') && el.lcRestore.style.display === 'none', 'veri gelmeden kart ve ⏱ görünmez');
el.lastCard.dataset.veri = '1'; A.lcUygula();
ok(el.lastCard._cls.has('lc-acik') && A.lcDurum() === 'acik', 'varsayılan: açık hap');
A.lcDurumYaz('kucuk'); ok(el.lastCard._cls.has('lc-kucuk') && !el.lastCard._cls.has('lc-acik') && el.lcMin.textContent === '+' && el.lcMin.title === 'Genişlet', 'küçült: yalnız Mw ve süre, düğme "+"');
A.lcDurumYaz('acik'); ok(el.lastCard._cls.has('lc-acik') && el.lcMin.textContent === '–', 'genişlet: tekrar açık');
A.lcDurumYaz('kapali'); ok(!el.lastCard._cls.has('lc-acik') && !el.lastCard._cls.has('lc-kucuk') && el.lcRestore.style.display === 'block', 'kapat: kart gizli, durum çubuğunda ⏱');
ok(bellek.eqliveLastCard === 'kapali', 'durum tarayıcıda saklanır');
({ ctx, el } = kur(ls)); el.lastCard.dataset.veri = '1'; ctx.API.lcUygula(); ok(el.lcRestore.style.display === 'block', 'sayfa yenilenince kapalı kalır');
ctx.API.lcDurumYaz('acik'); ok(el.lastCard._cls.has('lc-acik') && el.lcRestore.style.display === 'none', '⏱ ile geri açılır');
bellek.eqliveLastCard = 'bozuk'; ({ ctx, el } = kur(ls)); ok(ctx.API.lcDurum() === 'acik', 'geçersiz kayıt → açık');
const yasak = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
({ ctx, el } = kur(yasak)); el.lastCard.dataset.veri = '1'; ctx.API.lcDurumYaz('kucuk'); ok(ctx.API.lcDurum() === 'kucuk' && el.lastCard._cls.has('lc-kucuk'), 'tarayıcı belleği kapalıyken durum oturum içinde tutulur');

// 4) updateStats artık satır içi display:block yazmıyor; veri bayrağı ve lcUygula kullanılıyor
const us = src.slice(src.indexOf('function updateStats('), src.indexOf('function setStatus('));
ok(!/card\.style\.display = 'block'/.test(us) && /card\.dataset\.veri = '1'; lcUygula\(\);/.test(us), 'updateStats kart durumunu korur');
console.log(`\n${pass} geçti, ${fail} başarısız`); process.exit(fail ? 1 : 0);
