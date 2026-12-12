// Poster motoru — olgu çıkarıcı (CI dışı, elle; 2026-11-29). Fikstür bölgelerini sitede açar ve sitenin KENDİ posterOlgular()
// fonksiyonunu (Aşama 2, index.html) çağırır; hiçbir değer yeniden hesaplanmaz. Ana şok yalnız seçici (posterMsSel) üzerinden seçilir.
// Ortam: LB = leaflet klasörü (npm pack); depo kökü http://localhost:8772'de sunulur.
// Kullanım: LB=/tmp/lb node scripts/tarayici/poster_olgular.js [ad ...]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); const LB = process.env.LB;
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(ROOT, 'analysis', '2026-11-29_poster_motoru', 'olgular');
const ADLAR = { adiyaman: 'Adıyaman', izmit_dogu: 'İzmit-doğu', van_bati: 'Van-batı', saimbeyli: 'Saimbeyli' };
const secim = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(ADLAR);
(async () => { const b = await chromium.launch();
  for (const nm of secim) {
    const fx = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'fixtures', `gk74_ctx_${nm}_catalog.json`), 'utf8'));
    const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 }, serviceWorkers: 'block' }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js', contentType: 'application/javascript' }));
    await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css', contentType: 'text/css' }));
    await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js', contentType: 'application/javascript' }));
    await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet/.test(u.href), r => r.abort());
    await p.goto('http://localhost:8772/index.html', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof events !== 'undefined' && typeof map !== 'undefined' && map && typeof fetchRegionEvents === 'function', null, { timeout: 90000 }); await p.waitForTimeout(4000);
    const ev = fx.events, la = ev.map(e => e.lat), lo = ev.map(e => e.lon);
    const bb = [Math.min(...la), Math.max(...la), Math.min(...lo), Math.max(...lo)].map(v => +v.toFixed(2));
    await p.evaluate(({ ev, bb }) => { events = ev.map(e => ({ ...e, time: new Date(e.time.endsWith('Z') ? e.time : e.time + 'Z') })); historicalMode = true; liveEvents = [];
      histSelWindow = { start: new Date('1998-01-01T00:00:00Z'), end: new Date('2026-11-28T00:00:00Z'), contiguous: true };
      regionIsCircle = false; regionIsPolygon = false; const bnd = L.latLngBounds([bb[0], bb[2]], [bb[1], bb[3]]); regionRect = L.rectangle(bnd).addTo(map); return fetchRegionEvents(bnd); }, { ev, bb });
    await p.evaluate(() => { if (!showTimeMag) toggleTimeMag(); });
    await p.waitForFunction(() => typeof lastBts !== 'undefined' && lastBts && lastGrSimple, null, { timeout: 60000 }); await p.waitForTimeout(1500);
    // 2026-11-29 Aşama 2: olgular sitenin KENDİ posterOlgular() fonksiyonundan (index.html). İki senaryo:
    //   <bölge>.json         — ana şok seçilmedi (bölgesel, betimleyici)
    //   <bölge>_anasok.json  — kullanıcı ana şok seçti (aday listesinin ilki = en büyük olay; seçimi test betiği yapar)
    await p.evaluate(ad => { const e = document.getElementById('posterRegion'); if (e) e.value = ad; }, ADLAR[nm]);
    const oku = () => p.evaluate(() => posterOlgular());
    const o = await oku();
    await p.evaluate(() => { posterMsFill(); const el = document.getElementById('posterMsSel'); el.value = el.options[1].value; posterMsChange(); });
    await p.waitForTimeout(2500);
    const oA = await oku(); oA.katalog.fikstur = `scripts/fixtures/gk74_ctx_${nm}_catalog.json`; oA.katalog.sha256 = fx.source_sha256;
    fs.writeFileSync(path.join(OUT, nm + '_anasok.json'), JSON.stringify(oA, null, 1));
    console.log(nm, 'ana şok seçildi:', oA.anaSok && oA.anaSok.m, oA.anaSok && oA.anaSok.t, 'once', JSON.stringify(oA.once && { n: oA.once.nPencere, sig: oA.once.anlamli, nOlay: oA.once.nOlayMc }));
    o.bolge.kimlik = nm; o.katalog.fikstur = `scripts/fixtures/gk74_ctx_${nm}_catalog.json`; o.katalog.sha256 = fx.source_sha256; o.hatalar = errs;
    fs.writeFileSync(path.join(OUT, nm + '.json'), JSON.stringify(o, null, 1));
    console.log(nm, 'N', o.katalog.N, 'Mc', o.mc.deger, 'anaSok(seçimsiz)', o.anaSok, 'ref', o.refOlay && o.refOlay.m, 'tasma', o.tasma && o.tasma.n, 'dönem', JSON.stringify(o.donemler), 'hata', errs.length);
    await ctx.close(); }
  await b.close(); })();
