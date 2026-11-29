// Poster motoru Aşama 2 — uçtan uca tarayıcı testi (CI dışı, elle; 2026-11-29). Posterin metin alanlarına HİÇBİR şey yazılmaz;
// metinler sitenin motor entegrasyonundan gelir. Her bölge için: (1) ana şok seçilmedi → TR/EN poster; (2) aday listesinden ilk olay
// seçildi → TR poster. Yazar/kurum boş bırakılır (yer tutucu basılmamalı). Panel uyarı kutusu ve ayrıntılı yorum alanı okunur.
// Çıktı: <SP>/a2_<bölge>_<senaryo>_<dil>.png ve stdout JSON.
// Ortam: LB = leaflet klasörü (npm pack); depo kökü http://localhost:8772'de sunulur.
// Kullanım: LB=/tmp/lb node scripts/tarayici/poster_olgular.js [ad ...]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); const LB = process.env.LB;
const ROOT = path.join(__dirname, '..', '..'), SP = process.env.SP, SONUC = {};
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
    await p.evaluate(ad => { const e = document.getElementById('posterRegion'); if (e) e.value = ad; ['posterAuthor', 'posterAffil'].forEach(k => { const x = document.getElementById(k); if (x) x.value = ''; }); }, ADLAR[nm]);
    const durum = () => p.evaluate(async () => { await posterYorumGoster(true);
      return { secim: posterMsKey || '(yok)', kutu: ((document.querySelector('#tmStatsB .btLeakBox') || {}).innerText || '').slice(0, 260), etiket: (document.querySelector('#tmSvgB .btLeakLbl') || {}).textContent || null,
        yorum: (document.getElementById('posterYorum').textContent || '').slice(0, 1500) }; });
    const uret = async (sen, dil) => { await p.evaluate(d => { const e = document.getElementById('posterLang'); e.value = d; e.dispatchEvent(new Event('change')); }, dil);
      const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 120000 }), p.evaluate(() => exportPosterAGU(1))]); await dl.saveAs(path.join(SP, `a2_${nm}_${sen}_${dil}.png`)); R['qc_' + sen + '_' + dil] = await p.evaluate(() => window.lastPosterQC || null); };
    const R = SONUC[nm] = {};
    R.secimsiz = await durum(); await uret('secimsiz', 'tr'); await uret('secimsiz', 'en');
    await p.evaluate(() => { posterMsFill(); const el = document.getElementById('posterMsSel'); el.value = el.options[1].value; posterMsChange(); }); await p.waitForTimeout(2500);
    R.secili = await durum(); R.secili.adaylar = await p.evaluate(() => [...document.getElementById('posterMsSel').options].map(o => o.textContent).slice(0, 4)); await uret('secili', 'tr');
    R.hatalar = errs;
    await ctx.close(); }
  console.log(JSON.stringify(SONUC, null, 1)); await b.close(); })();
