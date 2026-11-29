// Tarayıcı testi (CI dışı, elle): Zamansal Pencere Uyarısı — AGU posteri (2026-11-29).
// Adıyaman fikstürü yüklenir, Time-Mag açılır, AGU posteri TR ve EN üretilir (indirme yakalanır); açıklamada turuncu tarama metni aranır.
// Senaryo: Adıyaman fikstürü (yalnız EMSC, ağ gerektirmez) tarihsel kip yoluyla bölgeye yüklenir → Time-Mag açılır →
// ortalama damga (uyarı kutusu + turuncu tarama) → nedensel damga (✓ notu, tarama yok) → ortalama → "nedensel" bağlantısı.
// Ortam: LB = leaflet@1.9.4 ve leaflet.heat@0.2.0 klasörü (npm pack), SP = çıktı klasörü; depo kökü http://localhost:8772'de sunulur.
// Kullanım: LB=/tmp/lb SP=/tmp/sp node scripts/tarayici/bt_zaman_uyari.js
const { chromium } = require('playwright'); const LB = process.env.LB, SP = process.env.SP, fs = require('fs'), path = require('path');
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'gk74_ctx_adiyaman_catalog.json'), 'utf8')).events.filter(e => e.src === 'EMSC');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 }, serviceWorkers: 'block' }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 160)); });
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js', contentType: 'application/javascript' }));
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css', contentType: 'text/css' }));
  await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js', contentType: 'application/javascript' }));
  await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet/.test(u.href), r => r.abort());
  await p.goto('http://localhost:8772/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof events !== 'undefined' && typeof map !== 'undefined' && map && typeof fetchRegionEvents === 'function', null, { timeout: 90000 }); await p.waitForTimeout(5000);
  await p.evaluate(fix => { events = fix.map(e => ({ ...e, time: new Date(e.time.endsWith('Z') ? e.time : e.time + 'Z') })); historicalMode = true; liveEvents = []; histSelWindow = { start: new Date('1998-01-01T00:00:00Z'), end: new Date('2026-11-28T00:00:00Z'), contiguous: true }; }, FIX);
  await p.evaluate(() => { const bnd = L.latLngBounds([36, 35.5], [39, 40]); regionIsCircle = false; regionIsPolygon = false; regionRect = L.rectangle(bnd).addTo(map); return fetchRegionEvents(bnd); });
  await p.evaluate(() => { if (!showTimeMag) toggleTimeMag(); });
  await p.waitForTimeout(4000);
  const out = {};
  await p.waitForFunction(() => typeof lastBts !== 'undefined' && lastBts && lastBts.msWin, null, { timeout: 60000 });
  out.leak = await p.evaluate(() => lastBts.msWin.leak);
  for (const lang of ['tr', 'en']) {
    await p.evaluate(l => { const e = document.getElementById('posterLang'); if (e) { e.value = l; e.dispatchEvent(new Event('change')); } }, lang);
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 120000 }), p.evaluate(() => exportPosterAGU(1))]);
    const fn = SP + '/poster_' + lang + '.png'; await dl.saveAs(fn); out['poster_' + lang] = dl.suggestedFilename();
  }
  out.hatalar = errs.filter(e => !/Failed to load|ERR_|net::|seismicportal/.test(e));
  console.log(JSON.stringify(out, null, 1)); await b.close(); })();
