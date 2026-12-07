// Derinlik–zaman prototipi — tarayıcı testi (CI dışı, elle; 2026-11-29). index.html ve data/ DEĞİŞMEZ (salt okunur).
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
    histSelWindow = { start: new Date('1900-01-01T00:00:00Z'), end: new Date('2026-11-28T00:00:00Z'), contiguous: true };
    regionIsCircle = false; regionIsPolygon = false; const bnd = L.latLngBounds([bb[0] - 0.01, bb[2] - 0.01], [bb[1] + 0.01, bb[3] + 0.01]); regionRect = L.rectangle(bnd).addTo(map); return fetchRegionEvents(bnd); }, { ev, bb });
  await fr.evaluate(() => { if (!showTimeMag) toggleTimeMag(); }); await fr.waitForFunction(() => document.querySelector('#tmSvg circle'), null, { timeout: 60000 }); await fr.waitForTimeout(1500); }
const mt = fr => fr.evaluate(() => ({ svg: document.getElementById('tmSvg').innerHTML, nokta: document.querySelectorAll('#tmSvg circle[onclick^="tmSelectPoint"]').length, stats: (document.getElementById('tmStats') || {}).innerText || '', n: lastTmEvList.length }));
(async () => { const b = await chromium.launch(), OUT = {};
  for (const [k, B] of Object.entries(BOLGE)) { const ev = B.ev().map(e => ({ ...e, time: iso(e.time) })), R = OUT[k] = { ad: B.ad, kaynakOlay: ev.length };
    // (1) Referans
    { const ctx = await ortam(b, { width: 1400, height: 1000 }), p = await ctx.newPage(); await p.goto('http://localhost:8772/index.html'); await yukle(p.mainFrame(), ev); R.referans = await mt(p.mainFrame()); await ctx.close(); }
    // (2) Prototip (masaüstü + mobil)
    for (const [tur, vp, dsf] of [['masaustu', { width: 1400, height: 1000 }, 1], ['tamekran', { width: 1600, height: 1000 }, 1], ['mobil', { width: 390, height: 844 }, 2]]) {
      const ctx = await ortam(b, vp, dsf), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
      await p.goto('http://localhost:8772/lab/derinlik-zaman/prototip.html'); const fr = await (async () => { for (let i = 0; i < 50; i++) { const f = p.frames().find(f => /index\.html/.test(f.url())); if (f) return f; await p.waitForTimeout(200); } })();
      fr.page().on('pageerror', e => errs.push(e.message)); await yukle(fr, ev);
      if (tur === 'tamekran') { await fr.evaluate(() => { const b = [...document.querySelectorAll('button, span, a')].find(x => /Tam ekran/.test(x.textContent || '')); if (b) b.click(); }); await p.waitForTimeout(2500); }
      await p.waitForFunction(() => window.__derinlik || /hata/.test(document.getElementById('durum').textContent), null, { timeout: 60000 });
      { const du = await p.evaluate(() => document.getElementById('durum').textContent); if (/hata/.test(du)) throw new Error(`${k}/${tur}: ${du}`); } await p.waitForTimeout(800);
      const r = await p.evaluate(() => window.__derinlik), m = await mt(fr);
      if (tur === 'masaustu') {
        R.prototip = r; R.mtAyni = m.svg === R.referans.svg && m.nokta === R.referans.nokta && m.stats === R.referans.stats && m.n === R.referans.n;
        // Seçim: derinlik noktası → sitenin seçimi; M–t noktası → derinlik halkası
        R.secim = await fr.evaluate(() => { const d = document.querySelector('#derinlikSvg [data-t]'); d.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          const a = document.getElementById('tmSelected').innerText; const c = document.querySelectorAll('#tmSvg circle[onclick^="tmSelectPoint"]')[5]; c.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          return { derinliktenMtYazisi: a, mttenHalka: document.querySelectorAll('#derinlikSec circle').length, mtSonra: document.getElementById('tmSvg').innerHTML.length }; });
        R.secim.mtSecimdenSonraAyni = (await mt(fr)).svg === R.referans.svg;
      } else R[tur] = { n: r.n, ayniOlaylar: r.ayniOlaylar, histogramSagda: r.histogramSagda, mtAyni: m.nokta === R.referans.nokta && m.n === R.referans.n };
      // Ekran görüntüsü: M–t + derinlik paneli
      const kutu = await fr.evaluate(() => { const a = document.getElementById('tmSvg').getBoundingClientRect(), z = document.getElementById('derinlikPanel').getBoundingClientRect(); return { x: Math.min(a.x, z.x), y: a.y, w: Math.max(a.right, z.right) - Math.min(a.x, z.x), h: z.bottom - a.y }; });
      await fr.evaluate(() => document.getElementById('tmSvg').scrollIntoView()); await p.waitForTimeout(300);
      const kutu2 = await fr.evaluate(() => { const a = document.getElementById('tmSvg').getBoundingClientRect(), z = document.getElementById('derinlikPanel').getBoundingClientRect(); return { x: Math.min(a.x, z.x), y: a.y, w: Math.max(a.right, z.right) - Math.min(a.x, z.x), h: z.bottom - a.y }; });
      const off = await (await fr.frameElement()).boundingBox(), vpH = vp.height;
      await p.screenshot({ path: path.join(SP, `derinlik_${k}_${tur}.png`), clip: { x: Math.max(0, off.x + kutu2.x - 4), y: Math.max(0, off.y + kutu2.y - 4), width: Math.min(vp.width, kutu2.w + 8), height: Math.min(vpH - Math.max(0, off.y + kutu2.y - 4), kutu2.h + 8) } });
      R['hatalar_' + tur] = errs; await ctx.close(); }
    console.log(k, 'tamam'); }
  for (const R of Object.values(OUT)) { delete R.referans.svg; }
  fs.writeFileSync(path.join(SP, 'derinlik_rapor.json'), JSON.stringify(OUT, null, 1)); await b.close(); })();
