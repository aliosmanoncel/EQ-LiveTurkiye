// Elle çalıştırılan doğrulama (2026-12-13): yerel b (JS) değerlerini gerçek eq_annual_tr.json ile 83 noktada çıkarır; Python karşılaştırması rapordadır.
// Kullanım: depo kökünü http://localhost:8797 üzerinde sunun; /tmp/eq_annual_tr.json ve /tmp/fik105.json gerekir.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ serviceWorkers: 'block' }); const p = await ctx.newPage();
  await p.route('**/*', r => { const u = r.request().url();
    if (u.includes('raw.githubusercontent.com') && u.endsWith('/data/eq_annual_tr.json')) return r.fulfill({ path: '/tmp/eq_annual_tr.json', contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' } });
    if (u.startsWith('http://localhost:8797')) return r.continue();
    if (u.includes('unpkg.com/leaflet@1.9.4/dist/')) return r.fulfill({ path: '/tmp/lb/leaflet-1.9.4/dist/' + u.split('/dist/')[1] });
    return r.abort(); });
  await p.goto('http://localhost:8797/index.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(3000);
  const pts = JSON.parse(require('fs').readFileSync('/tmp/fik105.json')).durumlar.map(d => [d.lat, d.lon]);
  const out = await p.evaluate(async pts => { const P = window.eqP30, v = await P.yukle(), j = v.j;
    return pts.map(([la, lo]) => { const r = P.hesapla(v.olaylar, la, lo, v.bitis, j.mc_bolge, j.bounds, true, null); const y = P.yerelB(v.olaylar, r);
      return { la, lo, durum: r.durum, n: r.n, mc: r.mc, p30: r.p30, yb: y && { n: y.n, b: y.b, sigma: y.sigma, lo: y.ci && y.ci.lo, hi: y.ci && (Number.isFinite(y.ci.hi) ? y.ci.hi : null), ciM: y.ci && y.ci.ciM, pB: y.b ? P.pB(r, y.b) : null, turlar: y.turlar } }; }); }, pts);
  require('fs').writeFileSync('/tmp/yb_js.json', JSON.stringify(out)); await b.close(); console.log('nokta', out.length); })();
