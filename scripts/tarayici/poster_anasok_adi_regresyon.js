// Poster başlığında ana şokun yer adı — regresyon (CI dışı, elle; 2026-11-30). KOK/ref (origin/main) ve KOK/F (bu dal) :PORT'tan sunulur.
// (1) posterAnaSokAdi birim durumları (yalnız F); (2) gerçek EMSC/ISC Adıyaman katalogu (ana şok M7,8, 2023-02-06, place "CENTRAL TURKEY")
// ile TR ve EN poster: başlık ve Giriş'teki yer adı; hesaplar ref ile aynı; (3) "Bölge adı" elle girilmişken de Türkçe ad (tablo her zaman yüklenir).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const LB = process.env.LB, SP = process.env.SP, PORT = +(process.env.PORT || 8788), ROOT = path.join(__dirname, '..', '..');
const iso = t => (/[zZ]$|[+-]\d\d:?\d\d$/.test(t) ? t : t.replace(' ', 'T') + 'Z');
const ADI = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/fixtures/gk74_ctx_adiyaman_catalog.json'), 'utf8')).events.map(e => ({ ...e, time: iso(e.time) }));
async function sayfa(b, s) { const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 }, serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js' })); await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css' }));
  await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js' })); await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet/.test(u.href), r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(`http://localhost:${PORT}/${s}/index.html`);
  await p.waitForFunction(() => typeof map !== 'undefined' && map && typeof fetchRegionEvents === 'function'); await p.waitForTimeout(2000);
  const la = ADI.map(e => e.lat), lo = ADI.map(e => e.lon), bb = [Math.min(...la), Math.max(...la), Math.min(...lo), Math.max(...lo)];
  await p.evaluate(({ ev, bb }) => { events = ev.map(e => ({ ...e, time: new Date(e.time) })); historicalMode = true; liveEvents = []; histSelWindow = { start: new Date('1900-01-01T00:00:00Z'), end: new Date('2026-12-31T00:00:00Z'), contiguous: true };
    regionIsCircle = false; regionIsPolygon = false; const bnd = L.latLngBounds([bb[0] - 0.01, bb[2] - 0.01], [bb[1] + 0.01, bb[3] + 0.01]); regionRect = L.rectangle(bnd).addTo(map); return fetchRegionEvents(bnd); }, { ev: ADI, bb });
  await p.evaluate(() => { if (!showTimeMag) toggleTimeMag(); }); await p.waitForFunction(() => document.querySelector('#tmSvg circle') && window.lastBenioff, null, { timeout: 90000 }); await p.waitForTimeout(1200);
  return { ctx, p, errs }; }
async function poster(p, dil, bolge, ad) { await p.evaluate(({ dil, bolge }) => { document.getElementById('posterLang').value = dil; document.getElementById('posterRegion').value = bolge || ''; }, { dil, bolge });
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 180000 }), p.evaluate(() => exportPosterAGU(1, null))]); if (ad) await dl.saveAs(path.join(SP, ad + '.png'));
  return p.evaluate(() => { const hsh = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(16) + ':' + s.length; };
    return { baslik: window.__posterBaslik || null, hesap: { ser: hsh(JSON.stringify((lastBts.ser || lastBts.series).map(q => [q.t, q.b]))), gr: JSON.stringify(lastGrSimple), ben: lastBenioff.total, mt: hsh(document.getElementById('tmSvg').innerHTML) } }; }); }
(async () => { const b = await chromium.launch(), OUT = {};
  for (const s of ['ref', 'F']) { const { ctx, p, errs } = await sayfa(b, s); const R = OUT[s] = {};
    if (s === 'F') R.birim = await p.evaluate(async () => { await pbFeYukle(); const C = ['CENTRAL TURKEY', 'SOUTHERN GREECE', 'EASTERN TURKEY', '5 km SW of Manhattan Beach, CA', '12.3 km NNE of Ridgecrest, CA', 'Malatya (Pütürge)', 'Pazarcık, Kahramanmaraş', 'Elbistan (Kahramanmaraş)', '', 'SOME UNLISTED REGION'];
      return C.map(c => [c, posterAnaSokAdi(c, false), posterAnaSokAdi(c, true)]); });
    R.tr = await poster(p, 'tr', '', s + '_tr'); R.en = await poster(p, 'en', '', s + '_en'); R.tr_bolge_elle = await poster(p, 'tr', 'Adıyaman–Malatya');
    R.hata = errs; await ctx.close(); console.log(s, 'tamam'); }
  fs.writeFileSync(path.join(SP, 'poster_anasok_adi_rapor.json'), JSON.stringify(OUT, null, 1)); await b.close(); })();
