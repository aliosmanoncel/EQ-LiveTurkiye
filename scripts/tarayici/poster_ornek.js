// [AŞAMA 1 — yerini scripts/tarayici/poster_a2.js aldı] Poster motoru — örnek poster üretimi (CI dışı, elle; 2026-11-29). Motor çıktısı (analysis/2026-11-29_poster_motoru/ornek/<bölge>_<dil>.json)
// posterin MEVCUT elle düzenlenebilir alanlarına (posterTitle, posterEvent, posterIntro, posterMessage, posterResults) yalnız bu test
// tarayıcısında yazılır ve AGU posteri TR / EN üretilir. index.html değişmez. Çıktı: <SP>/poster_<bölge>_<dil>.png
// Aşağıdaki açıklama olgu çıkarıcıdan devralınmıştır: Sitenin KENDİ hesaplarıyla (index.html, değiştirilmeden) fikstür
// bölgelerini işler ve poster metninin dayanacağı olguları JSON'a yazar. Hiçbir değer yeniden hesaplanmaz; yalnız okunur:
// regionEvents, lastGrSimple, lastBts (seri, msWin, taşma), posterMainshock(), bCiDiffSig(), catExportInfo().
// Ana şok öncesi/sonrası karşılaştırmaları posterdeki PRE / artçı tanımlarıyla aynıdır (exportPosterAGU).
// Ortam: LB = leaflet klasörü (npm pack); depo kökü http://localhost:8772'de sunulur.
// Kullanım: LB=/tmp/lb node scripts/tarayici/poster_olgular.js [ad ...]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); const LB = process.env.LB;
const ROOT = path.join(__dirname, '..', '..'), ORN = path.join(ROOT, 'analysis', '2026-11-29_poster_motoru', 'ornek'), SP = process.env.SP;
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
    for (const dil of ['tr', 'en']) {
      const F = JSON.parse(fs.readFileSync(path.join(ORN, `${nm}_${dil}.json`), 'utf8'));
      await p.evaluate(({ F, dil }) => { const set = (id, v) => { const e = document.getElementById(id); if (e) { e.value = v; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); } };
        ['posterTitle', 'posterEvent', 'posterIntro', 'posterMessage', 'posterResults'].forEach(k => set(k, F[k])); set('posterLang', dil); }, { F, dil });
      const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 120000 }), p.evaluate(() => exportPosterAGU(1))]);
      await dl.saveAs(path.join(SP, `poster_${nm}_${dil}.png`)); console.log(nm, dil, dl.suggestedFilename(), 'hata', errs.length);
    }
    await ctx.close(); }
  await b.close(); })();
