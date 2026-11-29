// Poster yerleşim düzeltmeleri — regresyon (CI dışı, elle; 2026-11-30).
// (1) uzun şekil altyazıları kesilmez (16 → 12 px küçültme; 12 px'te de sığmazsa "…" + uyarı); (2) Şekil 3 olay sayısı şeridinin
// başlığı yıl etiketleriyle çakışmaz; (3) Şekil 1: lejant çerçevesi, kuzey oku zemini, atıf satırı zemini ve alt çerçeveden uzaklık.
// Sürümler KOK/ref (origin/main) ve KOK/F (bu dal) :PORT'tan sunulur. Harita karoları yerel tek renkli PNG ile taklit edilir (atıf
// satırı yalnız karolar yüklenince çizilir). Gerçek posterler indirilir; piksel farkları scripts/tarayici/poster_yerlesim_denetim.py ile ölçülür.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const LB = process.env.LB, SP = process.env.SP, PORT = +(process.env.PORT || 8784);
const KARO = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR42mN4dP08AAXQAqVGT3GpAAAAAElFTkSuQmCC', 'base64');   // 1×1 gri PNG
let tohum = 3; const rnd = () => (tohum = (tohum * 1664525 + 1013904223) >>> 0) / 4294967296;
const EV = Array.from({ length: 1400 }, (_, i) => ({ id: 'U' + i, src: 'USGS', time: new Date(Date.UTC(2010, 0, 1) + i * 8.64e7 * 3.6).toISOString(), lat: 33.62 + rnd() * 0.41, lon: -118.71 + rnd() * 0.7, dep: 5 + rnd() * 10, mag: 1.5 + (-Math.log(rnd() + 1e-9)) / 2.3, mtype: 'ml', place: '5 km NW of Malibu, CA' }));
const UZUN = 'Şekil 2. Güney Kaliforniya çalışma alanındaki depremlerin büyüklüklerinin zamana göre dağılımı; renkler büyüklük sınıflarını gösterir. ' +
  'Katalog USGS ComCat kaynaklıdır ve büyüklük türleri karışıktır (çoğunlukla ML, az sayıda Mw); tamlık zamanla değiştiği için erken dönemde küçük olaylar eksiktir. ' +
  'Bu şekil yalnızca betimleyicidir; zamansal değişimin istatistiksel anlamı b(t) şeklinde ve Sonuçlar kutusunda tartışılmıştır.';
const COK_UZUN = 'Şekil 1. ' + Array.from({ length: 40 }, (_, i) => `Bu cümle ${i + 1}. sırada gelen ve kutunun sığma sınırını aşmak için yazılmış uzun bir açıklamadır.`).join(' ');
async function sayfa(b, s) {
  const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 }, serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js' })); await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css' }));
  await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js' }));
  await ctx.route(/server\.arcgisonline\.com/, r => r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: KARO }));
  await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet|arcgisonline/.test(u.href), r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/${s}/index.html`); await p.waitForFunction(() => typeof map !== 'undefined' && map && typeof fetchRegionEvents === 'function'); await p.waitForTimeout(2000);
  await p.evaluate(ev => { events = ev.map(e => ({ ...e, time: new Date(e.time) })); historicalMode = true; histSelWindow = { start: new Date('1900-01-01T00:00:00Z'), end: new Date('2026-12-31T00:00:00Z'), contiguous: true };
    regionIsCircle = false; regionIsPolygon = false; const bnd = L.latLngBounds([33.61, -118.72], [34.04, -118.0]); regionRect = L.rectangle(bnd).addTo(map); return fetchRegionEvents(bnd); }, EV);
  await p.evaluate(() => { if (!showTimeMag) toggleTimeMag(); }); await p.waitForFunction(() => lastTmEvList.length > 0 && window.lastBenioff, null, { timeout: 90000 }); await p.waitForTimeout(1000);
  await p.evaluate(() => { const l = document.getElementById('posterLang'); if (l) l.value = 'tr'; });
  return { ctx, p, errs };
}
async function yaz(p, id, v) { await p.evaluate(({ id, v }) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, { id, v }); }
(async () => { const b = await chromium.launch(), OUT = {};
  for (const sen of ['kisa', 'uzun', 'cok_uzun', 'uzun_yontemsiz']) for (const s of ['ref', 'F']) {
    const { ctx, p, errs } = await sayfa(b, s);
    if (sen === 'uzun' || sen === 'uzun_yontemsiz') await yaz(p, 'posterCap2', UZUN);
    // kullanıcının posterindeki gibi 1. sütunda Veri ve Yöntem yok (harita büyük): altyazı payı haritadan alınabilmeli
    if (sen === 'uzun_yontemsiz') await p.evaluate(() => { const el = document.getElementById('pcMeth'); el.checked = false; posterCompChanged(); });
    if (sen === 'cok_uzun') await yaz(p, 'posterCap1', COK_UZUN);
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 180000 }), p.evaluate(() => exportPosterAGU(1, null))]);
    const f = path.join(SP, `${s}_${sen}.png`); await dl.saveAs(f);
    OUT[`${s}_${sen}`] = { dosya: f, altyazi: await p.evaluate(() => window.__posterAltyazi || null), uyari: await p.evaluate(() => (document.getElementById('posterFitNote') || {}).textContent || ''),
      hesap: await p.evaluate(() => ({ gr: JSON.stringify(lastGrSimple), ben: lastBenioff.total, n: lastTmEvList.length })), hata: errs };
    await ctx.close(); console.log(sen, s, 'tamam'); }
  fs.writeFileSync(path.join(SP, 'poster_yerlesim_rapor.json'), JSON.stringify(OUT, null, 1)); await b.close(); })();
