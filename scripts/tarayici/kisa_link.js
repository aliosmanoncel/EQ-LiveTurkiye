// Tarayıcı testi (CI dışı, elle): kısa link, ?preset= ve QR (2026-12-22). Ağ gerekmez: USGS yanıtı YAPAY olaylarla verilir.
// Ortam: LB = leaflet-1.9.4, leaflet.heat-0.2.0, qrcode-generator-1.4.4, jsqr-1.4.0 klasörleri (npm pack + tar), SP = çıktı klasörü;
// depo kökü http://localhost:8772'de sunulur (python3 -m http.server 8772). Kullanım: LB=/tmp/lb SP=/tmp/sp node scripts/tarayici/kisa_link.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); const LB = process.env.LB, SP = process.env.SP; const jsQR = require(LB + '/jsqr-1.4.0');
const KOK = 'http://localhost:8772/'; let kaldi = 0; const ok = (c, m, ek) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (ek !== undefined ? '  [' + ek + ']' : '')); if (!c) kaldi++; };
let s = 11; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
const OLAY = Array.from({ length: 4000 }, (_, i) => ({ type: 'Feature', id: 'us' + i, properties: { mag: +(4 - Math.log10(1 - rnd())).toFixed(1), place: 'yapay', time: Date.UTC(2000, 0, 1) + Math.floor(rnd() * 26 * 365 * 864e5), type: 'earthquake', magType: 'mb' },
  geometry: { type: 'Point', coordinates: [+(141 + 25 * rnd()).toFixed(3), +(40 + 17 * rnd()).toFixed(3), 20] } }));
const usgs = u => { const g = k => new URL(u).searchParams.get(k); const F = OLAY.filter(o => { const [x, y] = o.geometry.coordinates; return y >= +g('minlatitude') && y <= +g('maxlatitude') && x >= +g('minlongitude') && x <= +g('maxlongitude') && o.properties.time >= Date.parse(g('starttime') + 'Z') && o.properties.time <= Date.parse(g('endtime') + 'Z'); });
  return /\/count/.test(u) ? JSON.stringify({ count: F.length, maxAllowed: 20000 }) : JSON.stringify({ type: 'FeatureCollection', features: F }); };
const kose = [[44.103, 141.978], [40.596, 145.740], [52.9, 165.350], [56.445, 161.2]], nokta = [];
kose.forEach((a, k) => { const b = kose[(k + 1) % 4]; for (let i = 0; i < 380; i++) nokta.push([a[0] + (b[0] - a[0]) * i / 380, a[1] + (b[1] - a[1]) * i / 380]); });
const UZUN = KOK + '?' + new URLSearchParams({ lat: '48.5', lng: '153.6', zoom: '4', btn: '50', rminlat: '40.596', rmaxlat: '56.445', rminlon: '141.978', rmaxlon: '165.350', rlimit: '20000', rorder: 'time', rsource: 'usgs', rfrom: '2000-01-01', rto: '2026-11-28',
  rpoly: nokta.map(p => p.map(x => x.toFixed(3)).join(',')).join(';') });
(async () => { const b = await chromium.launch(); const sanal = {}; const istek = [];
  const ac = async (url, o = {}) => { const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 }, acceptDownloads: true, serviceWorkers: o.sw ? 'allow' : 'block', permissions: ['clipboard-read', 'clipboard-write'] }); const errs = [];
    if (o.init) await ctx.addInitScript(o.init);
    const js = f => r => r.fulfill({ path: LB + f, contentType: /css$/.test(f) ? 'text/css' : 'application/javascript', headers: { 'access-control-allow-origin': '*' } });
    await ctx.route(u => !/^http:\/\/localhost/.test(u.href), r => { const u = r.request().url();
      if (/leaflet\.js$/.test(u)) return js('/leaflet-1.9.4/dist/leaflet.js')(r); if (/leaflet\.css$/.test(u)) return js('/leaflet-1.9.4/dist/leaflet.css')(r);
      if (/leaflet-heat/.test(u)) return js('/leaflet.heat-0.2.0/dist/leaflet-heat.js')(r); if (/qrcode/.test(u)) return js('/qrcode-generator-1.4.4/qrcode.js')(r);
      if (/earthquake\.usgs\.gov\/fdsnws/.test(u) && /minlatitude/.test(u)) return r.fulfill({ contentType: 'application/json', body: usgs(u), headers: { 'access-control-allow-origin': '*' } });
      return r.abort(); });
    await ctx.route(/\/presets\/[\w-]+\.json/, r => { const a = /presets\/([\w-]+)\.json/.exec(r.request().url())[1]; return a in sanal ? r.fulfill({ contentType: 'application/json', body: sanal[a] }) : r.continue(); });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('request', q => { if (q.isNavigationRequest()) istek.push(q.url()); });
    await p.goto(url, { waitUntil: 'commit' }).catch(() => {}); await p.waitForFunction(() => window.eqPreset && document.readyState === 'complete' && typeof regionEvents !== 'undefined' && (window.eqPreset.hazir || !/preset=/.test(location.search)), null, { timeout: 60000 });
    if (!o.bolgesiz) await p.waitForFunction(() => regionEvents.length > 0, null, { timeout: 60000 });
    return { p, ctx, errs }; };
  const durum = p => p.evaluate(() => ({ N: regionEvents.length, kimlik: regionEvents.map(e => +e.time + '' + e.lat).sort().join(), P: JSON.stringify((regionPolys() || []).map(r => r[0].map(l => [l.lat, l.lng]))), btn: BT_WIN_N, z: map.getZoom(), url: location.href }));
  const not = p => p.evaluate(() => document.getElementById('klNot').innerText);
  const indir = async (p, f) => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 120000 }), p.evaluate(f)]); const y = SP + '/' + d.suggestedFilename(); await d.saveAs(y); return y; };
  const qrOku = async (ctx, dosya, mime) => { const q = await ctx.newPage(); const veri = await q.evaluate(async ([src, w]) => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'), k = w || im.naturalWidth; c.width = k; c.height = Math.round(k * im.naturalHeight / im.naturalWidth); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, c.width, c.height);
      // posterde QR sağ alttadır: yalnız sağ alt bölge okunur
      const kx = w ? 0 : Math.round(c.width * .8), ky = w ? 0 : Math.round(c.height * .78), W = c.width - kx, H = c.height - ky; return { d: [...x.getImageData(kx, ky, W, H).data], W, H }; }, ['data:' + mime + ';base64,' + fs.readFileSync(dosya).toString('base64'), mime === 'image/svg+xml' ? 1100 : 0]);
    await q.close(); const r = jsQR(Uint8ClampedArray.from(veri.d), veri.W, veri.H); return r && r.data; };

  // A — eski uzun bağlantı aynen çalışır; kısa link
  const A = await ac(UZUN), a = await durum(A.p); ok(a.N > 100 && JSON.parse(a.P)[0].length === nokta.length && a.btn === 50, 'A uzun bağlantı (preset yok) eskisi gibi açılır', `${UZUN.length} karakter, ${nokta.length} nokta, N=${a.N}`);
  await A.p.evaluate(() => klKisaKopyala()); const kisa = await A.p.evaluate(() => navigator.clipboard.readText()), kn = await not(A.p); console.log('     ' + kn.replace(/\n/g, '\n     '));
  ok(kisa.length <= 1500, 'A kısa link panoda ve ≤ 1500', kisa.length); ok(/1.?520 → 4 nokta/.test(kn) && /tolerans [\d,]+ km/.test(kn), 'A nokta sayıları ve tolerans gösterilir');
  { const y = await indir(A.p, () => { document.getElementById('klQrSec').value = 'kisa'; klQrIndir(); }); ok(await qrOku(A.ctx, y, 'image/svg+xml') === kisa, 'A kısa link SVG QR çözülünce aynı adres'); }
  { await A.p.evaluate(() => { if (!tmAnyOpen()) toggleTimeMag(); }); await A.p.waitForTimeout(3000); const n = await A.p.evaluate(() => location.href.length); await indir(A.p, () => { exportPosterAGU(1); });
    const t = await A.p.evaluate(() => document.getElementById('posterFitNote').textContent); ok(t.includes(`${n} `) && /QR (çizilemedi|not drawn)/.test(t), 'A sığmayan bağlantıda poster QR uyarısı, QR adresinin uzunluğuyla', n); }
  const B = await ac(kisa), kb = await durum(B.p); ok(kb.N === a.N && kb.kimlik === a.kimlik, 'B kısa link aynı olay kümesini verir', kb.N); await B.ctx.close();

  // C — tam duyarlıklı poligon → preset JSON → ?preset=
  await A.p.evaluate(async n => { map.removeLayer(regionRect); regionRect = L.polygon(n).addTo(map); await fetchRegionEvents(regionRect.getBounds()); }, nokta); const a2 = await durum(A.p);
  const dosya = await indir(A.p, () => { document.getElementById('klAd').value = 'Kuril Çukuru 2026'; klPresetIndir(); }); ok(/kuril-cukuru-2026\.json$/.test(dosya), 'C dosya adı ASCII kısa ad');
  ok(/preset=kuril-cukuru-2026$/.test(await A.p.inputValue('#klUrl')), 'C kısa adres ekranda'); sanal['kuril-cukuru-2026'] = fs.readFileSync(dosya, 'utf8'); console.log('     dosya ' + fs.statSync(dosya).size + ' bayt');
  istek.length = 0; const C = await ac(KOK + '?preset=kuril-cukuru-2026'); let c = await durum(C.p);
  ok(c.P === a2.P, 'C preset poligonu bit düzeyinde kayıpsız'); ok(c.kimlik === a2.kimlik && c.btn === 50, 'C aynı olaylar, btn=50', c.N);
  await C.p.waitForTimeout(500); c = await durum(C.p); ok(/preset=/.test(c.url) && !/rpoly|rminlat/.test(c.url) && c.url.length < 400, 'C adres çubuğu kısa kalır', c.url.length);
  await C.p.reload(); await C.p.waitForFunction(() => window.eqPreset && window.eqPreset.hazir && regionEvents.length > 0); const c2 = await durum(C.p); ok(c2.P === a2.P && c2.kimlik === a2.kimlik, 'C yenilemede de kayıpsız'); ok(istek.every(u => u.length < 400), 'C sunucuya uzun adres gitmez', istek.length + ' gezinme');
  ok(await C.p.evaluate(() => window.eqPreset.adres()) === KOK + '?preset=kuril-cukuru-2026', 'C paylaşım adresi yalın');
  { const y = await indir(C.p, () => { document.getElementById('klQrSec').value = 'preset'; klQrIndir(); }); ok(await qrOku(C.ctx, y, 'image/svg+xml') === KOK + '?preset=kuril-cukuru-2026', 'C preset SVG QR'); }
  // Poster QR'ı
  await C.p.evaluate(() => { if (!tmAnyOpen()) toggleTimeMag(); }); await C.p.waitForTimeout(3000); await C.p.evaluate(() => { document.getElementById('posterPanel').open = true; const d = document.getElementById('klPanel'); d.open = true; d.scrollIntoView({ block: 'center' }); }); await C.p.waitForTimeout(400);
  await C.p.screenshot({ path: SP + '/panel.png' }); await (await C.p.$('#klPanel')).screenshot({ path: SP + '/klPanel.png' });
  try { const y = await indir(C.p, () => { exportPosterAGU(2); }); const q = await qrOku(C.ctx, y, 'image/png'); ok(q === KOK + '?preset=kuril-cukuru-2026', 'C posterdeki QR preset adresi', q); } catch (e) { ok(false, 'C poster QR', e.message.slice(0, 200)); }
  // D — ayar değişiklikleri
  await C.p.evaluate(() => { document.getElementById('btWinSel').value = '30'; onBtWinChange(); }); ok(await C.p.evaluate(() => window.eqPreset.adres()) === KOK + '?preset=kuril-cukuru-2026&btn=30', 'D değişen ayar override olarak eklenir');
  await C.p.evaluate(() => toggleRegionDecluster()); await C.p.waitForTimeout(800); ok(/&rgk=1$/.test(await C.p.evaluate(() => window.eqPreset.adres())), 'D GK74 eklenir'); await C.p.evaluate(() => toggleRegionDecluster()); await C.p.waitForTimeout(800);
  await C.p.evaluate(async () => { map.removeLayer(regionRect); regionIsPolygon = false; regionRect = L.rectangle([[45, 145], [50, 155]]).addTo(map); await fetchRegionEvents(regionRect.getBounds()); }); let d = await durum(C.p); ok(!/preset=/.test(d.url) && /rminlat=45\.000/.test(d.url), 'D bölge değişince preset adresten düşer'); ok(!C.errs.length, 'C/D sayfa hatası yok', C.errs.join(' | ')); await C.ctx.close();
  { const X = await ac(KOK + '?preset=kuril-cukuru-2026&zoom=6&rto=2010-12-31'); const x = await durum(X.p); ok(x.z === 6 && x.N < a2.N && x.P === a2.P, 'D URL parametresi preset üzerine yazar', `N=${x.N}`); await X.p.evaluate(() => regionDeselect()); ok(!/preset=|rminlat/.test((await durum(X.p)).url), 'D bölge temizlenince preset düşer'); await X.ctx.close(); }
  { sanal.gk = JSON.stringify({ ...JSON.parse(sanal['kuril-cukuru-2026']), rgk: 1 }); const X = await ac(KOK + '?preset=gk'); await X.p.waitForTimeout(500); await X.p.evaluate(() => toggleRegionDecluster()); await X.p.waitForTimeout(500); const u = (await durum(X.p)).url; ok(!/preset=/.test(u) && /rpoly=/.test(u) && !/rgk/.test(u), 'D preset ayarı kaldırılınca tam adrese dönülür'); await X.ctx.close(); }
  // V — vaka kütüphanesi: karttan açılış, kendiliğinden işaretler, vurgu, kopyalama
  { const X = await ac(KOK, { bolgesiz: 1 }), p = X.p, say = () => p.evaluate(() => ({ e: [...document.querySelectorAll('.vakaEtiket')].map(x => x.textContent), kutu: !!document.getElementById('vakaInfo'), kart: [...document.querySelectorAll('.vakaKart')].map(b => [b.dataset.vaka, b.classList.contains('acik'), b.disabled]), url: location.href, z: map.getZoom(), lab: map.hasLayer(labelLayer), top: showTopo }));
    ok(!(await say()).e.length, 'V preset yokken vaka işareti yok');
    await p.route(/presets\/index\.json/, r => r.fulfill({ contentType: 'application/json', body: '{"vakalar":["caldiran-1976","bozuk2","sade"]}' })); sanal.bozuk2 = '{'; sanal.sade = JSON.stringify({ lat: 39, lng: 35, zoom: 6 });
    await p.click('#btnVakaLib'); await p.waitForSelector('.vakaKart'); let v = await say(); ok(v.kart.length === 3 && v.kart.every(k => !k[1]) && v.kart[1][2] && !v.kart[0][2], 'V kartlar listelenir; bozuk dosya yalnız kendi kartını kapatır'); await p.click('[data-vaka="caldiran-1976"]');
    await p.waitForFunction(() => window.eqPreset && window.eqPreset.hazir && document.querySelectorAll('.vakaEtiket').length); await p.waitForTimeout(2500); v = await say();
    ok(v.url === KOK + '?preset=caldiran-1976', 'V karttan sonra adres tam olarak ?preset=<ad>', v.url); ok(v.e.length === 2 && v.kutu && v.lab && v.z === 9, 'V işaretler, bilgi kutusu ve etiket katmanı kendiliğinden', v.e.join(' | '));
    await p.click('#btnVakaLib'); await p.waitForSelector('.vakaKart.acik'); v = await say(); ok(v.kart[0][1] && !v.kart[2][1], 'V etkin vaka vurgulu'); await p.click('text=Bağlantıyı kopyala'); ok(await p.evaluate(() => navigator.clipboard.readText()) === KOK + '?preset=caldiran-1976', 'V kısa bağlantı kopyalanır');
    const k = await p.evaluate(() => klKisaLink()); ok(k.tur === 'preset' && await p.evaluate(() => { const D = klDurum(); return D.q.get('rsource') === 'usgs' && D.q.get('rto') === '2026-12-01' && D.q.get('zoom') === '9'; }), 'V adresten çıkarılan ayarlar yeni preset üretiminde korunur');
    await p.evaluate(() => { map.panBy([300, 0], { animate: false }); }); ok(/preset=caldiran-1976&lat=/.test((await say()).url), 'V harita kaydırılınca görünüm override olur');
    await p.evaluate(() => vakaAc('caldiran-1976')); await p.waitForTimeout(1200); ok(await p.evaluate(() => Math.abs(map.getCenter().lng - 43.9)) < 0.01, 'V etkin karta tıklamak görünüme döner');
    await p.evaluate(async () => { regionSource = 'emsc'; document.getElementById('regionDateFrom').value = ''; syncRegionURL(regionRect.getBounds(), { limit: 500, orderby: 'time' }); }); v = await say(); ok(!/preset=/.test(v.url) && /rto=2026-12-01/.test(v.url) && !/rfrom|rsource/.test(v.url) && !v.kart.some(k => k[1]), 'V kaldırılan ayar geri gelmez: preset düşer, vurgu kalkar', v.url.slice(22, 200));
    ok(!X.errs.length, 'V sayfa hatası yok', X.errs.join(' | ')); await X.ctx.close(); }
  // K — fay koridoru vakası ve çizim sırasında bilgi kutusu tıklaması
  { const X = await ac(KOK, { bolgesiz: 1 }), p = X.p, dosya = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'presets', 'caldiran-1976-koridor.json'), 'utf8'));
    await p.click('#btnVakaLib'); await p.waitForSelector('.vakaKart'); ok((await p.$$('.vakaKart')).length >= 2 && !(await p.$('.vakaKart:disabled')), 'K gerçek index.json: iki Çaldıran kartı da açılabilir'); await p.click('[data-vaka="caldiran-1976-koridor"]');
    await p.waitForFunction(() => window.eqPreset && window.eqPreset.hazir && document.querySelectorAll('.vakaEtiket').length); await p.waitForTimeout(2000);
    const v = await p.evaluate(() => ({ url: location.href, P: regionPolys()[0][0].map(l => l.lat + ',' + l.lng).join(';'), z: map.getZoom(), kutu: getComputedStyle(document.getElementById('vakaInfo')).position }));
    ok(v.url === KOK + '?preset=caldiran-1976-koridor' && v.z === dosya.zoom && v.kutu === 'absolute', 'K koridor kartı açılır, adres yalın'); ok(v.P === dosya.rpoly, 'K koridor geometrisi dosyayla birebir', v.P.split(';').length + ' köşe');
    const tik = async sec => { const r = await p.evaluate(s => { const b = document.querySelector(s).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, sec); await p.mouse.click(r[0], r[1]); };
    await p.evaluate(() => { setLitRegionMode('kor'); korTraceStart(); }); await tik('#vakaInfo'); const n0 = await p.evaluate(() => korCur.clicks.length); await p.mouse.click(700, 760); const n1 = await p.evaluate(() => korCur.clicks.length);
    ok(n0 === 0 && n1 === 1, 'K iz çizimi: bilgi kutusu tıklaması nokta eklemez, harita tıklaması ekler', n0 + ' → ' + n1); await tik('#vakaInfo button'); ok(await p.evaluate(() => !document.getElementById('vakaInfo') && korCur.clicks.length === 1), 'K çizim sürerken kutu × ile kapanır'); await p.evaluate(() => korTraceCancel());
    ok(!X.errs.length, 'K sayfa hatası yok', X.errs.join(' | ')); await X.ctx.close(); }
  // G — koridor aracı v2: varsayılan yuvarlak uç, boşluklu iki iz tek parça, D5 gidiş–dönüş, v1 D5 eski geometriyle, delikli bölge uyarısı
  { const X = await ac(KOK + '?preset=caldiran-1976', { bolgesiz: 1 }), p = X.p, F = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fay_izi_poligonu_tests', 'caldiran_1976_iz.json'), 'utf8')).iz;
    const kur = (izler, W, ek) => p.evaluate(([izler, W, ek]) => { if (litRegionMode !== 'kor') setLitRegionMode('kor'); korReset(true); korBuildSnapIndex(); korTraces = izler.map(l => ({ clicks: [l[0], l[l.length - 1]].map(q => ({ ll: q, snap: null })), line: l, bridges: 0, routed: 0 }));
      document.getElementById('korW').value = W; document.getElementById('korWMode').value = 'sabit'; Object.keys(ek || {}).forEach(k => document.getElementById(k).value = ek[k]); korBuild(); const P = korCurPolysLL();
      return { parca: P.length, delik: P.reduce((t, r) => t + r.length - 1, 0), A: korMeta.alan.km2, uc: korMeta.uc, surum: korMeta.surum, info: document.getElementById('litRegionInfo').innerText, D5: JSON.stringify(korMeta) }; }, [izler, W, ek]);
    ok(await p.evaluate(() => document.getElementById('korCap').value) === 'yuvarlak', 'G varsayılan uç yuvarlak');
    const c = await kur([F], 10); ok(c.parca === 1 && c.delik === 0 && c.uc === 'yuvarlak' && /-v2/.test(c.surum) && Math.abs(c.A - 591.95) < 0.05, 'G Çaldıran izi: tek parça, preset alanı', c.A);
    const i0 = [[39.2, 43.4], [39.2, 43.6]], i1 = [[39.19, 43.62], [39.1, 43.9]], b2 = await kur([i0, i1], 10, { korCap: 'duz', korP: '70' }); ok(b2.parca === 1 && b2.delik === 0, 'G ~2 km boşluklu iki iz düz uçta da tek parça');
    const yukle = D => p.evaluate(D => { korD5Load(JSON.parse(D), 'x.json'); return { A: korMeta.alan.km2, p: document.getElementById('korP').value, cap: document.getElementById('korCap').value, surum: korMeta.surum, fark: korMeta.yuklenen.fark_km2, parca: korCurPolysLL().length }; }, D);
    await kur([F], 10, { korCap: 'yuvarlak', korP: '50' }); const d = await yukle(b2.D5); ok(d.p === '70' && d.cap === 'duz' && Math.abs(d.fark) < 0.01, 'G v2 D5: üst pay ve uç biçimi geri gelir, alan aynı', JSON.stringify(d));
    const v1 = await p.evaluate(D => { const o = JSON.parse(D); o.surum = 'fault-trace-zonation-v1 (2026-11-23)'; const r = korZone(o.izler.map(t => t.iz), { W: 10, p: 0.7, cap: 'duz' }, polygonClipping, korGeod()); o.alan = { km2: areaKm2({ type: 'MultiPolygon', polys: r.polys }) }; return JSON.stringify(o); }, b2.D5), e = await yukle(v1);
    ok(/-v1/.test(e.surum) && e.parca === 2 && Math.abs(e.fark) < 0.01, 'G eski v1 D5 kaydı kendi geometrisiyle açılır', JSON.stringify(e));
    const h = await kur([[[39, 43.3], [39, 43.8], [39.4, 43.8], [39.4, 43.3], [39, 43.3]]], 5, { korCap: 'yuvarlak', korP: '50' }); ok(h.delik === 1 && /geniş iç boşluk/.test(h.info), 'G geniş halka içi korunur ve uyarı verilir');
    // Elips biçimi: geçiş, uç satırı, bilimsel not, D5 ve preset gidiş–dönüşü
    await kur([F], 20, { korCap: 'yuvarlak', korP: '50', korSekil: 'koridor' }); await p.evaluate(() => { const s = document.getElementById('korSekil'); s.value = 'elips'; s.dispatchEvent(new Event('change')); });
    const el = await p.evaluate(() => ({ m: korMeta, n: korCurPolysLL()[0][0].length, capRow: document.getElementById('korCapRow').style.display, not: document.getElementById('korSekilNot').textContent, info: document.getElementById('litRegionInfo').innerText }));
    ok(el.m.zon_bicimi === 'elips' && el.n === 128 && /-v3/.test(el.m.surum) && el.capRow === 'none' && Math.abs(el.m.alan.km2 - Math.PI * el.m.elips.L_eksen_km * 5) < 1, 'G elips: seçince aynı izle kurulur, alan πLW/4', el.m.alan.km2 + ' km²'); ok(/Kagan \(2002\)/.test(el.not) && /Wells & Coppersmith \(1994\)/.test(el.not) && /biçim: elips/.test(el.info), 'G elips: bilimsel not ve bilgi kutusu');
    await p.evaluate(() => litRegionCommitToQuery()); await p.waitForTimeout(800); const pj = await p.evaluate(() => ({ r: klPresetNesnesi(), P: regionPolys()[0][0].map(l => l.lat + ',' + l.lng).join(';') })); ok(pj.r.j && pj.r.j.rpoly === pj.P, 'G elips: preset kayıpsız');
    await kur([F], 10, { korSekil: 'koridor' }); const ed = await yukle(JSON.stringify(el.m)); ok(await p.evaluate(() => document.getElementById('korSekil').value) === 'elips' && /-v3/.test(ed.surum) && Math.abs(ed.fark) < 0.01, 'G elips: D5 geri yüklenir', JSON.stringify(ed));
    await yukle(v1); ok(await p.evaluate(() => document.getElementById('korSekil').value === 'koridor' && document.getElementById('korCapRow').style.display === ''), 'G eski kayıt koridor biçimine döner');
    await kur([F], 20, { korSekil: 'elips' }); await p.evaluate(() => { document.getElementById('litRegionKorUI').scrollIntoView(); }); await p.waitForTimeout(900); await p.screenshot({ path: SP + '/elips.png' });
    ok(!X.errs.length, 'G sayfa hatası yok', X.errs.join(' | ')); await X.ctx.close(); }
  // E — hatalar açılışı engellemez
  sanal.bozuk = '{ "lat": 39,'; sanal.eksik = '{"rminlat": 39}';
  for (const [ad, re] of [['yok-boyle', /bulunamadı/], ['bozuk', /JSON biçimi bozuk/], ['eksik', /sınırları eksik/], ['..%2Fgizli', /geçersiz ad/], ['%C3%A7al', /geçersiz ad/]]) { const X = await ac(KOK + '?preset=' + ad + '&zoom=7&lat=39&lng=43', { bolgesiz: 1 }); const t = await X.p.innerText('#presetUyari').catch(() => ''); const x = await durum(X.p); ok(re.test(t) && x.z === 7 && !/preset=/.test(x.url) && !X.errs.length, 'E ' + ad, t.split('\n')[0]); if (ad === 'yok-boyle') await X.p.screenshot({ path: SP + '/hata.png' }); await X.ctx.close(); }
  // F — sessionStorage kapalı; G — service worker açık; H — örnek dosya
  { const X = await ac(KOK + '?preset=kuril-cukuru-2026', { init: () => { Object.defineProperty(window, 'sessionStorage', { get() { throw new Error('kapalı'); } }); } }); ok((await durum(X.p)).P === a2.P, 'F sessionStorage yokken de açılır'); await X.ctx.close(); }
  { const X = await ac(KOK + '?preset=caldiran-1976', { sw: 1, bolgesiz: 1 }); await X.p.waitForTimeout(2500); await X.p.reload(); await X.p.waitForFunction(() => window.eqPreset && window.eqPreset.hazir); const x = await X.p.evaluate(() => ({ sw: !!navigator.serviceWorker.controller, k: regionRect.getBounds().toBBoxString(), s: regionSource, f: document.getElementById('regionDateFrom').value, l: document.getElementById('regionLimit').value, o: document.getElementById('regionOrder').value })); ok(x.sw && x.k === '43.58,38.95,44.21,39.3' && x.s === 'usgs' && x.f === '1976-01-01' && x.l === '20000' && x.o === 'time', 'G/H örnek preset, service worker etkin', JSON.stringify(x)); await X.ctx.close(); }
  ok(!A.errs.length, 'A sayfa hatası yok', A.errs.join(' | ')); await b.close(); console.log(kaldi ? `\n${kaldi} kaldı` : '\nhepsi geçti'); process.exit(kaldi ? 1 : 0); })();
