// Tarayıcı regresyon testi: AFAD Hazard servis uyarısı ve kapsam notu, mobilde kapalı "Paneller" yığınından bağımsız görünür (2026-12-07).
// Denetimler (her biri başarısızsa çıkış kodu 1):
//  M1  390×844 ve 360×640: servis erişilemiyor → #layerSvcNote haritanın üstünde (#mapNotes), görünür, ekran içinde,
//      yakınlaştırma düğmeleri ve "☰ Paneller" düğmesiyle çakışmıyor; Paneller yığını KAPALI kalıyor.
//  M2  Mobil: kapsam dışı (Global + ABD) → #layerCovNote haritanın üstünde görünür.
//  D1  1366×860 masaüstü: notlar #topBar içinde, eski sırasıyla (scopeNote → layerCovNote → layerSvcNote); #mapNotes görünmez.
//  R1  Ekran genişleyince (390 → 1366) notlar #topBar'daki yerine döner; daralınca (1366 → 390) yeniden haritanın üstüne çıkar.
//  K1  Hazard / Risk / Av.Hazard katman adresleri ve parametreleri beklenen değerlerde; Risk ve Av.Hazard karoları yükleniyor.
//  E   Sayfa hatası (pageerror) yok.
// Ağ gerekmez: TUCBS (AFAD Hazard) istekleri senaryoya göre reddedilir ya da 1×1 PNG ile yanıtlanır; Risk ve Av.Hazard 1×1 PNG;
// öteki dış istekler reddedilir. Ortam: LB = leaflet@1.9.4 ve leaflet.heat@0.2.0 klasörü (npm pack), SP = ekran görüntüsü klasörü,
// PORT = depo kökünü sunan yerel sunucu (varsayılan 8773).
// Kullanım: LB=/tmp/lb SP=/tmp/sp PORT=8773 node scripts/tarayici/hazard_uyari_mobil_regresyon.js
const { chromium } = require('playwright'); const fs = require('fs');
const LB = process.env.LB, SP = process.env.SP || '.', PORT = process.env.PORT || '8773';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64');
const BEKLENEN = {
  hazard: { url: 'https://tucbs-public-api.csb.gov.tr/trk_afad_tdth_wms', layers: '58', version: '1.3.0', format: 'image/png', opacity: 0.8 },
  risk: { url: 'https://maps.eu-risk.eucentre.it/mapproxy/European_Risk_Index_Gridded/wmts/seismic-risk/webmercator/{z}/{x}/{y}.png', opacity: 0.8 },
  euhaz: { url: 'https://efehrmaps.ethz.ch/cgi-bin/mapserv?map=/var/www/mapfile/eshm20data.map', layers: 'seismic-hazard', version: '1.3.0', opacity: 0.8 } };
const sonuc = {}, hatalar = [];
const dogrula = (ad, kosul, ayrinti) => { sonuc[ad] = kosul ? 'GEÇTİ' : 'KALDI'; if (!kosul) hatalar.push(ad + ': ' + JSON.stringify(ayrinti)); };
(async () => {
  const b = await chromium.launch(); let hazard = 'down';
  const sayfa = async (w, h) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', isMobile: w < 600, hasTouch: w < 600 });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js', contentType: 'application/javascript' }));
    await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css', contentType: 'text/css' }));
    await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js', contentType: 'application/javascript' }));
    await ctx.route(u => /tucbs-public-api\.csb\.gov\.tr/.test(u.href), r => hazard === 'up' ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.abort());
    await ctx.route(u => /eu-risk\.eucentre\.it|efehrmaps\.ethz\.ch/.test(u.href), r => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
    await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet|tucbs-public-api|eu-risk\.eucentre|efehrmaps/.test(u.href), r => r.abort());
    await p.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof toggleLayer === 'function' && typeof map !== 'undefined', null, { timeout: 60000 }); await p.waitForTimeout(1500);
    return { p, ctx, errs }; };
  // Notun görünürlüğü: boyut > 0, ekran içinde, merkezde notun kendisi, çakışma yok
  const gorunum = (p, id) => p.evaluate(id => {
    const el = document.getElementById(id), r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    const ust = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    const kesis = sel => { const o = document.querySelector(sel); if (!o || !o.offsetParent) return false; const q = o.getBoundingClientRect();
      return !(q.right <= r.left || q.left >= r.right || q.bottom <= r.top || q.top >= r.bottom); };
    return { ebeveyn: el.parentNode && el.parentNode.id, gorunur: cs.display !== 'none' && r.width > 0 && r.height > 0,
      ekranIcinde: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, ustte: !!(ust && el.contains(ust)),
      zoomCakisma: kesis('.leaflet-control-zoom'), panellerCakisma: kesis('#mDockAll'), panellerKapali: !!(document.getElementById('mDock') && document.getElementById('mDock').classList.contains('collapsed')),
      kutu: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], durum: el.dataset.state || '' }; }, id);
  const katmanlar = p => p.evaluate(() => { const f = l => l && { url: l._url, layers: l.wmsParams && l.wmsParams.layers, version: l.wmsParams && l.wmsParams.version,
      format: l.wmsParams && l.wmsParams.format, opacity: l.options.opacity, yuklu: l._container ? l._container.querySelectorAll('img.leaflet-tile-loaded').length : 0 };
    return { hazard: f(hazardLayer), risk: f(riskLayer), euhaz: f(euHazLayer) }; });
  const tumErr = [];
  // M1 + M2 + K1 — mobil
  for (const [w, h] of [[390, 844], [360, 640]]) {
    hazard = 'down'; const { p, ctx, errs } = await sayfa(w, h);
    await p.evaluate(() => { setScope('tr'); map.setView([39, 35], 5, { animate: false }); toggleLayer('risk'); toggleLayer('euhaz'); toggleLayer('hazard'); });
    await p.waitForTimeout(3000);
    const g = await gorunum(p, 'layerSvcNote');
    dogrula(`M1_${w}_servis_uyarisi`, g.ebeveyn === 'mapNotes' && g.gorunur && g.ekranIcinde && g.ustte && !g.zoomCakisma && !g.panellerCakisma && g.panellerKapali && g.durum === 'unreachable', g);
    await p.screenshot({ path: `${SP}/A-mobil-${w}-servis-erisilemiyor.png` });
    const k = await katmanlar(p);
    dogrula(`K1_${w}_katmanlar`, k.hazard.url === BEKLENEN.hazard.url && k.hazard.layers === '58' && k.hazard.version === '1.3.0' && k.hazard.opacity === 0.8 &&
      k.risk.url === BEKLENEN.risk.url && k.euhaz.url === BEKLENEN.euhaz.url && k.euhaz.layers === 'seismic-hazard' && k.risk.yuklu > 0 && k.euhaz.yuklu > 0, k);
    // M2 — kapsam dışı, servis yanıt veriyor
    hazard = 'up'; await p.evaluate(() => { toggleLayer('risk'); toggleLayer('euhaz'); toggleLayer('hazard'); setScope('global'); map.setView([39, -98], 4, { animate: false }); toggleLayer('hazard'); });
    await p.waitForTimeout(2500);
    const c = await gorunum(p, 'layerCovNote');
    dogrula(`M2_${w}_kapsam_notu`, c.ebeveyn === 'mapNotes' && c.gorunur && c.ekranIcinde && !c.zoomCakisma && !c.panellerCakisma, c);
    await p.screenshot({ path: `${SP}/A-mobil-${w}-kapsam-notu.png` });
    tumErr.push(...errs); await ctx.close();
  }
  // D1 + R1 — masaüstü ve yeniden boyutlandırma
  { hazard = 'down'; const { p, ctx, errs } = await sayfa(1366, 860);
    await p.evaluate(() => { setScope('tr'); map.setView([39, 35], 6, { animate: false }); toggleLayer('hazard'); }); await p.waitForTimeout(2500);
    const sira = () => p.evaluate(() => [...document.getElementById('topBar').children].map(x => x.id).filter(Boolean).join('>'));
    const g = await gorunum(p, 'layerSvcNote'), s1 = await sira(), mn = await p.evaluate(() => { const m = document.getElementById('mapNotes'); return !m || getComputedStyle(m).display === 'none'; });
    dogrula('D1_masaustu_topBar_icinde', g.ebeveyn === 'topBar' && g.gorunur && /scopeNote>layerCovNote>layerSvcNote/.test(s1) && mn, { g, s1, mn });
    await p.screenshot({ path: `${SP}/A-masaustu-1366-servis-erisilemiyor.png` });
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(800);
    const m = await gorunum(p, 'layerSvcNote');
    await p.setViewportSize({ width: 1366, height: 860 }); await p.waitForTimeout(800);
    const d = await gorunum(p, 'layerSvcNote'), s2 = await sira();
    dogrula('R1_yeniden_boyut', m.ebeveyn === 'mapNotes' && m.gorunur && d.ebeveyn === 'topBar' && d.gorunur && s2 === s1, { m, d, s1, s2 });
    tumErr.push(...errs); await ctx.close(); }
  dogrula('E_sayfa_hatasi_yok', tumErr.length === 0, tumErr);
  await b.close();
  console.log(JSON.stringify({ sonuc, hatalar }, null, 1));
  process.exit(hatalar.length ? 1 : 0);
})();
