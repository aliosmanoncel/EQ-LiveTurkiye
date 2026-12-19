// P30 küresel yol (2026-12-19, Rapor 13) için ağsız koşum: index.html'den P30 + KURESEL-P30 blokları vm içinde,
// sahte DOM ve sahte fetch ile çalıştırılır. Kullanım: node p30_kuresel_kosum.js <index.html> <senaryo.json>
// Senaryo: { noktalar: [[lat, lon], ...], trKatalog: {...}, comcat: {count, features} | "red" | {saklaSayim: true, ...} }
// Çıktı (stdout JSON): [{ html, urls }] — her nokta için panel içeriği ve yapılan ağ istekleri.
const fs = require('fs'), vm = require('vm');
const s = fs.readFileSync(process.argv[2], 'utf8'), sen = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const a = s.indexOf('/* P30-BASLA'); let b = s.indexOf('/* KURESEL-P30-BITIR */'); if (b < 0) b = s.indexOf('/* P30-BITIR */');
const urls = [];
const yanit = d => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(d))) });
function fetchSahte(u) {
  urls.push(String(u));
  if (/eq_annual_tr\.json/.test(u)) return yanit(sen.trKatalog);
  if (/earthquake\.usgs\.gov/.test(u)) {
    if (sen.comcat === 'red') return Promise.reject(new Error('ağ yok'));
    if (/\/count\?/.test(u)) return yanit({ count: sen.comcat.count, maxAllowed: 20000 });
    return yanit({ type: 'FeatureCollection', features: sen.comcat.features });
  }
  return Promise.reject(new Error('beklenmeyen istek ' + u));
}
const el = () => ({ style: {}, innerHTML: '', lang: '', id: '', children: [], appendChild(c) { this.children.push(c); return c; },
  querySelector(q) { if (q === '#lpP30') return this.children.find(c => c.id === 'lpP30') || null; return null; }, querySelectorAll() { return []; } });
const sheet = el();
const document = { documentElement: { lang: 'tr' }, getElementById: id => id === 'lpSheet' ? sheet : null,
  createElement: () => el(), addEventListener() {} };
const ctx = { Math, Date, Map, Number, JSON, Promise, console, String, Array, Object, Error, isFinite, setTimeout, clearTimeout,
  AbortController, fetch: fetchSahte, document };
ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
vm.runInContext(s.slice(a, b), ctx);
const bekle = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const out = [];
  for (const [lat, lon] of sen.noktalar) {
    const n0 = urls.length; ctx.window.eqP30.goster(lat, lon);
    for (let i = 0; i < 100; i++) { await bekle(5); const k = sheet.querySelector('#lpP30'); if (k && !/hesaplanıyor/.test(k.innerHTML)) break; }
    out.push({ html: sheet.querySelector('#lpP30').innerHTML, urls: urls.slice(n0) });
  }
  process.stdout.write(JSON.stringify(out));
})();
