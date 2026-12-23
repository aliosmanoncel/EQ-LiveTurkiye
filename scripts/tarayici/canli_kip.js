// Tarayıcı testi (CI dışı, elle): sabit ve canlı vaka, bölge değişimi, geç yanıt, başarısız sorgu, Fault Trace, Reasenberg (2026-12-23).
// Ağ gerekmez. EMSC yanıtı SAHTEDİR: Muradiye referans dosyasının satırları + 23 Aralık'a (referans penceresinin dışına) 14 YAPAY olay; tarih, büyüklük ve kutu süzgeci uygulanır.
// Gerçek EMSC davranışının kanıtı değildir. Saat 2026-12-23 15:10 UTC'ye sabitlenir.
// Ortam: LB = leaflet-1.9.4, leaflet.heat-0.2.0, qrcode-generator-1.4.4 klasörleri; SP = çıktı klasörü; KOK = sunulan depo (varsayılan http://localhost:8772/);
// CHROME = tarayıcı yolu (isteğe bağlı). Kullanım: LB=/tmp/lb SP=/tmp/sp node scripts/tarayici/canli_kip.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); const { LB, SP } = process.env, KOK = process.env.KOK || 'http://localhost:8772/';
let gecti = 0, kaldi = 0; const ok = (c, m, ek) => { c ? gecti++ : kaldi++; console.log((c ? 'ok   ' : 'FAIL ') + m + (ek !== undefined ? '  [' + (typeof ek === 'string' ? ek : JSON.stringify(ek)) + ']' : '')); };
const SIMDI = Date.UTC(2026, 11, 23, 15, 10), REF = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'izleme', 'referans', 'muradiye-ercis-koridor.json'), 'utf8'));
const SATIR = REF.satirlar.concat(Array.from({ length: 14 }, (_, i) => `yapay_${i}|${new Date(SIMDI - (i + 1) * 36e5).toISOString()}|${(38.93 + i / 1000).toFixed(4)}|43.7200|7.0|AFAD|EMSC-RTS|AFAD|${i}|ml|${(1.1 + (i % 9) / 10).toFixed(1)}|AFAD|YAPAY`))
  .map(l => { const a = l.split('|'); return { l, a, t: Date.parse(/Z$/.test(a[1]) ? a[1] : a[1] + 'Z'), lat: +a[2], lon: +a[3], m: +a[10] }; }).sort((a, b) => b.t - a.t);
const emsc = u => { const q = new URL(u).searchParams, z = k => Date.parse(q.get(k) + (/Z$/.test(q.get(k)) ? '' : 'Z')), n = (k, d) => q.get(k) ? +q.get(k) : d, mm = n('minmagnitude', n('minmag', -9));
  const E = SATIR.filter(e => e.t >= z('starttime') && e.t <= z('endtime') && e.lat >= n('minlat', -90) && e.lat <= n('maxlat', 90) && e.lon >= n('minlon', -180) && e.lon <= n('maxlon', 180) && e.m >= mm);
  return q.get('format') === 'json' ? JSON.stringify({ type: 'FeatureCollection', features: E.map(e => ({ type: 'Feature', id: e.a[0], geometry: { type: 'Point', coordinates: [e.lon, e.lat, -e.a[4]] }, properties: { unid: e.a[0], time: new Date(e.t).toISOString(), lat: e.lat, lon: e.lon, depth: +e.a[4], mag: e.m, magtype: e.a[9], auth: e.a[5], flynn_region: e.a[12], lastupdate: new Date(e.t).toISOString() } })) })
    : '#EventID|Time|Latitude|Longitude|Depth/km|Author|Catalog|Contributor|ContributorID|MagType|Magnitude|MagAuthor|EventLocationName\n' + E.map(e => e.l).join('\n'); };
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), hatalar = [];
  const ac = async sorgu => { const ctx = await b.newContext({ viewport: { width: 1500, height: 1000 }, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] }), kural = { f: null }; await ctx.clock.setFixedTime(SIMDI);
    const js = f => r => r.fulfill({ path: LB + f, contentType: /css$/.test(f) ? 'text/css' : 'application/javascript', headers: { 'access-control-allow-origin': '*' } });
    await ctx.route(u => !u.href.startsWith(KOK), async r => { const u = r.request().url();
      if (/leaflet\.js$/.test(u)) return js('/leaflet-1.9.4/dist/leaflet.js')(r); if (/leaflet\.css$/.test(u)) return js('/leaflet-1.9.4/dist/leaflet.css')(r); if (/leaflet-heat/.test(u)) return js('/leaflet.heat-0.2.0/dist/leaflet-heat.js')(r); if (/qrcode/.test(u)) return js('/qrcode-generator-1.4.4/qrcode.js')(r);
      if (/seismicportal\.eu\/fdsnws\/event\/1\/query/.test(u)) { const x = kural.f && await kural.f(u); if (x === 'hata') return r.fulfill({ status: 503, body: '' }).catch(() => {}); return r.fulfill({ contentType: 'text/plain', body: emsc(u), headers: { 'access-control-allow-origin': '*' } }).catch(() => {}); }
      return r.abort(); });
    const p = await ctx.newPage(); p.on('pageerror', e => hatalar.push(sorgu + ': ' + e.message)); await p.goto(KOK + sorgu, { waitUntil: 'commit' }).catch(() => {}); await hazir(p); return { p, ctx, kural }; };
  const hazir = async p => { await p.waitForFunction(() => window.eqPreset && document.readyState === 'complete' && typeof regionEvents !== 'undefined' && (window.eqPreset.hazir || !/preset=/.test(location.search)) && (!regionRect || (!regionLoading && regionWindowStart)), null, { timeout: 60000 }); await p.waitForTimeout(300); };
  const bitti = async p => { await p.waitForTimeout(100); await p.waitForFunction(() => !regionLoading, null, { timeout: 30000 }); await p.waitForTimeout(150); };
  const D = p => p.evaluate(() => { const y = id => { const e = document.getElementById(id); return e && getComputedStyle(e).display !== 'none' ? e.textContent : null; }; return { N: regionEvents.length, url: location.search, vaka: !!document.getElementById('vakaInfo'), etiket: document.querySelectorAll('.vakaEtiket').length, satir: y('vakaPencere'), olay: y('vakaOlay'), not: y('regionTarihNot'),
    from: document.getElementById('regionDateFrom').value, to: document.getElementById('regionDateTo').value, gun: regionWindowStart && Math.round((regionWindowEnd - regionWindowStart) / 864e5), saat: hours, izle: y('izlePanel'), anahtar: y('izleAnahtar'), yukleniyor: regionLoading, preset: window.eqPreset.ad }; });
  const yazT = async (p, id, v) => { await p.evaluate(([i, x]) => { const e = document.getElementById(i); e.value = x; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); }, [id, v]); await bitti(p); };
  const dugme = async (p, h) => { await p.evaluate(x => document.querySelector(`.tbtn[data-h="${x}"]`).click(), h); await bitti(p); };
  const daire = p => p.evaluate(() => { litRegionLayer = L.circle([38.95, 43.7], { radius: 30000 }).addTo(map); litRegionCommitToQuery(); });
  const M = '?preset=muradiye-ercis-koridor';

  // A — sabit vaka
  let X = await ac(M), p = X.p, d = await D(p);
  ok(d.N === 526 && /beklenen 526\) ✓/.test(d.olay) && /dondurulmuş referans/.test(d.olay), 'A1 sabit vaka: N = 526, donmuş kaynak', d.olay); ok(/^Vakanın sabit penceresi: 2025-12-22 – 2026-12-22/.test(d.satir), 'A2 sabit pencere satırı', d.satir);
  await dugme(p, 24); d = await D(p); ok(d.N === 526, 'A3 24 saat düğmesi sabit vakayı değiştirmez', d.N);
  await p.evaluate(() => toggleRegionDecluster()); await p.waitForTimeout(600);
  const kat = (m, k) => p.evaluate(([a, c]) => { catPick('m', a); catPick('k', c); return { ham: regionEvents.length, analiz: applyGk74Filter(regionEvents).length, etiket: catLabel() }; }, [m, k]);
  let k = await kat('gk74', 'ind'); ok(k.ham === 526 && k.analiz === 44, 'A4 GK74 + Independent: 526 → 44', k);
  await p.evaluate(() => document.getElementById('btnRegionRb').click()); await p.waitForFunction(() => window.__rbDyn && window.__rbDyn.result && !window.__rbDyn.busy, null, { timeout: 240000 });
  const ri = await kat('rb', 'ind'), rd = await kat('rb', 'dep'), rr = await kat('rb', 'raw'); ok([ri, rd, rr].every(x => x.ham === 526) && ri.analiz < 526 && rd.analiz < 526 && ri.analiz !== rd.analiz && ri.analiz + rd.analiz === 526 && rr.analiz === 526, 'A5 Reasenberg: N sabit; Independent + Dependent = ham', { bagimsiz: ri, bagimli: rd, ham: rr }); await X.ctx.close();
  // B — özel tarih, geri alma, yarım tarih devri
  X = await ac(M); p = X.p; await yazT(p, 'regionDateFrom', '2026-12-19'); d = await D(p); ok(d.N === 463 && /^Özel tarih aralığı aktif: 2026-12-19/.test(d.satir) && /^Özel tarih aralığı/.test(d.not), 'B1 başlangıç 19 Aralık: 463, özel satırı', [d.N, d.satir]);
  await yazT(p, 'regionDateFrom', '2025-12-22'); d = await D(p); ok(d.N === 526 && /dondurulmuş referans/.test(d.olay), 'B2 tarih geri alındı: 526 ve donmuş kaynak', d.olay);
  await yazT(p, 'regionDateFrom', '2026-12-19'); await daire(p); await bitti(p); d = await D(p);
  ok(d.from === '2026-12-19' && d.to === '' && !d.vaka && !d.etiket, 'B3 yarım tarih: vakanın bitişi yeni daireye geçmez, eski kart ve işaret kalmaz', [d.from, d.to, d.vaka, d.etiket]); ok(/^Özel başlangıç tarihi aktif: 2026-12-19/.test(d.not || ''), 'B4 uyarı vaka kutusu olmadan görünür', d.not); await X.ctx.close();
  // C — yeni bölgeler
  for (const [ad, f] of [['Circle', daire], ['User-defined Polygon', q => q.evaluate(() => { litRegionLayer = L.polygon([[38.8, 43.4], [39.2, 43.5], [39.1, 44.0], [38.8, 43.9]]).addTo(map); litRegionLayer._eqUserPoly = true; litRegionCommitToQuery(); })],
    ['Fault Trace', async q => { await q.evaluate(async () => { map.setView([39.0, 43.7], 10, { animate: false }); document.getElementById('korSnap').checked = false; korTraceStart(); });
      const kutu = await q.evaluate(() => { const r = map.getContainer().getBoundingClientRect(); return [[39.02, 43.55], [39.05, 43.7], [39.06, 43.85]].map(l => { const c = map.latLngToContainerPoint(l); return [r.left + c.x, r.top + c.y]; }); });
      await q.evaluate(P => { const el = map.getContainer().querySelector('.leaflet-pane'); P.forEach(([x, y]) => ['pointerdown', 'click'].forEach(t => el.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, clientX: x, clientY: y })))); }, kutu);
      const iz = await q.evaluate(() => { const n = korCur.clicks.length; korTraceFinish(); document.getElementById('btnKorBuild').click(); return { nokta: n, poligon: !!(litRegionLayer && litRegionLayer._eqKor) }; }); ok(iz.nokta === 3 && iz.poligon, 'C  Fault Trace: iz çizildi, poligon oluştu', iz); await q.evaluate(() => document.getElementById('btnLitRegionQuery').click()); }]]) {
    X = await ac(M); p = X.p; await f(p); await bitti(p); d = await D(p); ok(d.N > 0 && !d.vaka && !d.etiket && !d.from && !d.to && d.gun === 90 && !d.not && !/preset=|rfrom=|rto=/.test(d.url), `C  ${ad} → sorgu: eski kart yok, 90 gün, tarih devri yok`, [d.N, d.gun, d.vaka, d.from, d.to]); await X.ctx.close(); }
  // E — canlı kip, düğmeden
  X = await ac(M); p = X.p; await p.evaluate(() => toggleVakaLib()); await p.waitForFunction(() => document.querySelectorAll('.vakaKart').length >= 6);
  const say = await p.evaluate(() => ({ kart: document.querySelectorAll('.vakaKart').length, canli: [...document.querySelectorAll('#vakaLibBox button')].filter(x => /Canlı aç/.test(x.textContent)).length })); ok(say.canli === say.kart, 'E1 EMSC/USGS vakalarının hepsinde "Canlı aç"', say);
  await Promise.all([p.waitForNavigation({ waitUntil: 'commit' }), p.evaluate(() => { const c = document.querySelector('.vakaKart[data-vaka="muradiye-ercis-koridor"]'); c.nextSibling.click(); })]); await hazir(p); await p.waitForTimeout(3000); d = await D(p);
  ok(/kip=canli/.test(d.url) && d.gun === 90 && /^Canlı pencere: 2026-09-24 – 2026-12-23 \(UTC\), sorgu 15:10 UTC/.test(d.satir) && !/beklenen/.test(d.olay), 'E2 canlı kip: son 90 gün', [d.N, d.url, d.satir, d.olay]); ok(/^Analiz/.test((d.anahtar || '').trim()) && /aynı pencereyi kullanır/.test(d.izle), 'E3 izleme paneli: aynı pencere'); const n90 = d.N;
  await p.screenshot({ path: SP + '/canli_90g.png' });
  await dugme(p, 24); d = await D(p); ok(d.gun === 1 && d.N > 9 && d.N < 50 && d.N < n90, 'E4 24 saat: pencere düğmeyi izler', [n90, d.N]);
  const mc = async () => p.evaluate(() => document.getElementById('regionInfo').textContent.match(/(Mc\/b|Auto-Mc)[^·]*/)[0].slice(0, 120)); console.log(`     24 saat, N = ${d.N} → ` + await mc());
  await p.evaluate(() => { const z = regionEvents.slice(0, 9); regionEvents = z; renderRegionInfo(); }); ok(/N=9 \(min\. 10 olay gerekir\)/.test(await mc()), 'E5 asgari N denetimi canlı kipte çalışır (N = 9)', await mc()); ok(/Mc hesaplanmadı \(N < 50\)/.test(d.izle), 'E6 izleme paneli: N < 50 iken Mc yok');
  await p.evaluate(() => vakaAdresTest = window.eqPreset.adres()); const kopya = await p.evaluate(() => vakaAdresTest); ok(/preset=muradiye-ercis-koridor/.test(kopya) && /kip=canli/.test(kopya), 'E7 kopyalanan bağlantı ve kisaAdres kipi korur', kopya);
  await p.reload({ waitUntil: 'commit' }); await hazir(p); d = await D(p); ok(/kip=canli/.test(d.url) && /^Canlı pencere/.test(d.satir), 'E8 yenilemede kip korunur', d.url);
  await yazT(p, 'regionDateFrom', '2026-12-19'); await p.waitForTimeout(2600); d = await D(p); ok(/^Özel başlangıç tarihi/.test(d.satir) && !/aynı pencereyi/.test(d.izle) && /^Referans/.test((d.anahtar || '').trim()), 'E9 canlı kipte tarih girilince panel metni değişir', [d.satir, (d.anahtar || '').trim().slice(0, 40)]);
  await yazT(p, 'regionDateFrom', ''); await p.waitForTimeout(2600); d = await D(p); ok(/aynı pencereyi/.test(d.izle) && /^Canlı pencere/.test(d.satir || ''), 'E10 tarih silinince metin geri gelir', d.satir);
  // Kendi vakam olarak kaydet
  const kv = await p.evaluate(() => { vakaForm = { baslik: 'Canlı deneme', not: '' }; vakaKaydet(); return JSON.parse(localStorage.getItem('eqliveVakalar')).vakalar[0].j; }); ok(!('_olay_sayisi' in kv) && !kv.rfrom && !kv.rto && !('kip' in kv) && !('izle' in kv) && !('_inceleme' in kv), 'E11 canlı kipten kaydedilen vakada _olay_sayisi, tarih ve kip yok', Object.keys(kv).filter(x => x !== 'rpoly'));
  await p.evaluate(() => toggleVakaLib()); await p.waitForFunction(() => document.querySelectorAll('.vakaKart').length >= 7); await Promise.all([p.waitForNavigation({ waitUntil: 'commit' }), p.evaluate(() => document.querySelector('.vakaKart[data-vaka="muradiye-ercis-koridor"]').click())]); await hazir(p); await p.waitForTimeout(500); d = await D(p); ok(!/kip=/.test(d.url) && d.N === 526 && /dondurulmuş/.test(d.olay), 'E12 canlı kipteyken aynı vakanın kartı sabit sürüme döner', [d.url, d.N]);
  await X.ctx.close();
  X = await ac(M + '&kip=canli&izle=1'); p = X.p; await p.evaluate(() => mapViewCommitToQuery()); await bitti(p); await p.waitForTimeout(2600); await yazT(p, 'regionDateFrom', '2026-12-19'); await p.waitForTimeout(2600); d = await D(p);
  ok(!/kip=|preset=/.test(d.url) && !d.vaka && !/aynı pencereyi/.test(d.izle), 'E13 canlı kipte yeni bölge: kip düşer, tarih girilince panel "aynı pencere" demez', d.url.slice(0, 60)); await X.ctx.close();
  // F — geç yanıt, başarısız sorgu, yükleme sırasında kaldırma
  X = await ac(M); p = X.p; X.kural.f = u => /starttime=2026-12-19/.test(u) && /format=text/.test(u) ? new Promise(r => setTimeout(r, 2500)) : null;
  await p.evaluate(() => { const e = document.getElementById('regionDateFrom'); e.value = '2026-12-19'; reapplyRegionQuery(); }); await p.waitForTimeout(200); await p.evaluate(() => { document.getElementById('regionDateFrom').value = '2026-12-21'; reapplyRegionQuery(); }); await p.waitForTimeout(1200); const ilk = (await D(p)).N; await p.waitForTimeout(2500); d = await D(p); ok(ilk === 223 && d.N === 223, 'F1 geç gelen 19 Aralık yanıtı 21 Aralık sonucunu ezmez', [ilk, d.N]);
  const once = d; X.kural.f = u => /format=text/.test(u) ? 'hata' : null; await yazT(p, 'regionDateFrom', '2026-12-20'); d = await D(p); ok(d.url === once.url && d.N === 223 && /tamamlanamadı/.test(d.olay) && !d.satir, 'F2 başarısız sorgu: adres ve ekran önceki sonuçta kalır, "tamamlanamadı" yazar', [d.url, d.N, d.olay]);
  X.kural.f = u => /format=text/.test(u) ? new Promise(r => setTimeout(r, 1200)) : null; await p.evaluate(() => { reapplyRegionQuery(); }); await p.waitForTimeout(150); await p.evaluate(() => regionDeselect()); const hemen = await D(p); await p.waitForTimeout(2000); d = await D(p); const ds = await p.evaluate(() => [document.getElementById('regionInfo').textContent, document.getElementById('btnRegionDecluster').textContent, typeof sonDurum !== 'undefined' && sonDurum ? sonDurum[0] : '']);
  ok(!hemen.yukleniyor && !d.yukleniyor && d.N === 0 && !d.vaka && ds[0] === '' && !/yükleniyor|getiriliyor|indiriliyor/.test(ds.join(' ')), 'F3 sorgu sürerken bölge kaldırıldı: "yükleniyor" kalmaz, yanıt yazılmaz', ds); await X.ctx.close();
  X = await ac(M + '&lang=en'); d = await D(X.p); ok(/^Fixed case window/.test(d.satir), 'G  İngilizce satır', d.satir); await X.ctx.close();
  ok(!hatalar.length, 'sayfa hatası yok', hatalar.slice(0, 5)); console.log(`\n${gecti} geçti, ${kaldi} kaldı`); await b.close(); process.exit(kaldi ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
