// Zaman kapsamı prototipi — tarayıcı testi (CI dışı, elle; 2026-11-29). index.html ve data/ DEĞİŞMEZ (salt okunur). Seçilen dönem 1900–2026.
// Referans (site tek başına) ↔ prototip içindeki site: b(t) serisi, M–t SVG, istatistik, Benioff toplamı birebir aynı mı? Masaüstü / mobil / poster.
// Her bölge için: (1) REFERANS: site prototipsiz açılır, M–t (#tmSvg) ve istatistik metni (#tmStats) kaydedilir;
// (2) PROTOTİP: lab/derinlik-zaman/prototip.html sitenin çerçevesine panel ekler; M–t birebir aynı mı, aynı olaylar mı, seçim iki yönlü mü?
// (3) Masaüstü (1400 px) ve mobil (390 px, DSF 2) ekran görüntüleri. Ortam: LB (leaflet klasörü), SP (çıktı), depo :8772'de.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); const LB = process.env.LB, SP = process.env.SP, ROOT = path.join(__dirname, '..', '..');
const iso = t => (/[zZ]$|[+-]\d\d:?\d\d$/.test(t) ? t : t.replace(' ', 'T') + 'Z');
const BOLGE = {
  adiyaman: { ad: 'Adıyaman', ev: () => JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/fixtures/gk74_ctx_adiyaman_catalog.json'), 'utf8')).events },
  izmit_dogu: { ad: 'İzmit-doğu', ev: () => JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/fixtures/gk74_ctx_izmit_dogu_catalog.json'), 'utf8')).events },
  marmara: { ad: 'Marmara (EMSC ML ≥ 2,0)', ev: () => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/eq_marmara_catalog.json'), 'utf8')).events } };
async function ortam(b, vp, dsf) { const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: dsf || 1, serviceWorkers: 'block' });
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js', contentType: 'application/javascript' }));
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css', contentType: 'text/css' }));
  await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js', contentType: 'application/javascript' }));
  await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet/.test(u.href), r => r.abort()); return ctx; }
async function yukle(fr, ev) {   // fikstürü sitenin tarihsel yoluyla bölgeye yükler ve Time-Mag'i açar (poster_olgular.js ile aynı yöntem)
  await fr.waitForFunction(() => typeof events !== 'undefined' && typeof map !== 'undefined' && map && typeof fetchRegionEvents === 'function', null, { timeout: 90000 }); await fr.waitForTimeout(3000);
  const la = ev.map(e => e.lat), lo = ev.map(e => e.lon), bb = [Math.min(...la), Math.max(...la), Math.min(...lo), Math.max(...lo)];
  await fr.evaluate(({ ev, bb }) => { events = ev.map(e => ({ ...e, time: new Date(e.time) })); historicalMode = true; liveEvents = [];
    histSelWindow = { start: new Date('1900-01-01T00:00:00Z'), end: new Date('2026-12-31T00:00:00Z'), contiguous: true };
    regionIsCircle = false; regionIsPolygon = false; const bnd = L.latLngBounds([bb[0] - 0.01, bb[2] - 0.01], [bb[1] + 0.01, bb[3] + 0.01]); regionRect = L.rectangle(bnd).addTo(map); return fetchRegionEvents(bnd); }, { ev, bb });
  await fr.evaluate(() => { if (!showTimeMag) toggleTimeMag(); }); await fr.waitForFunction(() => document.querySelector('#tmSvg circle'), null, { timeout: 60000 }); await fr.waitForTimeout(1500); }
const oku = fr => fr.evaluate(() => ({ ser: JSON.stringify((lastBts.ser || lastBts.series).map(q => [q.t, q.b, q.lo, q.hi, q.t0, q.t1])), mt: document.getElementById('tmSvg').innerHTML, stats: (document.getElementById('tmStats') || {}).innerText || '', ben: window.lastBenioff && window.lastBenioff.total, n: lastTmEvList.length }));
(async () => { const b = await chromium.launch(), OUT = {};
  for (const [k, B] of Object.entries(BOLGE)) { const ev = B.ev().map(e => ({ ...e, time: iso(e.time) })), R = OUT[k] = { ad: B.ad };
    { const ctx = await ortam(b, { width: 1400, height: 1000 }), p = await ctx.newPage(); await p.goto('http://localhost:8772/index.html'); await yukle(p.mainFrame(), ev); await p.waitForFunction(() => window.lastBenioff, null, { timeout: 30000 }); R.ref = await oku(p.mainFrame()); await ctx.close(); }
    for (const [tur, vp, dsf, q] of [['masaustu', { width: 1400, height: 1000 }, 1, ''], ['mobil', { width: 390, height: 844 }, 2, ''], ['poster', { width: 1900, height: 1200 }, 1, '?poster=1']]) {
      const ctx = await ortam(b, vp, dsf), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
      await p.goto('http://localhost:8772/lab/zaman-kapsam/prototip.html' + q); const fr = await (async () => { for (let i = 0; i < 50; i++) { const f = p.frames().find(f => /index\.html/.test(f.url())); if (f) return f; await p.waitForTimeout(200); } })();
      await yukle(fr, ev); await p.waitForFunction(() => window.__kapsam || /hata/.test(document.getElementById('durum').textContent), null, { timeout: 60000 });
      { const du = await p.evaluate(() => document.getElementById('durum').textContent); if (/hata/.test(du)) throw new Error(`${k}/${tur}: ${du}`); }
      const r = await p.evaluate(() => window.__kapsam), m = await oku(fr);
      R[tur] = { cakisma: r.cakisma, tasan: r.tasan, tasanL: r.tasanL, metin: r.metinSayisi, benAyni: r.benAyni, hesapAyni: m.ser === R.ref.ser && m.mt === R.ref.mt && m.stats === R.ref.stats && m.ben === R.ref.ben && m.n === R.ref.n, hata: errs };
      if (tur === 'masaustu') { const K = r.kapsam; R.kapsam = { katalog: [K.katalog.t0, K.katalog.t1, K.katalog.n], yogun: K.yogun, seyrek: K.seyrek, mt: K.mt, bt: K.bt, ben: K.ben, secim: K.secim }; R.bilgi = r.bilgi; }
      const bx = await (await p.$('#sekil')).boundingBox(), bi = await (await p.$('#bilgi')).boundingBox();
      await p.screenshot({ path: path.join(SP, `kapsam_${k}_${tur}.png`), clip: { x: 0, y: bx.y, width: vp.width, height: Math.min(bi.y + bi.height - bx.y + 4, 4000) }, fullPage: true });
      await ctx.close(); }
    console.log(k, 'tamam'); delete R.ref.ser; delete R.ref.mt; }
  fs.writeFileSync(path.join(SP, 'kapsam_rapor.json'), JSON.stringify(OUT, null, 1)); await b.close(); })();
