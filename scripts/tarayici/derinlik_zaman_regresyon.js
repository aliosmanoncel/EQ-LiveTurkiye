// Derinlik–zaman paneli (Konstantinou 2022, Şekil 2 tarzı) — regresyon testi (CI dışı, elle; 2026-11-29).
// Sürümler KOK/ref (origin/main) ve KOK/D (bu dal) :PORT'tan sunulur (diğer dosyalar depoya sembolik bağlantı).
// Ölçütler:
//  A) Panel KAPALI (varsayılan): hesaplar (b(t), istatistik, G-R, Benioff, n), M–t SVG ve harita işaretçi sayısı ref ile BİREBİR aynı; panel gizli ve boş.
//  B) Panel AÇIK: hesaplar ve M–t yine ref ile aynı (panel yalnız görsel).
//     • çizilen nokta sayısı = örneklemde derinliği bilinen olay; alt şerit çizgisi = örneklemde derinliği bilinmeyen olay
//     • derinliği bilinmeyen sayısı = listede bağımsız sayım (null/NaN); hiçbiri 0 km'de çizilmez
//     • örneklemdeki her M ≥ 5 olay panelde (olay zamanıyla eşleştirme)
//     • kalite biçimleri: ○ sayısı = örneklemde 'olasi_sabit', □ = 'belirlenemez', ◇ = 'sifir_belirsiz' (sitenin lastDerinlikSinif'inden bağımsız sayım)
//     • renk uçları: en büyük olay #f0f921, en küçük #b52f8c (alt ucu kırpılmış plasma; 2026-11-29 öncesi viridis #fde725 / #440154)
//     • yıl etiketleri M–t ile aynı x'te (ortak eksen); metin çakışması ve tuval dışı metin 0; sayfa hatası 0
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const LB = process.env.LB, SP = process.env.SP, ROOT = path.join(__dirname, '..', '..'), PORT = +(process.env.PORT || 8775);
const iso = t => (/[zZ]$|[+-]\d\d:?\d\d$/.test(t) ? t : t.replace(' ', 'T') + 'Z');
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')).events.map(e => ({ ...e, time: iso(e.time) }));
const ADI = J('scripts/fixtures/gk74_ctx_adiyaman_catalog.json');
const ADI_EKSIK = ADI.map((e, i) => (i % 150 === 7 ? { ...e, dep: null } : e));   // ~28 olay derinliksiz (yalnız test kopyası)
const FIX = { marmara: J('data/eq_marmara_catalog.json'), adiyaman: ADI, izmit_dogu: J('scripts/fixtures/gk74_ctx_izmit_dogu_catalog.json'), adiyaman_eksik: ADI_EKSIK };
const SURUM = ['ref', 'D'], VP = { masaustu: [{ width: 1400, height: 1000 }, 1], mobil: [{ width: 390, height: 844 }, 2] };
async function ortam(b, vp, dsf) { const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: dsf, serviceWorkers: 'block', timezoneId: 'Europe/Istanbul' });
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js', contentType: 'application/javascript' }));
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css', contentType: 'text/css' }));
  await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js', contentType: 'application/javascript' }));
  await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet/.test(u.href) && !/seismicportal/.test(u.href), r => r.abort()); return ctx; }
const hazir = fr => fr.waitForFunction(() => typeof events !== 'undefined' && typeof map !== 'undefined' && map && typeof fetchRegionEvents === 'function', null, { timeout: 90000 });
const HESAP = () => { const hsh = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(16) + ':' + s.length; };
  return { ser: hsh(JSON.stringify((lastBts.ser || lastBts.series).map(q => [q.t, q.b, q.lo, q.hi, q.t0, q.t1]))), stats: hsh((document.getElementById('tmStats') || {}).innerText || ''), ben: window.lastBenioff && lastBenioff.total,
    n: lastTmEvList.length, gr: JSON.stringify(lastGrSimple), mt: hsh(document.getElementById('tmSvg').innerHTML), harita: regionLayer ? regionLayer.getLayers().length : -1 }; };
const PANEL = () => { const svg = document.getElementById('tmSvgD'), wrap = document.getElementById('dtWrap'), L0 = lastTmEvList, mOf = e => e.mw ?? e.mag;
  if (!svg) return { yok: true };
  const isa = [...svg.querySelectorAll('[onclick*="tmSelectPoint"]')], serit = isa.filter(el => el.tagName === 'line'), nokta = isa.filter(el => el.tagName !== 'line');
  const orn = gorselOrneklem(L0), bilinmeyenListe = L0.filter(e => !Number.isFinite(e.dep)).length, ornBil = orn.filter(e => Number.isFinite(e.dep)), ornYok = orn.length - ornBil.length;
  const S = (typeof lastDerinlikSinif !== 'undefined' && lastDerinlikSinif && lastDerinlikSinif.evs === regionEvents && historicalMode) ? lastDerinlikSinif : null, sf = e => S && S.map.get(e) ? S.map.get(e).sinif : null;
  const bekle = k => ornBil.filter(e => sf(e) === k).length, derinEsik = window.lastDepthTime ? window.lastDepthTime.dBot : Infinity, sig = e => e.dep <= derinEsik;
  const say = sel => nokta.filter(sel).length;
  const halka = say(el => el.tagName === 'circle' && el.getAttribute('fill') === 'none'), kare = say(el => el.tagName === 'rect'), elmas = say(el => el.tagName === 'path' && el.getAttribute('fill') === 'none');
  const zSet = new Set(isa.map(el => +(el.getAttribute('onclick').match(/tmSelectPoint\((-?\d+)/) || [])[1]));
  const m5Eksik = orn.filter(e => mOf(e) >= 5).filter(e => !zSet.has(e.time.getTime())).length;
  const renkOf = e => { const el = isa.find(x => x.getAttribute('onclick').startsWith('tmSelectPoint(' + e.time.getTime() + ',')); return el ? (el.getAttribute('fill') !== 'none' ? el.getAttribute('fill') : el.getAttribute('stroke')) : null; };
  const srt = orn.slice().sort((a, b) => mOf(a) - mOf(b)), enK = srt[0], enB = srt[srt.length - 1];
  // eksen hizası: ortak yıl etiketleri
  const yx = s => Object.fromEntries([...document.querySelectorAll(s + ' text')].filter(t => +t.getAttribute('y') > 150 && /\d{4}/.test(t.textContent.trim())).map(t => [t.textContent.trim(), +t.getAttribute('x')]));
  const A = yx('#tmSvg'), B = yx('#tmSvgD'), ortak = Object.keys(A).filter(k => k in B), hizaFark = ortak.length ? Math.max(...ortak.map(k => Math.abs(A[k] - B[k]))) : null;
  // metin çakışması / taşma (viewBox koordinatında)
  const sr = svg.getBoundingClientRect(), kz = 660 / sr.width, tb = [...svg.querySelectorAll('text')].filter(t => t.textContent.trim() && !t.getAttribute('transform')).map(t => { const r = t.getBoundingClientRect(); return { x: (r.left - sr.left) * kz, y: (r.top - sr.top) * kz, w: r.width * kz, h: r.height * kz, s: t.textContent }; });
  let cak = 0; for (let i = 0; i < tb.length; i++) for (let j = i + 1; j < tb.length; j++) { const a = tb[i], b = tb[j]; if (a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5) cak++; }
  const tas = tb.filter(r => r.x < -0.5 || r.x + r.w > 660.5 || r.y < -0.5 || r.y + r.h > 232.5).length;
  return { gizli: wrap.style.display === 'none', bos: !svg.innerHTML, nokta: nokta.length, ornBil: ornBil.length, serit: serit.length, ornYok, bilinmeyen: window.lastDepthTime ? window.lastDepthTime.bilinmeyen : null, bilinmeyenListe,
    halka, beklenenHalka: bekle('olasi_sabit'), kare, beklenenKare: bekle('belirlenemez'), elmas, beklenenElmas: bekle('sifir_belirsiz'), kalite: !!S, m5Eksik, renkUclari: [renkOf(enK), renkOf(enB)], hizaFark, ortakYil: ortak.length, cak, tas, not: document.getElementById('dtNote').innerText }; };
async function yukleTarihsel(fr, ev) { const la = ev.map(e => e.lat), lo = ev.map(e => e.lon), bb = [Math.min(...la), Math.max(...la), Math.min(...lo), Math.max(...lo)];
  await fr.evaluate(({ ev, bb }) => { events = ev.map(e => ({ ...e, time: new Date(e.time) })); historicalMode = true; liveEvents = [];
    histSelWindow = { start: new Date('1900-01-01T00:00:00Z'), end: new Date('2026-12-31T00:00:00Z'), contiguous: true };
    regionIsCircle = false; regionIsPolygon = false; const bnd = L.latLngBounds([bb[0] - 0.01, bb[2] - 0.01], [bb[1] + 0.01, bb[3] + 0.01]); regionRect = L.rectangle(bnd).addTo(map); return fetchRegionEvents(bnd); }, { ev, bb });
  await fr.evaluate(() => { if (!showTimeMag) toggleTimeMag(); }); await fr.waitForFunction(n => document.querySelector('#tmSvg circle') && lastTmEvList.length === n && window.lastBenioff, ev.length, { timeout: 90000 }); await fr.waitForTimeout(1500); }
const EV = ADI.filter(e => Date.parse(e.time) >= Date.parse('1998-01-01T00:00:00Z')); EV.forEach((e, i) => { e.eid = 'E' + i; });
const satir = e => `${e.eid}|${new Date(Date.parse(e.time)).toISOString().replace(/\.000Z$/, 'Z')}|${e.lat}|${e.lon}|${e.dep ?? ''}|EMSC|EMSC|EMSC|1|ml|${e.mw ?? e.mag}|EMSC|${e.place || 'CENTRAL TURKEY'}`;
async function yukleCanli(ctx, fr) { await ctx.route(/seismicportal\.eu/, r => { const q = new URL(r.request().url()).searchParams, t0 = Date.parse(q.get('starttime') + 'Z'), t1 = Date.parse(q.get('endtime') + 'Z');
    r.fulfill({ status: 200, contentType: 'text/plain', body: '#EventID|Time|Latitude|Longitude|Depth/km|Author|Catalog|Contributor|ContributorID|MagType|Magnitude|MagAuthor|EventLocationName\n' + EV.filter(e => { const t = Date.parse(e.time); return t >= t0 && t <= t1; }).map(satir).join('\n') }); });
  await fr.evaluate(async () => { historicalMode = false; regionSource = 'emsc'; const set = (id, v) => { const el = document.getElementById(id); if (el.type === 'checkbox') el.checked = v; else el.value = v; };
    set('regionDateFrom', '2000-01-01'); set('regionDateTo', '2026-11-28'); set('regionMagMin', '2.5'); set('regionLimit', '20000'); set('regionChunked', false);
    if (regionRect) { map.removeLayer(regionRect); regionRect = null; } regionIsCircle = false; regionIsPolygon = false;
    const bnd = L.latLngBounds([35.94, 37.05], [38.761, 40.63]); regionRect = L.rectangle(bnd).addTo(map); await fetchRegionEvents(bnd); if (!showTimeMag) toggleTimeMag(); });
  await fr.waitForFunction(() => document.querySelector('#tmSvg circle') && lastTmEvList.length === regionEvents.length && window.lastBenioff, null, { timeout: 90000 }); await fr.waitForTimeout(1500); }
async function kos(b, s, sen, v) { const [vp, dsf] = VP[v], ctx = await ortam(b, vp, dsf), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/${s}/index.html`); const fr = p.mainFrame(); await hazir(fr); await fr.waitForTimeout(2500);
  if (sen === 'canli') await yukleCanli(ctx, fr); else await yukleTarihsel(fr, FIX[sen]);
  const R = { kapali: { hesap: await fr.evaluate(HESAP) } };
  if (s === 'D') { R.kapali.panel = await fr.evaluate(PANEL);
    await fr.evaluate(() => { document.getElementById('dtOn').checked = true; dtChange(); }); await fr.waitForTimeout(800);
    R.acik = { hesap: await fr.evaluate(HESAP), panel: await fr.evaluate(PANEL) };
    if (['marmara', 'adiyaman', 'canli', 'adiyaman_eksik'].includes(sen) && (v === 'masaustu' || sen === 'adiyaman')) { const K = await fr.evaluate(() => { const a = document.getElementById('tmSvg').getBoundingClientRect(), d = document.getElementById('dtNote').getBoundingClientRect(), sx = window.scrollX, sy = window.scrollY; return { x: a.left + sx, y: a.top + sy, w: a.width, h: d.bottom - a.top }; });
      await p.screenshot({ path: path.join(SP, `dz_${sen}_${v}.png`), clip: { x: Math.max(0, K.x - 8), y: Math.max(0, K.y - 6), width: Math.min(vp.width, K.w + 16), height: K.h + 12 }, fullPage: true }); } }
  R.hata = errs; await ctx.close(); return R; }
(async () => { const b = await chromium.launch(), OUT = {};
  for (const v of Object.keys(VP)) for (const sen of [...Object.keys(FIX), 'canli']) { const R = {}; for (const s of SURUM) R[s] = await kos(b, s, sen, v); OUT[`${sen}|${v}`] = R; console.log(sen, v, 'tamam'); }
  fs.writeFileSync(path.join(SP, 'derinlik_zaman_rapor.json'), JSON.stringify(OUT, null, 1)); await b.close(); })();
