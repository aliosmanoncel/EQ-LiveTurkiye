// Görüntü tabanlı baskı PDF'i — regresyon (CI dışı, elle; 2026-11-30). Sürümler KOK/ref (origin/main) ve KOK/F (bu dal) :PORT'tan sunulur.
// Gerçek dosyalar indirilir; PDF'ler scripts/tarayici/poster_pdf_denetim.py ile denetlenir (qpdf, pdfinfo, pdfimages; PDF içindeki görüntü
// 8K PNG ile piksel düzeyinde karşılaştırılır). Her çıktı ayrı sayfada üretilir.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const LB = process.env.LB, SP = process.env.SP, PORT = +(process.env.PORT || 8786);
let tohum = 9; const rnd = () => (tohum = (tohum * 1664525 + 1013904223) >>> 0) / 4294967296;
const EV = Array.from({ length: 1200 }, (_, i) => ({ id: 'U' + i, src: 'USGS', time: new Date(Date.UTC(2010, 0, 1) + i * 8.64e7 * 4).toISOString(), lat: 33.62 + rnd() * 0.41, lon: -118.71 + rnd() * 0.7, dep: 5 + rnd() * 10, mag: 1.5 + (-Math.log(rnd() + 1e-9)) / 2.3, mtype: 'ml', place: '5 km NW of Malibu, CA' }));
async function sayfa(b, s) {
  const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 }, serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js' })); await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css' }));
  await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js' })); await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet/.test(u.href), r => r.abort());
  const p = await ctx.newPage(), errs = [], uyari = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => { uyari.push(d.message()); d.dismiss(); });
  await p.goto(`http://localhost:${PORT}/${s}/index.html`); await p.waitForFunction(() => typeof map !== 'undefined' && map && typeof fetchRegionEvents === 'function'); await p.waitForTimeout(2000);
  await p.evaluate(ev => { events = ev.map(e => ({ ...e, time: new Date(e.time) })); historicalMode = true; histSelWindow = { start: new Date('1900-01-01T00:00:00Z'), end: new Date('2026-12-31T00:00:00Z'), contiguous: true };
    regionIsCircle = false; regionIsPolygon = false; const bnd = L.latLngBounds([33.61, -118.72], [34.04, -118.0]); regionRect = L.rectangle(bnd).addTo(map); return fetchRegionEvents(bnd); }, EV);
  await p.evaluate(() => { if (!showTimeMag) toggleTimeMag(); }); await p.waitForFunction(() => lastTmEvList.length > 0 && window.lastBenioff, null, { timeout: 90000 }); await p.waitForTimeout(1000);
  await p.evaluate(() => { const l = document.getElementById('posterLang'); if (l) l.value = 'tr'; });
  return { ctx, p, errs, uyari };
}
async function cikti(b, s, ad, bicim, ayar) {
  const { ctx, p, errs, uyari } = await sayfa(b, s);
  await p.evaluate(a => { const e = document.getElementById('posterBaski'); if (!e) return; e.value = a.k; if (a.w) document.getElementById('posterBaskiW').value = a.w; if (a.h) document.getElementById('posterBaskiH').value = a.h; }, ayar);
  const t0 = Date.now(); let dosya = null, ad_indirilen = null;
  if (bicim === 'pdf' && ayar.k === 'yok') { await p.evaluate(() => exportPosterAGU(4, null, 'pdf')); await p.waitForTimeout(1500); }
  else { const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 300000 }), p.evaluate(bc => exportPosterAGU(4, null, bc), bicim)]);
    ad_indirilen = dl.suggestedFilename(); dosya = path.join(SP, ad + (bicim === 'pdf' ? '.pdf' : '.png')); await dl.saveAs(dosya); }
  const r = { dosya, ad_indirilen, sure_sn: (Date.now() - t0) / 1000, uyari: uyari.slice(), hata: errs.slice() }; await ctx.close(); console.log(ad, 'tamam', r.sure_sn, 's'); return r;
}
(async () => { const b = await chromium.launch(), OUT = {};
  OUT.ref_png_agu = await cikti(b, 'ref', 'ref_png_agu', 'png', { k: 'agu' });
  OUT.F_png_agu = await cikti(b, 'F', 'F_png_agu', 'png', { k: 'agu' });
  OUT.F_pdf_agu = await cikti(b, 'F', 'F_pdf_agu', 'pdf', { k: 'agu' });
  OUT.F_pdf_ssa = await cikti(b, 'F', 'F_pdf_ssa', 'pdf', { k: 'ssa' });
  OUT.F_pdf_ozel = await cikti(b, 'F', 'F_pdf_ozel', 'pdf', { k: 'ozel', w: 150, h: 100 });
  OUT.F_pdf_yok = await cikti(b, 'F', 'F_pdf_yok', 'pdf', { k: 'yok' });
  fs.writeFileSync(path.join(SP, 'poster_pdf_rapor.json'), JSON.stringify(OUT, null, 1)); await b.close(); })();
