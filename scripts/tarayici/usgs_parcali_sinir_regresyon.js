// Tarayıcı regresyonu — USGS parçalı sorgu: olay kaybı / çift kayıt / son sayım (PR #122 düzeltme 2 ve 3).
// Ağ gerekmez. Sahte USGS servisi GERÇEK servisin zaman anlamını taklit eder: starttime ve endtime SANİYEYE AŞAĞI
// yuvarlanır ve bitiş kapsayıcıdır — bir olay t (ms) sorguya girer ⇔ floor_s(start) ≤ t ≤ floor_s(end).
// (Canlı USGS sınaması, 2026-12-14: bitiş = olay anı .613 → 0 olay; başlangıç = olay + 1 ms → 1 olay.)
// Her senaryoda: alınan benzersiz olay kümesi = sahte veri tabanının [T0, T1] kümesi mi (kayıp yok, yabancı yok),
// birleştirilmiş − benzersiz = atılan çift, eksik indirme bayrağı (anyCapped / eksik) doğru mu.
// Senaryolar:
//  U1 N=40.000 rastgele ms, doğru sayım                  → kayıp 0, bayrak yok
//  U2 ilk bölme noktası .999 ms'ye düşecek T1 + o saniyede 50 olay → kayıp 0 (eski düzende 50'ye yakın kayıp)
//  U3 yeni bölme noktasının tam anında (m.000) 20 olay     → kayıp 0, çiftler eventid ile atılır
//  U4 N=25.000, sayım %60 (yeniden bölme yolu)             → kayıp 0
//  U5 N=100.000, doğru sayım                               → kayıp 0
//  U6 25.000 olay 90 dk içinde, sayım %60                  → kayıp 0
//  U7 N=30.000, sayım servisi hep 0                        → sessiz kabul YOK: hata ya da eksik bayrağı
//  U8 N=40.000, yalnız bir alt aralığın sayımı 0           → sessiz kabul YOK: eksik bayrağı
//  U9 boş bölge (gerçekten 0 olay)                         → hata yok, bayrak yok, 0 olay
//  C1 (PR #122 D1) — sayım 0 iken doğrulama sorgusu başarısız / sayım yanıtı geçersiz → açık HATA (sessiz boş katalog yok):
//  U10 sayım 0 + doğrulama sorgusu HTTP 503                → hata
//  U11 sayım 0 + doğrulama sorgusu ağ hatası (bağlantı koptu) → hata
//  U14 sayım 0 + doğrulama yanıtı JSON değil               → hata
//  U15 sayım 0 + doğrulama yanıtında features dizisi yok   → hata
//  U16 sayım yanıtında count sayısal değil ("12")          → hata
//  U17 boş bölge, doğrulama sorgusu HTTP 204 (FDSN nodata)  → hata yok, 0 olay (gerçekten boş bölge)
// Ortam: LB, PORT; BEKLENEN=eski → çıkış kodu her zaman 0 (önceki sürümü belgelemek için).
const { chromium } = require('playwright');
const LB = process.env.LB, PORT = process.env.PORT || '8781', ESKI = process.env.BEKLENEN === 'eski';
const T0 = Date.parse('2020-01-01T00:00:00Z'), T1 = Date.parse('2020-12-31T23:59:59Z');
function rng(seed) { let s = seed >>> 0; return () => ((s = (1664525 * s + 1013904223) >>> 0) / 4294967296); }
const tamSaniyeOrta = (a, b) => Math.floor((a + (b - a) / 2) / 1000) * 1000;
const U2_T1 = T0 + 2 * (157680000 * 1000 / 1000 + 999) + 0;   // ilk eski orta = T0 + 157.680.999 ms → .999
function senaryolar() {
  const r = rng(7), uni = (n, a, b) => Array.from({ length: n }, () => a + Math.floor(r() * (b - a)));
  const oldMidU2 = T0 + Math.floor((U2_T1 - T0) / 2);
  const s = [
    { ad: 'U1 N=40.000 rastgele ms, doğru sayım', t: uni(40000, T0, T1), oran: 1, t0: T0, t1: T1 },
    { ad: 'U2 bölme noktası .999 + o saniyede 50 olay', t: [...uni(40000, T0, U2_T1), ...Array.from({ length: 50 }, (_, i) => oldMidU2 - 998 + i * 19)], oran: 1, t0: T0, t1: U2_T1, not: `eski orta ${new Date(oldMidU2).toISOString()}` },
    { ad: 'U3 yeni bölme noktasının tam anında 20 olay', t: [...uni(40000, T0, T1), ...Array(20).fill(tamSaniyeOrta(T0, T1))], oran: 1, t0: T0, t1: T1 },
    { ad: 'U4 N=25.000, sayım %60', t: uni(25000, T0, T1), oran: 0.6, t0: T0, t1: T1 },
    { ad: 'U5 N=100.000, doğru sayım', t: uni(100000, T0, T1), oran: 1, t0: T0, t1: T1 },
    { ad: 'U6 25.000 olay 90 dk içinde, sayım %60', t: uni(25000, T0 + 200 * 864e5, T0 + 200 * 864e5 + 90 * 60e3), oran: 0.6, t0: T0, t1: T1 },
    { ad: 'U7 N=30.000, sayım hep 0', t: uni(30000, T0, T1), oran: 0, t0: T0, t1: T1, eksikBeklenir: true },
    { ad: 'U8 N=40.000, ilk yarının ikinci çeyreği sayımı 0', t: uni(40000, T0, T1), oran: 1, sifirAralik: [T0 + 91 * 864e5, T0 + 183 * 864e5], t0: T0, t1: T1, eksikBeklenir: true },
    { ad: 'U9 boş bölge', t: [], oran: 1, t0: T0, t1: T1 },
    { ad: 'U10 sayım 0 + doğrulama HTTP 503', t: uni(1000, T0, T1), oran: 0, prob: '503', t0: T0, t1: T1, hataBeklenir: true },
    { ad: 'U11 sayım 0 + doğrulama ağ hatası', t: uni(1000, T0, T1), oran: 0, prob: 'abort', t0: T0, t1: T1, hataBeklenir: true },
    { ad: 'U14 sayım 0 + doğrulama JSON değil', t: uni(1000, T0, T1), oran: 0, prob: 'badjson', t0: T0, t1: T1, hataBeklenir: true },
    { ad: 'U15 sayım 0 + features yok', t: uni(1000, T0, T1), oran: 0, prob: 'nofeatures', t0: T0, t1: T1, hataBeklenir: true },
    { ad: 'U16 count sayısal değil', t: uni(1000, T0, T1), oran: 1, countBozuk: true, t0: T0, t1: T1, hataBeklenir: true },
    { ad: 'U17 boş bölge, doğrulama 204', t: [], oran: 1, prob: '204', t0: T0, t1: T1 },
  ];
  s.forEach(x => x.t.sort((a, b) => a - b));
  return s;
}
(async () => {
  const b = await chromium.launch(); const sonuc = []; let hata = 0;
  for (const s of senaryolar()) {
    const tt = s.t, N = tt.length;
    const ctx = await b.newContext({ serviceWorkers: 'block' }); const p = await ctx.newPage(); p.on('dialog', d => d.accept());
    if (ctx.routeWebSocket) await ctx.routeWebSocket(/./, ws => ws.close());
    await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js', contentType: 'application/javascript' }));
    await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css', contentType: 'text/css' }));
    await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js', contentType: 'application/javascript' }));
    let nQuery = 0, nCount = 0;
    await ctx.route(u => /earthquake\.usgs\.gov\/fdsnws/.test(u.href), r => {
      const u = new URL(r.request().url()), q = u.searchParams;
      const a = Math.floor(Date.parse(q.get('starttime')) / 1000) * 1000, z = Math.floor(Date.parse(q.get('endtime')) / 1000) * 1000;   // saniye yuvarlaması
      let lo = 0, hi = N; while (lo < hi) { const m = (lo + hi) >> 1; if (tt[m] < a) lo = m + 1; else hi = m; }
      const idx = []; for (let i = lo; i < N && tt[i] <= z; i++) idx.push(i);
      if (/\/count/.test(u.pathname)) {
        nCount++;
        let c = Math.round(idx.length * s.oran);
        if (s.sifirAralik && a >= s.sifirAralik[0] && z <= s.sifirAralik[1]) c = 0;
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ count: s.countBozuk ? String(c) : c }) });
      }
      if (s.prob && q.get('limit') === '1') {                    // C1: sayım 0 sonrası doğrulama sorgusu
        nQuery++;
        if (s.prob === '503') return r.fulfill({ status: 503, contentType: 'text/plain', body: 'Service Unavailable' });
        if (s.prob === 'abort') return r.abort('connectionreset');
        if (s.prob === 'badjson') return r.fulfill({ status: 200, contentType: 'text/html', body: '<html>bakım</html>' });
        if (s.prob === 'nofeatures') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ type: 'FeatureCollection' }) });
        if (s.prob === '204') return r.fulfill({ status: 204, body: '' });
      }
      nQuery++; const lim = +(q.get('limit') || 20000), sec = idx.slice(0, lim);
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ type: 'FeatureCollection', features: sec.map(i => ({ id: 'e' + i,
        properties: { mag: 2 + (i % 30) / 10, magType: 'mb', time: tt[i], net: 'us', type: 'earthquake' }, geometry: { coordinates: [29, 40.6, 10] } })) }) });
    });
    await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet|earthquake\.usgs\.gov\/fdsnws/.test(u.href), r => r.abort());
    await p.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof fetchUsgsChunked === 'function' && typeof map !== 'undefined' && map._loaded, null, { timeout: 60000 });
    const o = await p.evaluate(([a, z]) => fetchUsgsChunked(L.latLngBounds([40, 28], [41, 30]), new Date(a), new Date(z), { magMin: 0 })
      .then(r => r ? ({ ids: r.events.map(e => e.eid), anyCapped: !!r.info.anyCapped, eksik: !!r.info.eksik, nMerged: r.info.nMerged, nUnique: r.info.nUnique, totalEnd: r.info.totalEnd ?? null, nResplit: r.info.nResplit ?? 0 }) : ({ iptal: true }))
      .catch(e => ({ hata: String(e.message || e).slice(0, 160) })), [s.t0, s.t1]);
    const beklenen = new Set(); for (let i = 0; i < N; i++) if (tt[i] >= Math.floor(s.t0 / 1000) * 1000 && tt[i] <= Math.floor(s.t1 / 1000) * 1000) beklenen.add('e' + i);
    let kayip = null, yabanci = null, cift = null, bayrak = null;
    if (o.ids) { const al = new Set(o.ids); kayip = [...beklenen].filter(x => !al.has(x)).length; yabanci = [...al].filter(x => !beklenen.has(x)).length; cift = o.ids.length - al.size; bayrak = o.anyCapped || o.eksik; }
    const sessizEksik = o.ids && kayip > 0 && !bayrak;            // en kötü durum: eksik ve işaretsiz
    const gecti = s.hataBeklenir ? !!o.hata
                : s.eksikBeklenir ? (!!o.hata || (o.ids && kayip > 0 && bayrak) || (o.ids && kayip === 0))
                                  : (o.ids && kayip === 0 && yabanci === 0 && cift === 0 && !bayrak) || (s.ad.startsWith('U9') && o.ids && o.ids.length === 0);
    if (!gecti) hata++;
    sonuc.push({ senaryo: s.ad, beklenenN: beklenen.size, alinan: o.ids ? o.ids.length : null, kayip, yabanci, cift, birlestirilen_eksi_benzersiz: o.ids ? o.nMerged - o.nUnique : null,
      bayrak, sessizEksik: !!sessizEksik, hata: o.hata || null, yenidenBolme: o.nResplit ?? null, sorgu: nQuery, sayim: nCount, sonuc: gecti ? 'GEÇTİ' : 'KALDI', not: s.not || '' });
    await ctx.close();
  }
  await b.close();
  console.log(JSON.stringify(sonuc, null, 1));
  process.exit(ESKI ? 0 : hata ? 1 : 0);
})();
