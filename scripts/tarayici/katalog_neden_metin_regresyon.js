// Tarayıcı regresyonu — C4 (PR #122 bağımsız incelemesi D4): bölge kataloğu "sınırda / eksik" olduğunda üç uyarı
// metni (csRenderDiag, lpKapsamMetni, korShowCounts) DOĞRU NEDENİ söylüyor mu. Yalnız metin; hesap denetlenmez.
// Ağ gerekmez (yalnız yerel sunucu + leaflet paketleri). Durumlar, sorgu sonrası global değişkenler doğrudan
// ayarlanarak kurulur (regionCapped, regionOrderUsed, regionChunkInfo):
//  N0 sınırda değil                         → neden null; üç metinde sınır uyarısı yok
//  N1 tek sorgu limite takıldı (time)       → 'limit'; korShowCounts "bbox sorgu limitine takıldı"; csDiag'da parça uyarısı yok
//  N2 parçalı USGS, bir parça 20.000'de      → 'parca-siniri'; üç metin "20.000 … sınırına ulaştı", "bbox" yok
//  N3 parçalı EMSC, parça indirilemedi       → 'emsc-eksik'; üç metin "EMSC … indirilemedi", "20.000" ve "bbox" yok
// Ortam: LB, PORT; BEKLENEN=eski → çıkış kodu her zaman 0 (önceki sürümü belgelemek için).
// Kullanım: LB=/tmp/lb PORT=8781 node scripts/tarayici/katalog_neden_metin_regresyon.js
const { chromium } = require('playwright');
const LB = process.env.LB, PORT = process.env.PORT || '8781', ESKI = process.env.BEKLENEN === 'eski';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ serviceWorkers: 'block' }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  if (ctx.routeWebSocket) await ctx.routeWebSocket(/./, ws => ws.close());
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js', contentType: 'application/javascript' }));
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css', contentType: 'text/css' }));
  await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js', contentType: 'application/javascript' }));
  await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet/.test(u.href), r => r.abort());
  await p.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof csRenderDiag === 'function' && typeof map !== 'undefined' && map._loaded, null, { timeout: 60000 });
  const durumlar = [
    { ad: 'N0', capped: false, order: 'time', chunk: null },
    { ad: 'N1', capped: true, order: 'time', chunk: null },
    { ad: 'N2', capped: true, order: 'chunked', chunk: { anyCapped: true, eksik: null } },
    { ad: 'N3', capped: true, order: 'chunked', chunk: { provider: 'emsc', complete: false, anyCapped: true } },
  ];
  const o = await p.evaluate(ds => {
    regionRect = L.rectangle([[40.4, 28.8], [41.0, 29.6]]).addTo(map);
    regionWindowStart = new Date('2020-01-01T00:00:00Z'); regionWindowEnd = new Date('2020-12-31T23:59:59Z');
    csSteps = [{ start: '2020-01-01', mc: '2.0' }];
    const evs = Array.from({ length: 400 }, (_, i) => ({ time: new Date(Date.parse('2020-01-02T00:00:00Z') + i * 21 * 3600e3), mag: 2 + (i % 25) / 10, lat: 40.6, lon: 29.1, dep: 10 }));
    let kk = document.getElementById('korKatSay'); if (!kk) { kk = document.createElement('div'); kk.id = 'korKatSay'; document.body.appendChild(kk); }
    const km = { sorgular: [], alan: { km2: 1000 }, genislik: { W_toplam_km: 10 }, karsilastirma: null };
    return ds.map(d => {
      regionCapped = d.capped; regionOrderUsed = d.order; regionChunkInfo = d.chunk; regionEvents = evs;
      const cs = csBuild(evs); csRenderDiag(cs);
      korMeta = km; regionRect._eqKor = km; regionPolyCounts = { bbox: 400, ic: 300, dis: 100 }; korShowCounts();
      const neden = typeof bolgeKatalogNedeni === 'function' ? bolgeKatalogNedeni() : '(yok)';
      const lp = lpKapsamMetni({ n: 400, kaynak: d.chunk && d.chunk.provider === 'emsc' ? 'EMSC' : 'USGS', bas: regionWindowStart, bit: regionWindowEnd, magMin: '',
        sinir: 20000, sinirda: !!regionCapped, parcali: regionOrderUsed === 'chunked', neden: neden === '(yok)' ? undefined : neden, ilk: null, son: null });
      return { ad: d.ad, neden, cs: document.getElementById('csDiag').textContent, kor: kk.textContent, lp: lp.replace(/<[^>]+>/g, '') };
    });
  }, durumlar);
  const sonuc = []; let hata = 0;
  const has = (t, re) => re.test(t);
  const kosul = {
    N0: x => x.neden === null && !has(x.cs, /20\.000|indirilemedi|limite takıldı/) && !has(x.kor, /limitine|sınırına|indirilemedi/) && !has(x.lp, /sınırına ulaştı|indirilemedi/),
    N1: x => x.neden === 'limit' && has(x.kor, /bbox sorgu limitine takıldı/) && !has(x.cs, /Parçalı (USGS|EMSC)/),
    N2: x => x.neden === 'parca-siniri' && has(x.cs, /Parçalı USGS sorgusunda bir parça 20\.000 kayıt sınırına ulaştı/) && has(x.kor, /bir parça 20\.000 sınırına ulaştı/) && !has(x.kor, /bbox sorgu limitine/)
      && has(x.lp, /20\.000 kayıt sınırına ulaştı ve bölünemedi/),
    N3: x => x.neden === 'emsc-eksik' && has(x.cs, /Parçalı EMSC sorgusunda bazı parçalar indirilemedi/) && !has(x.cs, /20\.000/) && has(x.kor, /parçalı EMSC sorgusu eksik/) && !has(x.kor, /bbox sorgu limitine|20\.000/)
      && has(x.lp, /EMSC sorgusunda bazı parçalar indirilemedi/) && !has(x.lp, /20\.000/),
  };
  for (const x of o) {
    const g = kosul[x.ad](x); if (!g) hata++;
    sonuc.push({ durum: x.ad, neden: x.neden, csDiag_sinir: (x.cs.match(/🔴 Parçalı[^🔴⚠ℹ✓]*/) || [''])[0].slice(0, 140), kor: x.kor.replace(/\s+/g, ' ').slice(0, 200),
      lp: (x.lp.match(/⚠[^⚠]*?(eksik olabilir|katalog eksik[^.]*)/) || [''])[0].slice(0, 160), sonuc: g ? 'GEÇTİ' : 'KALDI' });
  }
  sonuc.push({ durum: 'E sayfa hatası yok', sonuc: errs.length ? 'KALDI' : 'GEÇTİ', hatalar: errs.slice(0, 3) }); if (errs.length) hata++;
  await b.close();
  console.log(JSON.stringify(sonuc, null, 1));
  process.exit(ESKI ? 0 : hata ? 1 : 0);
})();
