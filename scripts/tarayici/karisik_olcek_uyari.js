// Tarayıcı testi (CI dışı, elle): karışık büyüklük ölçeği uyarısı (2026-12-22, #197). Tarihsel EMSC kataloğundan bir bölge Time-Mag panelinde açılır.
// Ortam: LB = leaflet@1.9.4 ve leaflet.heat@0.2.0 klasörü, SP = çıktı klasörü; depo kökü http://localhost:8772'de sunulur.
// Kullanım: LB=/tmp/lb SP=/tmp/sp node scripts/tarayici/karisik_olcek_uyari.js
const { chromium } = require('playwright'); const LB = process.env.LB, SP = process.env.SP, fs = require('fs'), path = require('path');
const J = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'eq_historical.json'), 'utf8'));
const K = [38, 39, 38, 39.5], EV = (Array.isArray(J) ? J : J.events).filter(e => e.src === 'EMSC' && e.lat >= K[0] && e.lat <= K[1] && e.lon >= K[2] && e.lon <= K[3]);
let kaldi = 0; const ok = (k, m, ek) => { if (!k) kaldi++; console.log(k ? 'ok  ' : 'HATA', m, ek || ''); };
(async () => { const b = await chromium.launch();
  for (const [w, h] of [[1400, 1000], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }), p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    const js = (f, t) => r => r.fulfill({ path: LB + f, contentType: t });
    await ctx.route(u => !/^http:\/\/localhost/.test(u.href), r => { const u = r.request().url();
      if (/leaflet\.js$/.test(u)) return js('/leaflet-1.9.4/dist/leaflet.js', 'application/javascript')(r); if (/leaflet\.css$/.test(u)) return js('/leaflet-1.9.4/dist/leaflet.css', 'text/css')(r);
      if (/leaflet-heat/.test(u)) return js('/leaflet.heat-0.2.0/dist/leaflet-heat.js', 'application/javascript')(r); return r.abort(); });
    await p.goto('http://localhost:8772/index.html', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof events !== 'undefined' && typeof map !== 'undefined' && map && typeof fetchRegionEvents === 'function', null, { timeout: 90000 }); await p.waitForTimeout(4000);
    await p.evaluate(({ EV, K }) => { events = EV.map(e => ({ ...e, time: new Date(e.time) })); historicalMode = true; liveEvents = []; histSelWindow = { start: new Date('1998-01-01T00:00:00Z'), end: new Date('2026-12-01T00:00:00Z') };
      const bnd = L.latLngBounds([K[0], K[2]], [K[1], K[3]]); regionIsCircle = false; regionIsPolygon = false; regionRect = L.rectangle(bnd).addTo(map); return fetchRegionEvents(bnd); }, { EV, K });
    await p.evaluate(() => { if (!showTimeMag) toggleTimeMag(); }); await p.waitForTimeout(3000);
    const sec = async (mod, mc = '') => { await p.evaluate(([mod, mc]) => { document.getElementById('regionMcOverride').value = mc; document.getElementById('tmConversionSel').value = mod; onTmConversionChange(); }, [mod, mc]); await p.waitForTimeout(2500);
      return p.evaluate(() => { const e = document.getElementById('mcKarisikUyari'), r = e && e.getBoundingClientRect(), k = document.getElementById('tmStats').getBoundingClientRect(); return { n: document.querySelectorAll('#mcKarisikUyari').length, metin: e && e.innerText, sigar: !e || (r.left >= k.left - 1 && r.right <= k.right + 1 && r.right <= innerWidth), ozet: document.getElementById('tmStats').innerText.split('\n')[0] }; }); };
    const none = await sec('none'), md = await sec('combined_dispatch_md'), elle = await sec('combined_dispatch_md', '4.0'), tek = await sec('civgin2019'), don = await sec('combined_dispatch_md');
    ok(none.n === 0, `${w}px: Original → uyarı yok`); ok(md.n === 1 && /MD %\d+/.test(md.metin) && /ML %\d+/.test(md.metin) && /Ne yapmalı/.test(md.metin), `${w}px: Md zinciri → tek uyarı`, md.metin + ' || ' + md.ozet);
    ok(md.sigar, `${w}px: kutu panele sığıyor`); ok(elle.n === 0, `${w}px: elle Mc → uyarı yok`, elle.ozet); ok(tek.n === 0, `${w}px: tek bağıntı → uyarı yok`); ok(don.n === 1 && don.metin === md.metin, `${w}px: geri dönünce aynı uyarı`);
    await (await p.$('#mcKarisikUyari')).scrollIntoViewIfNeeded(); await p.screenshot({ path: `${SP}/karisik_${w}.png` });
    // Gösterim: panelde kayan nokta artığı (ör. 3.2660000000000005) kalmamalı
    if (w > 600) for (const m of ['none', 'scordilis2006', 'iscgem2015', 'lolli2014', 'civgin2019', 'combined_dispatch', 'combined_dispatch_md_eqml', 'combined_dispatch_md']) for (const mc of ['', '3.5']) { await sec(m, mc);
      const r = await p.evaluate(() => { const o = new Set(), re = /\d[.,]\d{6,}/, tw = document.createTreeWalker(document.getElementById('tmPanel'), NodeFilter.SHOW_TEXT);
        while (tw.nextNode()) { const t = tw.currentNode.textContent, k = t.search(re); if (k >= 0) o.add(t.slice(Math.max(0, k - 20), k + 25)); } return [...o]; });
      ok(!r.length, `${m}, Mc ${mc || 'otomatik'}: uzun ondalık yok`, r.join(' | ')); }
    ok(!errs.length, `${w}px: sayfa hatası yok`, errs.join(' | ')); await ctx.close(); }
  await b.close(); console.log(kaldi ? `${kaldi} HATA` : 'hepsi geçti'); process.exit(kaldi ? 1 : 0); })();
