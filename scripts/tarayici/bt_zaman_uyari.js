// Tarayıcı testi (CI dışı, elle): Zamansal Pencere Uyarısı (2026-11-29).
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
  for (const a of ['mean', 'end', 'mean']) {
    await p.evaluate(a => { const el = document.getElementById('bAnchorSel'); el.value = a; onBAnchorChange(); }, a); await p.waitForTimeout(2500);
    const r = await p.evaluate(() => ({ anchor: bTimeAnchor, regionN: regionEvents.length, msWin: lastBts && lastBts.msWin ? { m: lastBts.msWin.m, tMS: new Date(lastBts.msWin.tMS).toISOString(), leak: lastBts.msWin.leak } : null,
      hatch: document.querySelectorAll('#tmSvgB rect.btLeak').length, label: (document.querySelector('#tmSvgB .btLeakLbl') || {}).textContent || null,
      box: (document.querySelector('#tmStatsB .btLeakBox') || {}).innerText || null, url: location.search }));
    out[a + '_' + Object.keys(out).length] = r;
    const el = await p.$('#tmSvgB'); const bx = await el.boundingBox(); const sb = await (await p.$('#tmStatsB')).boundingBox();
    await p.screenshot({ path: `${SP}/leak_${a}_${Object.keys(out).length}.png`, clip: { x: bx.x - 4, y: bx.y - 4, width: Math.max(bx.width, sb.width) + 8, height: Math.min(sb.y + sb.height - bx.y + 8, 900) } });
  }
  await p.evaluate(() => { const el = document.getElementById('bAnchorSel'); el.value = 'mean'; onBAnchorChange(); }); await p.waitForTimeout(2500);
  await (await p.$('#tmStatsB .btLeakBox')).screenshot({ path: SP + '/leak_kutu.png' });
  // nedensel bağlantısı
  await p.evaluate(() => btUseCausal()); await p.waitForTimeout(2000);
  out.baglanti = await p.evaluate(() => ({ anchor: bTimeAnchor, sel: document.getElementById('bAnchorSel').value, url: location.search }));
  out.hatalar = errs.filter(e => !/Failed to load|ERR_|net::|seismicportal/.test(e));
  console.log(JSON.stringify(out, null, 1)); await b.close(); })();
