// Zaman kapsamı prototipi — DİNAMİK başlık testi: aynı sayfada bölge değiştirilir (yeniden yükleme yok); başlık, dönem ve istatistikler
// her bölgede kendiliğinden güncellenmeli ve fikstürden bağımsız hesaplanan beklenen değerlerle, sitenin değerleriyle aynı olmalı.
// Eski açıklama: Zaman kapsamı prototipi — tarayıcı testi (CI dışı, elle; 2026-11-29). index.html ve data/ DEĞİŞMEZ (salt okunur). Seçilen dönem 1900–2026.
// Referans (site tek başına) ↔ prototip içindeki site: b(t) serisi, M–t SVG, istatistik, Benioff toplamı birebir aynı mı? Masaüstü / mobil / poster.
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
async function yukle(fr, ev, ad) {   // bölgeyi sitenin tarihsel yoluyla yükler; önceki dikdörtgen kaldırılır (aynı sayfada bölge değişimi)
  await fr.waitForFunction(() => typeof events !== 'undefined' && typeof map !== 'undefined' && map && typeof fetchRegionEvents === 'function', null, { timeout: 90000 });
  const la = ev.map(e => e.lat), lo = ev.map(e => e.lon), bb = [Math.min(...la), Math.max(...la), Math.min(...lo), Math.max(...lo)];
  await fr.evaluate(({ ev, bb, ad }) => { const pr = document.getElementById('posterRegion'); if (pr) pr.value = ad;
    if (regionRect) { try { map.removeLayer(regionRect); } catch (e) {} regionRect = null; }
    events = ev.map(e => ({ ...e, time: new Date(e.time) })); historicalMode = true; liveEvents = [];
    histSelWindow = { start: new Date('1900-01-01T00:00:00Z'), end: new Date('2026-12-31T00:00:00Z'), contiguous: true };
    regionIsCircle = false; regionIsPolygon = false; const bnd = L.latLngBounds([bb[0] - 0.01, bb[2] - 0.01], [bb[1] + 0.01, bb[3] + 0.01]); regionRect = L.rectangle(bnd).addTo(map); return fetchRegionEvents(bnd); }, { ev, bb, ad });
  await fr.evaluate(() => { if (!showTimeMag) toggleTimeMag(); });
  await fr.waitForFunction(n => document.querySelector('#tmSvg circle') && typeof lastTmEvList !== 'undefined' && lastTmEvList.length === n && window.lastBenioff, ev.length, { timeout: 90000 }); }
const oku = fr => fr.evaluate(() => ({ ser: JSON.stringify((lastBts.ser || lastBts.series).map(q => [q.t, q.b, q.lo, q.hi, q.t0, q.t1])), mt: document.getElementById('tmSvg').innerHTML, stats: (document.getElementById('tmStats') || {}).innerText || '', ben: window.lastBenioff && window.lastBenioff.total, n: lastTmEvList.length, gr: lastGrSimple && { mc: lastGrSimple.mc, b: lastGrSimple.b, lo: lastGrSimple.lo, hi: lastGrSimple.hi, n: lastGrSimple.n } }));
const sabit = async (p, ms = 3000) => { let s = -1, t0 = Date.now(); for (;;) { const r = await p.evaluate(() => window.__kapsam && window.__kapsam.surum); if (r !== s) { s = r; t0 = Date.now(); } else if (s > 0 && Date.now() - t0 > ms) return s; if (Date.now() - t0 > 90000) throw new Error('çizim kararlı değil'); await p.waitForTimeout(250); } };
const SIRA = [['adiyaman', 'Adıyaman'], ['izmit_dogu', 'İzmit Doğusu'], ['marmara', 'Marmara'], ['adiyaman', '']];
(async () => { const b = await chromium.launch(), OUT = { ref: {}, kosu: {} }, EV = {};
  for (const k of Object.keys(BOLGE)) { EV[k] = BOLGE[k].ev().map(e => ({ ...e, time: iso(e.time) }));
    const ctx = await ortam(b, { width: 1400, height: 1000 }), p = await ctx.newPage(); await p.goto('http://localhost:8772/index.html'); await p.waitForTimeout(3000); await yukle(p.mainFrame(), EV[k], ''); await p.waitForTimeout(2500); OUT.ref[k] = await oku(p.mainFrame()); await ctx.close(); }
  for (const [tur, vp, dsf, q] of [['masaustu', { width: 1400, height: 1000 }, 1, ''], ['mobil', { width: 390, height: 844 }, 2, ''], ['poster', { width: 1900, height: 1200 }, 1, '?poster=1'], ['poster_en', { width: 1900, height: 1200 }, 1, '?poster=1&dil=en']]) {
    const ctx = await ortam(b, vp, dsf), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); OUT.kosu[tur] = [];
    await p.goto('http://localhost:8772/lab/zaman-kapsam/prototip.html' + q); const fr = await (async () => { for (let i = 0; i < 50; i++) { const f = p.frames().find(f => /index\.html/.test(f.url())); if (f) return f; await p.waitForTimeout(200); } })();
    await fr.waitForFunction(() => typeof map !== 'undefined' && map, null, { timeout: 90000 }); await p.waitForTimeout(3000);
    for (const [i, [k, ad]] of SIRA.entries()) { if (tur === 'poster_en' && i > 0) break;
      const once = await p.evaluate(() => window.__kapsam ? window.__kapsam.surum : 0); await yukle(fr, EV[k], ad);
      await p.waitForFunction(s => window.__kapsam && window.__kapsam.surum > s, once, { timeout: 90000 }); await sabit(p);
      const r = await p.evaluate(() => { const K = window.__kapsam; return { yogunT: K.kapsam.yogun.t, mtBuyukEk: K.mtBuyukEk, mtMaksCizimde: K.mtMaksCizimde, baslik: K.baslik, bTasma: K.bTasma, cakisma: K.cakisma, tasan: K.tasan, benAyni: K.benAyni, surum: K.surum }; }), m = await oku(fr), R = OUT.ref[k];
      // Bağımsız beklenti (fikstürden): yıl aralığı, olay sayısı
      const ys = EV[k].map(e => new Date(e.time).getUTCFullYear()), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const bekAd = ad || null, yilOK = r.baslik.donem === (y0 === y1 ? `${y0}` : `${y0}–${y1}`), nOK = r.baslik.altBaslik.includes(EV[k].length.toLocaleString(tur === 'poster_en' ? 'en-GB' : 'tr-TR'));
      const mcStr = m.gr ? (tur === 'poster_en' ? (+m.gr.mc).toFixed(1) : (+m.gr.mc).toFixed(1).replace('.', ',')) : null, bStr = m.gr ? (tur === 'poster_en' ? (+m.gr.b).toFixed(2) : (+m.gr.b).toFixed(2).replace('.', ',')) : null;
      OUT.kosu[tur].push({ bolge: k, girilenAd: ad, ...r, mtMaksOK: Math.abs(r.mtMaksCizimde - Math.max(...EV[k].filter(e => new Date(e.time).getTime() >= r.yogunT).map(e => e.mw ?? e.mag))) < 1e-9, adOK: bekAd ? r.baslik.ad === bekAd : true, yilOK, nOK, mcOK: !mcStr || r.baslik.altBaslik.includes(`Mc = ${mcStr}`), bOK: !bStr || r.baslik.altBaslik.includes(`b = ${bStr}`),
        hesapAyni: m.ser === R.ser && m.mt === R.mt && m.stats === R.stats && m.ben === R.ben && m.n === R.n, hata: errs.slice() });
      const bx = await (await p.$('#baslik')).boundingBox(), bi = await (await p.$('#bilgi')).boundingBox();
      await p.screenshot({ path: path.join(SP, `dinamik_${tur}_${i + 1}_${k}${ad ? '' : '_adsiz'}.png`), clip: { x: 0, y: bx.y, width: vp.width, height: Math.min(bi.y + bi.height - bx.y + 4, 4200) }, fullPage: true }); }
    await ctx.close(); console.log(tur, 'tamam'); }
  for (const k in OUT.ref) { delete OUT.ref[k].ser; delete OUT.ref[k].mt; }
  fs.writeFileSync(path.join(SP, 'dinamik_rapor.json'), JSON.stringify(OUT, null, 1)); await b.close(); })();
