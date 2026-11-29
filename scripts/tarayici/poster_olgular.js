// Poster motoru — olgu çıkarıcı (CI dışı, elle; 2026-11-29). Sitenin KENDİ hesaplarıyla (index.html, değiştirilmeden) fikstür
// bölgelerini işler ve poster metninin dayanacağı olguları JSON'a yazar. Hiçbir değer yeniden hesaplanmaz; yalnız okunur:
// regionEvents, lastGrSimple, lastBts (seri, msWin, taşma), posterMainshock(), bCiDiffSig(), catExportInfo().
// Ana şok öncesi/sonrası karşılaştırmaları posterdeki PRE / artçı tanımlarıyla aynıdır (exportPosterAGU).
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
    const o = await p.evaluate(() => {
      const iso = t => new Date(t).toISOString(), R = v => Number.isFinite(v) ? +v.toFixed(4) : v === Infinity ? 'inf' : null;
      const W = q => q ? { t: iso(q.t), t0: q.t0 != null ? iso(q.t0) : null, t1: q.t1 != null ? iso(q.t1) : null, b: R(q.b), lo: R(q.lo), hi: R(q.hi) } : null;
      const E = regionEvents, gr = lastGrSimple, bt = lastBts, ser = bt.ser || bt.series || [];
      const tur = {}; E.forEach(e => { const k = (e.mtype || '?').toLowerCase(); tur[k] = (tur[k] || 0) + 1; });
      const kay = {}; E.forEach(e => { kay[e.src || '?'] = (kay[e.src || '?'] || 0) + 1; });
      const ts = E.map(e => +e.time); const MS = posterMainshock();
      const msEv = MS ? E.find(e => Math.abs(+e.time - MS.t) < 120000 && Math.abs((e.mw ?? e.mag) - MS.m) < 1e-6) : null;
      let once = null, sonra = null;
      if (MS) { const pre0 = ser.filter(q => (q.t1 ?? q.t) < MS.t && Number.isFinite(q.b)), pre = pre0.filter(q => !q.inc);
        const nOlay = E.filter(e => +e.time < MS.t && e.mag >= gr.mc - 1e-9).length;
        if (pre.length >= 3) { const f = pre[0], l = pre[pre.length - 1], mn = pre.reduce((a, q) => q.b < a.b ? q : a, pre[0]), sig = bCiDiffSig(l, f);
          once = { nOlayMc: nOlay, nPencere: pre.length, nInc: pre0.length - pre.length, ilk: W(f), son: W(l), enDusuk: W(mn), fark: R(l.b - f.b), anlamli: sig, yil: R((l.t - f.t) / 31557600000) };
        } else once = { nOlayMc: nOlay, nPencere: pre.length, yetersiz: true };
        const po = ser.filter(q => (q.t0 ?? q.t) >= MS.t - 1000 && Number.isFinite(q.b));
        if (po.length >= 3) { const p0 = po[0], lp = once && once.son ? pre[pre.length - 1] : null;
          sonra = { nPencere: po.length, ilk: W(p0), son: W(po[po.length - 1]), oncekiSon: lp ? W(lp) : null, fark: lp ? R(p0.b - lp.b) : null, anlamli: lp ? bCiDiffSig(p0, lp) : null,
            ilkPencereGun: R(((p0.t1 ?? p0.t) - (p0.t0 ?? p0.t)) / 86400000) }; } }
      const XC = catExportInfo();
      return { olusturma: new Date().toISOString(),
        bolge: { bbox: [regionRect.getBounds().getSouth(), regionRect.getBounds().getNorth(), regionRect.getBounds().getWest(), regionRect.getBounds().getEast()].map(v => +v.toFixed(2)) },
        katalog: { kaynak: 'Tarihsel Katalog (ISC+EMSC, statik)', kaynakSayim: kay, N: E.length, t0: iso(Math.min(...ts)), t1: iso(Math.max(...ts)), magMin: Math.min(...E.map(e => e.mag)), magMax: Math.max(...E.map(e => e.mag)),
          turler: tur, mwDonusumlu: E.filter(e => e.mw != null && (e.mtype || '').toLowerCase() !== 'mw').length, analizKatalogu: XC && XC.title ? XC.title : null, gk74: regionDeclusterOn },
        mc: { deger: gr.mc, yontem: 'maksimum eğrilik + 0,2' },
        gr: { b: R(gr.b), lo: R(gr.lo), hi: R(gr.hi), n: gr.n, gof: R(gr.gof) },
        bt: { N: BT_WIN_N, adim: btDefaultStep(), damga: bTimeAnchor, nPencere: ser.length, bOrt: R(bt.bAvg), bSon: R(bt.bLast), ilkPencereT0: ser.length ? iso(ser[0].t0 ?? ser[0].t) : null, sonPencereT1: ser.length ? iso(ser[ser.length - 1].t1 ?? ser[ser.length - 1].t) : null,
          nPencereOncesi: ser.length ? E.filter(e => +e.time < (ser[0].t0 ?? ser[0].t)).length : null, ilkPencereT1: ser.length ? iso(ser[0].t1 ?? ser[0].t) : null },
        kaynakDonem: (() => { const d = {}; E.forEach(e => { const k = e.src || '?', t = +e.time; if (!d[k]) d[k] = { n: 0, t0: t, t1: t }; d[k].n++; if (t < d[k].t0) d[k].t0 = t; if (t > d[k].t1) d[k].t1 = t; });
          Object.values(d).forEach(v => { v.t0 = iso(v.t0); v.t1 = iso(v.t1); }); return d; })(),
        anaSok: MS ? { t: iso(MS.t), m: MS.m, mtype: msEv ? msEv.mtype : null, magAsil: msEv ? msEv.mag : null, mwYontem: msEv ? msEv.mw_method : null, yer: MS.place, lat: MS.lat, lon: MS.lon } : null,
        once, sonra,
        tasma: bt.msWin && bt.msWin.leak ? { ...bt.msWin.leak, tEarly: bt.msWin.leak.tEarly ? iso(bt.msWin.leak.tEarly) : null, t0Early: bt.msWin.leak.t0Early ? iso(bt.msWin.leak.t0Early) : null } : null,
        buyukler: E.filter(e => (e.mw ?? e.mag) >= 6).sort((a, c) => a.time - c.time).map(e => ({ t: iso(e.time), m: e.mw ?? e.mag, mtype: e.mtype, magAsil: e.mag, yer: e.place })) };
    });
    o.bolge.ad = ADLAR[nm]; o.bolge.kimlik = nm; o.katalog.fikstur = `scripts/fixtures/gk74_ctx_${nm}_catalog.json`; o.katalog.sha256 = fx.source_sha256; o.hatalar = errs;
    fs.writeFileSync(path.join(OUT, nm + '.json'), JSON.stringify(o, null, 1));
    console.log(nm, 'N', o.katalog.N, 'Mc', o.mc.deger, 'ana', o.anaSok && o.anaSok.m, o.anaSok && o.anaSok.mtype, 'once', JSON.stringify(o.once && { n: o.once.nPencere, sig: o.once.anlamli, fark: o.once.fark, yil: o.once.yil, yet: o.once.yetersiz, nOlay: o.once.nOlayMc }), 'sonra', o.sonra && o.sonra.fark, o.sonra && o.sonra.anlamli, 'tasma', o.tasma && o.tasma.n, 'buyuk', o.buyukler.length, 'hata', errs.length);
    await ctx.close(); }
  await b.close(); })();
