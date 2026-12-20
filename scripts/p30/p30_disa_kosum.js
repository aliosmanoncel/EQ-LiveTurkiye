// Rapor 14 F2 (2026-12-20): P30-DISA bloğu için ağsız koşum. index.html'den P30 → P30-DISA blokları ve computeBvalue vm'de,
// sahte fetch, localStorage ve eqDdRozet ile çalışır. Kullanım: node p30_disa_kosum.js <index.html> <senaryo.json>
const fs = require('fs'), vm = require('vm');
const s = fs.readFileSync(process.argv[2], 'utf8'), g = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const a = s.indexOf('/* P30-BASLA'), b = s.indexOf('/* P30-VATANDAS-BITIR */') > 0 ? s.indexOf('/* P30-VATANDAS-BITIR */') : s.indexOf('/* P30-DISA-BITIR */');
const fa = s.indexOf('function computeBvalue(mags, Mc, dm = 0.1) {'), fb = s.indexOf('\n}\n', fa) + 3;
const yan = d => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(d))) });
const depo = Object.assign({}, g.depo || {}), urls = [];
const ctx = { Math, Date, Map, Number, JSON, Promise, String, Array, Object, Error, console, setTimeout, clearTimeout, AbortController,
  localStorage: { getItem: k => (k in depo ? depo[k] : null), setItem: (k, v) => { depo[k] = String(v); } },
  eqDdRozet: { yukle: () => Promise.resolve(), turkiyeKara: (la, lo) => ({ durum: 'OK', kara: g.karaKesin ? (la === g.karaKesin[0] && lo === g.karaKesin[1]) : (la > 36 && la < 42 && lo > 26 && lo < 45) }) },
  fetch: u => { urls.push(u); if (/eq_annual_tr\.json/.test(u)) return yan(g.trKatalog);
    if (/count\?/.test(u)) return yan({ count: /minmagnitude/.test(u) ? g.cc.count : (g.cc.countTum ?? g.cc.count) });
    return yan({ features: g.cc.features }); } };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(s.slice(fa, fb) + '\nglobalThis.computeBvalue = computeBvalue;\n' + s.slice(a, b), ctx);
const D = ctx.eqP30Disa;
(async () => {
  const o = {};
  if (g.mod === 'model') {
    const m = await D.model(g.lat, g.lon, g.R, g.yuvarla, g.simdi);
    o.kat = m.kat; o.n = m.r.n; o.mc = m.r.mc; o.kaynak = m.kaynak; o.mb = m.mbBaskin; o.merkez = m.merkez;
    o.tr = D.tablo(m, 'tr', '2026-12-20'); o.en = D.tablo(m, 'en', '2026-12-20'); o.csv = D.csv(m, 'tr'); o.ad = D.dosyaAdi(m, 'png');
    o.sekil = D.sekilVerisi(m); o.duyar = m.duyar; o.depo = depo; o.urls = urls;
  }
  if (g.mod === 'ozet') {   // Rapor 14 F3: Vatandaş Özeti içeriği ve yazdırma HTML'i
    const m = await D.model(g.lat, g.lon, g.R, g.yuvarla, g.simdi), V = ctx.eqP30Vatandas;
    o.kat = m.kat; o.turkiye = m.turkiye; o.tr = V.icerik(m, 'tr'); o.en = V.icerik(m, 'en'); o.html = V.yazdirHtml(o.tr, 'tr'); o.depo = depo;
  }
  if (g.mod === 'duyar') { o.d = D.duyarlilik(g.m); }
  if (g.mod === 'jfif') { o.u = Array.from(D.jfifDpi(Uint8Array.from(g.u))); }
  process.stdout.write(JSON.stringify(o));
})();
