// Tarayıcı testi (CI dışı, elle): Reasenberg / GK74 / katalog / görünürlük durumu bağlantıda (2026-11-29).
// Senaryo A: bölge bağlantısı + rrb=1&rcat=rb-ind&rview=raw,ind,dep ile açılır → Reasenberg kendiliğinden çalışır, analiz kataloğu
//            Reasenberg Bağımsız, görünürlük kutuları işaretli. Senaryo B: aynı bölge, parametresiz → Reasenberg KAPALI, gk74-ind (varsayılan).
// Senaryo D: rgk=1&rcat=gk74-raw → GK74 açık, analiz kataloğu GK74 Ham; Reasenberg kapalı.
// Senaryo C: B'de GK74 + Reasenberg açılıp katalog/görünürlük seçilir → URL'ye rgk, rrb, rcat, rview yazılır; bölge temizlenince silinir.
// EMSC istekleri Adıyaman fikstürüyle (yalnız EMSC olayları; bbox ve zaman süzgeçli FDSN metin biçimi) yanıtlanır: ağ gerekmez.
// Ortam: LB = leaflet@1.9.4 ve leaflet.heat@0.2.0 klasörü (npm pack), SP = çıktı klasörü; depo kökü http://localhost:8772'de sunulur.
// Kullanım: LB=/tmp/lb SP=/tmp/sp node scripts/tarayici/rb_url_durum.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); const LB = process.env.LB, SP = process.env.SP;
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'gk74_ctx_adiyaman_catalog.json'), 'utf8')).events.filter(e => e.src === 'EMSC')
  .map(e => ({ ...e, t: Date.parse(e.time.endsWith('Z') ? e.time : e.time + 'Z') }));
const emsc = u => { const q = new URL(u).searchParams, g = k => q.get(k), num = (k, d) => g(k) !== null && g(k) !== '' ? +g(k) : d;
  const t0 = Date.parse(g('starttime') + (/Z$/.test(g('starttime')) ? '' : 'Z')), t1 = Date.parse(g('endtime') + (/Z$/.test(g('endtime')) ? '' : 'Z'));
  const ev = FIX.filter(e => e.t >= t0 && e.t < t1 && e.lat >= num('minlat', -90) && e.lat <= num('maxlat', 90) && e.lon >= num('minlon', -180) && e.lon <= num('maxlon', 180) && e.mag >= num('minmagnitude', -9));
  return '#EventID|Time|Latitude|Longitude|Depth/km|Author|Catalog|Contributor|ContributorID|MagType|Magnitude|MagAuthor|EventLocationName\n' +
    ev.map(e => [e.id, new Date(e.t).toISOString().replace('Z', ''), e.lat, e.lon, e.dep ?? 10, 'EMSC', 'EMSC-RTS', 'EMSC', e.id, e.mtype, e.mag, 'EMSC', e.place].join('|')).join('\n'); };
const BASE = 'http://localhost:8772/index.html?lat=37.5&lng=38&zoom=7&rminlat=35.900&rmaxlat=38.800&rminlon=37.000&rmaxlon=40.700&rlimit=20000&rorder=time&rfrom=1998-01-01&rto=2026-11-28';
(async () => { const b = await chromium.launch(); const out = {};
  const page = async url => { const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 }, serviceWorkers: 'block' }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push('pageerror: ' + e.message));
    await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js', contentType: 'application/javascript' }));
    await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css', contentType: 'text/css' }));
    await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js', contentType: 'application/javascript' }));
    await ctx.route(u => /seismicportal\.eu\/fdsnws\/event\/1\/query/.test(u.href) && /minlat=/.test(u.href), r => r.fulfill({ status: 200, contentType: 'text/plain', body: emsc(r.request().url()) }));
    await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet/.test(u.href) && !(/seismicportal/.test(u.href) && /minlat=/.test(u.href)), r => r.abort());
    await p.goto(url, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof regionEvents !== 'undefined' && regionEvents && regionEvents.length > 1000, null, { timeout: 120000 });
    return { p, ctx, errs }; };
  const st = p => p.evaluate(() => ({ N: regionEvents.length, rb: !!(window.__rbDyn && window.__rbDyn.on), rbSonuc: !!(window.__rbDyn && window.__rbDyn.result), gk: regionDeclusterOn,
    cat: catMethod + '-' + catKind, etiket: typeof catLabel === 'function' ? catLabel() : null, gorunur: window.__catView ? JSON.parse(JSON.stringify(window.__catView.V.on)) : null,
    ucKatalog: !!(document.getElementById('catCompare') && /Üç katalog \(Reasenberg\)/.test(document.getElementById('catCompare').innerText)),
    rbDugme: (document.getElementById('btnRegionRb') || {}).textContent, url: location.search.split('&').filter(s => /^(rgk|rrb|rcat|rview)=/.test(s)).join('&') }));
  // A — durumlu bağlantı
  { const { p, ctx, errs } = await page(BASE + '&rrb=1&rcat=rb-ind&rview=raw,ind,dep');
    await p.waitForFunction(() => window.__rbDyn && window.__rbDyn.result && !window.__rbDyn.busy, null, { timeout: 240000 });
    await p.waitForTimeout(1500); out.A_durumlu_baglanti = await st(p);
    out.A_satirGorunur = await p.evaluate(() => { const e = document.getElementById('regionCatRow'); return e ? getComputedStyle(e).display + ' / ' + (e.offsetParent !== null) : null; }); if (await p.isVisible('#regionCatRow')) await (await p.$('#regionCatRow')).screenshot({ path: SP + '/rb_url_A.png' });
    out.A_hatalar = errs; await ctx.close(); }
  // B — parametresiz (varsayılan)
  { const { p, ctx, errs } = await page(BASE); await p.waitForTimeout(3000); out.B_parametresiz = await st(p);
    // C — elle açılır, URL'ye yazılır
    await p.evaluate(() => toggleRegionDecluster()); await p.waitForTimeout(1500); out.C1_gk74 = (await st(p)).url;
    await p.evaluate(() => document.getElementById('btnRegionRb').click()); await p.waitForFunction(() => window.__rbDyn.result && !window.__rbDyn.busy, null, { timeout: 240000 }); out.C2_rb = (await st(p)).url;
    await p.evaluate(() => catPick('m', 'rb')); await p.evaluate(() => catPick('k', 'dep')); out.C3_katalog = (await st(p)).url;
    await p.evaluate(() => { const el = document.querySelector('#catView [data-cv="dep"]'); el.checked = true; el.dispatchEvent(new Event('change')); }); out.C4_gorunurluk = (await st(p)).url;
    await p.evaluate(() => regionDeselect()); await p.waitForTimeout(500); out.C5_temizlendi = await p.evaluate(() => location.search.split('&').filter(s => /^(rgk|rrb|rcat|rview|rminlat)=/.test(s)).join('&') || '(yok)');
    out.BC_hatalar = errs; await ctx.close(); }
  // D — GK74 ve Ham katalog bağlantıdan
  { const { p, ctx, errs } = await page(BASE + '&rgk=1&rcat=gk74-raw'); await p.waitForTimeout(3000); out.D_gk74_baglanti = await st(p);
    out.D_gk74_anaSok = await p.evaluate(() => ({ analizKatalogu: applyGk74Filter(regionEvents).length, gk74AnaSok: gk74Keep(regionEvents).length, onbellek: !!(gk74Cache && gk74Cache.src === regionEvents) })); out.D_hatalar = errs; await ctx.close(); }
  console.log(JSON.stringify(out, null, 1)); await b.close(); })();
