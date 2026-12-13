/* Sismoloji Laboratuvarı — Gutenberg–Richter vatandaş ve uzman prototipi (2026-12-13, dal gr-vatandas-lab-prototip).
   Yükleme: index.html sonundaki tek satır bu dosyayı YALNIZ adres ?grlab= içerdiğinde ekler (grlab=1 → vatandaş, grlab=ikiz → İkiz Faylar Deneyi,
   grlab=uzman → uzman). Parametre yoksa dosya istenmez; sayfanın ağ istekleri değişmez.
   İlkeler (kullanıcı kararları 2026-12-13):
   - Hesap YOK: Mc, b, b güven aralığı, Bender b ve tür geçişi uyarısı sitenin mevcut fonksiyonlarından gelir
     (computeMcScale, computeBvalue, computeBvalueBender, bCiFields, bCiTxt, turGecisDurum, turUyariHtmlG, filterHistoricalWindow).
     Bu dosya hiçbir mevcut fonksiyonu ya da genel değişkeni DEĞİŞTİRMEZ; historicalCache varsa yalnız okunur.
   - Referans: Türkiye kutusu 36–42° K / 26–45° D, EMSC, 1998–2024 (data/eq_historical.json). Değerler sayfada hesaplanır,
     ikinci bir değer dosyası tutulmaz.
   - Yeterlilik: Mc üstünde N < 50 → sonuç yok; 50 ≤ N < 200 → düşük güven; Mc üstü büyüklük aralığı < 1,5 → uyarı.
   - Gözlem, simülasyon ve dışkestirim AYRI: gözlem dolu nokta; simülasyon gri kesik çizgi; uydurulan doğru yalnız gözlenen
     aralıkta (Mc…Mmax) çizilir; Mmax üstü uzatma varsayılan KAPALI ve açılınca "dışkestirim" etiketiyle noktalı çizilir.
     En büyük gözlenen büyüklüğün üstü için sayısal sıklık YAZILMAZ.
   - En küçük kareler (uzman) ayrı kutuda, yanlılık uyarısıyla; hiçbir sonuçta kullanılmaz.
   - Dış kütüphane / CDN yok: grafik elle SVG. */
(() => {
  'use strict';
  if (window.eqGrLab) return;
  const REF = { lat: [36, 42], lon: [26, 45], y0: 1998, y1: 2024, src: 'EMSC' };
  const ESIK = { yok: 50, dusuk: 200, aralik: 1.5 };
  const X_MAX = 8.0, Y_LO = -2, Y_HI = 4;          // grafik: M ekseni üst sınırı; log10(yıllık sayı) aralığı
  const tr = (v, d = 2) => Number.isFinite(v) ? v.toFixed(d).replace('.', ',') : '—';
  const trInt = v => Number.isFinite(v) ? Math.round(v).toLocaleString('tr-TR') : '—';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const need = ['computeMcScale', 'computeBvalue', 'computeBvalueBender', 'bCiFields', 'bCiTxt', 'turGecisDurum', 'turUyariHtmlG', 'filterHistoricalWindow', 'fetchTimeout'];

  // ── Veri ────────────────────────────────────────────────────────────────────────────────────────────
  let katalog = null;   // eq_historical.json (yalnız okunur kopya; sitenin historicalCache'i varsa o kullanılır)
  async function katalogYukle() {
    if (katalog) return katalog;
    try { if (typeof historicalCache !== 'undefined' && historicalCache && historicalCache.events) return (katalog = historicalCache); } catch (e) {}
    const r = await fetchTimeout('data/eq_historical.json', {}, 30000);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return (katalog = await r.json());
  }
  // Referans olay listesi: sitenin filterHistoricalWindow eşlemesiyle (mw = e.mw || e.mag), kutu ve kaynak süzgeci
  async function referansOlaylar(y0, y1, yalnizEmsc) {
    const cat = await katalogYukle();
    const w = filterHistoricalWindow(cat, null, y0, y1);
    const ev = w.events.filter(e => e.lat >= REF.lat[0] && e.lat <= REF.lat[1] && e.lon >= REF.lon[0] && e.lon <= REF.lon[1]
      && (!yalnizEmsc || e.src === REF.src));
    return { ev, T: y1 - y0 + 1, etiket: `${yalnizEmsc ? 'EMSC' : 'ISC + EMSC'}, Türkiye kutusu 36–42° K / 26–45° D, ${y0}–${y1}` };
  }

  // ── Hesap: yalnız mevcut fonksiyonlar çağrılır ─────────────────────────────────────────────────────
  function analiz(ev, T) {
    const mags = ev.map(e => e.mw ?? e.mag).filter(m => m > 0);
    const ms = computeMcScale(ev);
    const r = { nTum: mags.length, T };
    if (!ms) return { ...r, durum: 'yok', neden: 'Mc hesaplanamadı (10 olaydan az)' };
    const mc = ms.mc, dm = ms.dm, sub = mags.filter(m => m >= mc - 1e-9), N = sub.length;
    let mMax = -Infinity; for (const m of sub) if (m > mMax) mMax = m;
    Object.assign(r, { mc, dm, mcEslendi: !!ms.mapped, N, mMax, aralik: mMax - mc });
    // Gözlenen kümülatif yıllık sayı (ızgara: dm); Mc altı ayrıca işaretlenir
    const k0 = Math.floor((Math.min(...mags) + 1e-9) / dm), k1 = Math.floor((mMax + 1e-9) / dm), nok = [];
    for (let k = k0; k <= k1; k++) { const M = +(k * dm).toFixed(3), n = mags.filter(m => m >= M - 1e-9).length; if (n > 0) nok.push({ M, n, y: n / T, tam: M >= mc - 1e-9 }); }
    r.noktalar = nok;
    if (N < ESIK.yok) return { ...r, durum: 'yok', neden: `Mc üstünde yalnız ${N} olay var (en az ${ESIK.yok} gerekir)` };
    const b = computeBvalue(mags, mc, dm), bBender = computeBvalueBender(mags, mc, dm);
    const ci = bCiFields(b, N, sub.map(m => m - mc), dm);
    const a = Math.log10(N / T) + b * mc;
    // Ayrı kutu: kümülatif log10(yıllık sayı) ~ M doğrusuna en küçük kareler (Mc…Mmax). Sonuçlarda KULLANILMAZ.
    const L = nok.filter(p => p.tam), mx = L.reduce((s, p) => s + p.M, 0) / L.length, my = L.reduce((s, p) => s + Math.log10(p.y), 0) / L.length;
    let sxy = 0, sxx = 0; for (const p of L) { sxy += (p.M - mx) * (Math.log10(p.y) - my); sxx += (p.M - mx) ** 2; }
    const bLsq = sxx > 0 ? -sxy / sxx : null, aLsq = bLsq !== null ? my + bLsq * mx : null;
    let tur = null; try { tur = turGecisDurum(ev.filter(e => (e.mw ?? e.mag) >= mc - 1e-9).map(e => ({ t: +new Date(e.time), mt: e.mtype, m: e.mw ?? e.mag })), false, mc); } catch (e) { tur = null; }
    return { ...r, durum: N < ESIK.dusuk ? 'dusuk' : 'yeterli', b, bBender, ci, a, bLsq, aLsq, nLsq: L.length, tur };
  }

  // ── Grafik (SVG, kütüphanesiz) ────────────────────────────────────────────────────────────────────
  // o: { R, xMin, sim:{a,b}|null, mle:bool, lsq:bool, disk:bool }
  function grafik(o) {
    const R = o.R, W = 340, H = 280, L = 44, Rr = 10, Tp = 12, B = 34, pw = W - L - Rr, ph = H - Tp - B;
    const xMin = o.xMin, X = M => L + (M - xMin) / (X_MAX - xMin) * pw, Y = lg => Tp + (Y_HI - lg) / (Y_HI - Y_LO) * ph;
    const s = [];
    s.push(`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Büyüklük–sıklık grafiği" style="width:100%;height:auto;display:block"><defs><clipPath id="grlabClip"><rect x="${L}" y="${Tp}" width="${pw}" height="${ph}"/></clipPath></defs>`);
    s.push(`<rect x="${L}" y="${Tp}" width="${pw}" height="${ph}" fill="#0f172a" stroke="#334155"/>`);
    // Mc altı: eksik kayıt bandı; Mmax üstü: gözlem yok bandı
    if (Number.isFinite(R.mc)) s.push(`<rect x="${L}" y="${Tp}" width="${Math.max(0, X(R.mc) - L)}" height="${ph}" fill="#64748b" opacity=".18"/><text x="${L + 4}" y="${Tp + ph - 6}" fill="#94a3b8" font-size="9">Eksik kayıt</text>`);
    if (Number.isFinite(R.mMax)) s.push(`<rect x="${X(R.mMax)}" y="${Tp}" width="${Math.max(0, L + pw - X(R.mMax))}" height="${ph}" fill="#78350f" opacity=".16"/><text x="${L + pw - 4}" y="${Tp + 12}" fill="#fbbf24" font-size="9" text-anchor="end">Gözlem yok</text>`);
    for (let lg = Y_LO; lg <= Y_HI; lg++) { const y = Y(lg); s.push(`<line x1="${L}" x2="${L + pw}" y1="${y}" y2="${y}" stroke="#1e293b"/><text x="${L - 4}" y="${y + 3}" fill="#94a3b8" font-size="9" text-anchor="end">${lg >= 0 ? trInt(10 ** lg) : tr(10 ** lg, -lg)}</text>`); }
    for (let M = Math.ceil(xMin); M <= X_MAX; M++) { const x = X(M); s.push(`<line x1="${x}" x2="${x}" y1="${Tp}" y2="${Tp + ph}" stroke="#1e293b"/><text x="${x}" y="${Tp + ph + 13}" fill="#94a3b8" font-size="10" text-anchor="middle">${M}</text>`); }
    s.push(`<text x="${L + pw / 2}" y="${H - 4}" fill="#cbd5e1" font-size="10" text-anchor="middle">Büyüklük (M)</text>`);
    s.push(`<text transform="translate(11 ${Tp + ph / 2}) rotate(-90)" fill="#cbd5e1" font-size="10" text-anchor="middle">Yılda M ve üstü deprem sayısı</text>`);
    s.push(`<g clip-path="url(#grlabClip)">`);
    const line = (a, b, m0, m1, attr, id) => `<line id="${id}" x1="${X(m0)}" y1="${Y(a - b * m0)}" x2="${X(m1)}" y2="${Y(a - b * m1)}" ${attr}/>`;
    if (o.sim) s.push(line(o.sim.a, o.sim.b, xMin, X_MAX, 'stroke="#cbd5e1" stroke-width="2" stroke-dasharray="7 5" opacity=".9"', o.simId || 'grlabSim'));
    if (o.sim2) s.push(line(o.sim2.a, o.sim2.b, xMin, X_MAX, 'stroke="#c084fc" stroke-width="2.6" stroke-dasharray="2 4" stroke-linecap="round"', 'grlabSimB'));
    if (o.mle && R.durum !== 'yok') {
      s.push(line(R.a, R.b, R.mc, R.mMax, 'stroke="#22d3ee" stroke-width="2.2"', 'grlabMle'));
      if (o.disk) s.push(line(R.a, R.b, R.mMax, X_MAX, 'stroke="#22d3ee" stroke-width="1.4" stroke-dasharray="1.5 4"', 'grlabDisk'));
    }
    if (o.lsq && R.durum !== 'yok' && Number.isFinite(R.bLsq)) s.push(line(R.aLsq, R.bLsq, R.mc, R.mMax, 'stroke="#f472b6" stroke-width="1.6" stroke-dasharray="4 3"', 'grlabLsq'));
    for (const p of R.noktalar || []) { if (p.M < xMin) continue; const lg = Math.log10(p.y);
      s.push(p.tam ? `<circle class="grlabObs" cx="${X(p.M)}" cy="${Y(lg)}" r="2.6" fill="#f59e0b"/>` : `<circle class="grlabObsEksik" cx="${X(p.M)}" cy="${Y(lg)}" r="2.4" fill="none" stroke="#f59e0b" stroke-width="1"/>`); }
    s.push(`</g></svg>`);
    return s.join('');
  }
  function gosterge(o) {
    const k = [];
    k.push(`<span><svg width="14" height="8"><circle cx="7" cy="4" r="3" fill="#f59e0b"/></svg> Gerçek kayıtlar</span>`);
    if (o.sim) k.push(`<span><svg width="22" height="8"><line x1="0" y1="4" x2="22" y2="4" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="6 4"/></svg> ${o.simAd || 'Sizin eğriniz (simülasyon)'}</span>`);
    if (o.mle) k.push(`<span><svg width="22" height="8"><line x1="0" y1="4" x2="22" y2="4" stroke="#22d3ee" stroke-width="2"/></svg> Veriye uydurulan doğru (MLE, gözlenen aralık)</span>`);
    if (o.mle && o.disk) k.push(`<span><svg width="22" height="8"><line x1="0" y1="4" x2="22" y2="4" stroke="#22d3ee" stroke-width="1.4" stroke-dasharray="1.5 4"/></svg> İstatistiksel dışkestirim (gözlem değil)</span>`);
    if (o.lsq) k.push(`<span><svg width="22" height="8"><line x1="0" y1="4" x2="22" y2="4" stroke="#f472b6" stroke-width="1.6" stroke-dasharray="4 3"/></svg> En küçük kareler (yalnız karşılaştırma)</span>`);
    return `<div class="grlab-lej">${k.join('')}</div>`;
  }

  // ── Arayüz ──────────────────────────────────────────────────────────────────────────────────────────
  const css = `
#grlabBtn{position:fixed;left:10px;bottom:74px;z-index:4000;background:#7c3aed;color:#fff;border:0;border-radius:20px;padding:9px 14px;font:600 13px system-ui,Arial;box-shadow:0 2px 10px #0008;cursor:pointer}
#grlab{position:fixed;inset:0;z-index:5000;background:#0b1220;color:#e2e8f0;overflow:auto;font:14px/1.5 system-ui,-apple-system,Segoe UI,Arial,sans-serif;-webkit-text-size-adjust:100%}
#grlab .ic{max-width:760px;margin:0 auto;padding:10px 14px 40px}
#grlab h2{font-size:18px;margin:4px 0 2px;color:#c4b5fd}
#grlab h3{font-size:15px;margin:14px 0 6px;color:#e2e8f0}
#grlab .ust{display:flex;align-items:center;gap:8px;position:sticky;top:0;background:#0b1220;padding:6px 0;z-index:2;border-bottom:1px solid #1e293b}
#grlab .ust .bosluk{flex:1}
#grlab .kapat{background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:6px 12px;font-size:14px;min-height:36px}
#grlab .sekme{display:flex;gap:6px;margin:8px 0}
#grlab .sekme button{flex:1;min-height:40px;border-radius:8px;border:1px solid #334155;background:#111827;color:#cbd5e1;font-weight:600;font-size:14px}
#grlab .sekme button[aria-selected=true]{background:#4c1d95;border-color:#7c3aed;color:#fff}
#grlab .ana{background:#1e1b4b;border-left:4px solid #a78bfa;padding:8px 10px;border-radius:6px;font-size:15px}
#grlab .kutu{background:#111827;border:1px solid #1f2937;border-radius:8px;padding:8px 10px;margin:8px 0}
#grlab .kay{margin:10px 0}
#grlab .kay label{display:flex;justify-content:space-between;font-weight:600;font-size:14px}
#grlab .kay input[type=range]{width:100%;height:34px;margin:2px 0;accent-color:#a78bfa}
#grlab .kay .not{color:#94a3b8;font-size:12.5px}
#grlab .dugme{background:#334155;color:#fff;border:0;border-radius:8px;padding:8px 12px;min-height:40px;font-size:14px}
#grlab .grlab-lej{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:#cbd5e1;margin:4px 0}
#grlab .grlab-lej span{display:inline-flex;align-items:center;gap:4px}
#grlab .uyari{background:#422006;border:1px solid #a16207;color:#fde68a;border-radius:8px;padding:8px 10px;font-size:13px}
#grlab .yok{background:#450a0a;border:1px solid #b91c1c;color:#fecaca;border-radius:8px;padding:8px 10px}
#grlab table{border-collapse:collapse;width:100%;font-size:13px}
#grlab td,#grlab th{border-bottom:1px solid #1f2937;padding:4px 6px;text-align:left;vertical-align:top}
#grlab .kucuk{font-size:12px;color:#94a3b8}
#grlab .uz input,#grlab .uz select{background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:6px;padding:6px;font-size:14px;min-height:36px}
#grlab .satir{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#grlab svg[role=img]{max-width:560px;margin:0 auto}
#grlab .kay,#grlab .kutu{scroll-margin-top:96px}
@media (max-width:420px){#grlab .ic{padding:8px 10px 40px}#grlab h2{font-size:17px}}`;

  let kok, mod = 'vatandas', REFR = null, REFE = null, sim = { a: 5.5, b: 1.0 }, uz = { kaynak: 'ref', y0: 1998, y1: 2024, disk: false, lsq: true, mref: 4.0 }, uzR = null, uzEt = '';

  function urlYaz() { try { const u = new URL(location.href); u.searchParams.set('grlab', mod === 'vatandas' ? '1' : mod); history.replaceState(history.state, '', u); } catch (e) {} }
  function ac() { kok.style.display = 'block'; document.getElementById('grlabBtn').style.display = 'none'; ciz(); }
  function kapat() { kok.style.display = 'none'; document.getElementById('grlabBtn').style.display = 'block'; }

  const vGrafik = () => grafik({ R: REFR, xMin: Math.max(2, Math.floor(REFR.mc - 0.5)), sim, mle: false }) + gosterge({ sim });
  // Karşılaştırma yalnız Mc üstü VE gözlenen aralıktaki tam büyüklüklerde (M 4, M 5): Mmax üstü için sayı yazılmaz
  function karsSatir() {
    const R = REFR, simM = M => 10 ** (sim.a - sim.b * M), gozM = M => (R.noktalar.find(p => Math.abs(p.M - M) < 1e-6) || {}).y;
    const f = v => tr(v, v < 10 ? 1 : 0);
    return `<tr><th></th><th>Sizin eğriniz</th><th>Gerçek kayıtlar</th></tr>` + [4, 5].filter(M => M >= R.mc - 1e-9 && M <= R.mMax)
      .map(M => `<tr><td>M ${M} ve üstü</td><td>${f(simM(M))}</td><td>${f(gozM(M))}</td></tr>`).join('');
  }
  function vatandasHtml() {
    const R = REFR;
    const ust = `<div class="ana"><b>Küçük depremler çok, büyük depremler az olur.</b> Büyüklük bir birim arttığında deprem sayısı yaklaşık on kat azalır.</div>`;
    if (!R) return ust + `<p class="kucuk" id="grlabYukleniyor">Türkiye deprem kayıtları yükleniyor…</p>`;
    if (R.durum === 'yok') return ust + `<div class="yok" id="grlabYetersiz">Bu veriyle güvenilir bir sonuç verilemiyor: ${esc(R.neden)}.</div>`;
    const kat = 10 ** sim.b, simM = M => 10 ** (sim.a - sim.b * M), gozM = M => (R.noktalar.find(p => Math.abs(p.M - M) < 1e-6) || {}).y;
    // Gözlenen sınıf sayıları (yalnız Mc üstü sınıflar; sayım, öngörü değil)
    const say = (lo, hi) => R._mags.filter(m => m >= lo - 1e-9 && m < hi - 1e-9).length;
    const siniflar = [[4, 5], [5, 6], [6, 10]].filter(([lo]) => lo >= R.mc - 1e-9);
    const sinifSatir = siniflar.map(([lo, hi]) => `<tr><td>M ${lo}${hi < 10 ? `–${tr(hi - 0.1, 1)}` : ' ve üstü'}</td><td>${trInt(say(lo, hi))}</td></tr>`).join('');
    const n4 = say(4, 5), n5 = say(5, 6);
    const gm = [4, 5].filter(M => M >= R.mc && M <= R.mMax);
    void gm; const kars = karsSatir();
    return ust + `
      <div class="kutu"><div id="grlabGrafik">${vGrafik()}</div>
        <div class="kucuk">Turuncu noktalar gerçek kayıtlardır. Gri kesik çizgi, aşağıdaki kaydırıcılarla sizin çizdiğiniz eğridir; veri değildir.
        Gri bant: bu büyüklüklerin altındaki depremler eksik kaydedilir. Sarımsı bant: bu dönemde bu büyüklükte deprem kaydedilmedi; orada yalnız formül vardır.</div></div>
      <div class="kay"><label for="grlabA"><span>a: bölgenin genel deprem etkinliği</span><span id="grlabAv">${tr(sim.a, 1)}</span></label>
        <input id="grlabA" type="range" min="3" max="8" step="0.1" value="${sim.a}" aria-describedby="grlabAn"><div class="not" id="grlabAn">a büyüdükçe eğri yukarı kayar: her büyüklükte daha çok deprem.</div></div>
      <div class="kay"><label for="grlabB"><span>b: büyük–küçük deprem dengesi</span><span id="grlabBv">${tr(sim.b, 2)}</span></label>
        <input id="grlabB" type="range" min="0.5" max="1.5" step="0.05" value="${sim.b}" aria-describedby="grlabBn"><div class="not" id="grlabBn">b büyüdükçe eğri dikleşir: büyük depremlerin payı azalır. Şu an büyüklük bir birim artınca deprem sayısı yaklaşık <b id="grlabKat">${tr(kat, 1)}</b> kat azalıyor.</div></div>
      <button class="dugme" id="grlabUydur">Eğrimi gerçek kayıtlara yaklaştır</button>
      <div class="kutu"><b>Sizin eğriniz ile gerçek kayıtlar</b> <span class="kucuk">(yılda ortalama)</span>
        <table id="grlabKars">${kars}</table>
        <div class="kucuk">Karşılaştırma yalnızca kayıtların eksiksiz olduğu ve gerçekten deprem gözlenen büyüklüklerde yapılır.</div></div>
      <div class="kutu"><b>${R.y0}–${R.y1} arasında kaç deprem kaydedildi?</b>
        <table id="grlabSinif"><tr><th>Büyüklük</th><th>Deprem sayısı</th></tr>${sinifSatir}</table>
        ${n5 > 0 ? `<div style="margin-top:4px">Bu dönemde her M 5 depremine karşılık yaklaşık <b>${trInt(n4 / n5)}</b> tane M 4 depremi kaydedildi.</div>` : ''}</div>
      <div class="kutu">⚡ <b>Enerji:</b> Büyüklükteki bir birimlik fark, açığa çıkan enerjide yaklaşık 32 kat farktır. M 6 bir deprem, M 4 bir depremin yaklaşık 1 000 katı enerji açığa çıkarır.</div>
      <div class="uyari" id="grlabTahminDegil">Bu grafik geçmişte ne kadar sık deprem olduğunu gösterir. Bir depremin ne zaman ve nerede olacağını söylemez. Binanızın güvenliği için yetkili bir inşaat mühendisine danışın.</div>
      <p class="kucuk">Veri: ${esc(R.etiket)}; Mc üstü ${trInt(R.N)} olay (Mc = ${tr(R.mc, 1)}). Hesap: EQ-Live'ın mevcut Mc ve b fonksiyonları. Bu dönemde 2011'de büyüklük türü MD'den ML'ye geçer; ayrıntı uzman modunda.</p>`;
  }

  // ── İkiz Faylar Deneyi (2026-12-13): tektonik benzerlik ≠ istatistiksel özdeşlik. YALNIZ SİMÜLASYON; gerçek veri çizilmez.
  // Değerler öğreticidir, San Andreas ya da Kuzey Anadolu ölçümü DEĞİLDİR; eğri ve tablolarda "Fay A / Fay B" yazılır.
  const DENEY = [
    { ad: 'Deney 1', not: 'a ve b aynı: iki fayın deprem istatistiği aynıdır.', A: { a: 5.0, b: 1.0 }, B: { a: 5.0, b: 1.0 } },
    { ad: 'Deney 2', not: 'Yalnız a farklı: eğim aynı, Fay B her büyüklükte daha etkin.', A: { a: 5.0, b: 1.0 }, B: { a: 5.5, b: 1.0 } },
    { ad: 'Deney 3', not: 'Yalnız b farklı: Fay B\'de büyük depremlerin payı daha yüksek.', A: { a: 5.0, b: 1.0 }, B: { a: 5.0, b: 0.8 } },
    { ad: 'Deney 4', not: 'a ve b farklı: iki etki birlikte.', A: { a: 5.0, b: 1.0 }, B: { a: 5.5, b: 0.8 } }];
  let ikiz = { d: 0, A: { ...DENEY[0].A }, B: { ...DENEY[0].B } };
  const ikizGrafik = () => grafik({ R: { noktalar: [], durum: 'yok' }, xMin: 3, sim: ikiz.A, simId: 'grlabSimA', sim2: ikiz.B, mle: false })
    + `<div class="grlab-lej"><span><svg width="22" height="8"><line x1="0" y1="4" x2="22" y2="4" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="6 4"/></svg> Fay A (simülasyon)</span>
       <span><svg width="22" height="8"><line x1="1" y1="4" x2="22" y2="4" stroke="#c084fc" stroke-width="2.6" stroke-dasharray="2 4" stroke-linecap="round"/></svg> Fay B (simülasyon)</span></div>`;
  function aralikTxt(n) { if (!(n > 0)) return '—'; const y = 1 / n; return y < 1 ? `yılda ${tr(n, n < 10 ? 1 : 0)} kez` : `${trInt(y)} yılda bir`; }
  function ikizTablo() {
    return `<tr><th>Büyüklük</th><th>Fay A</th><th>Fay B</th></tr>` + [5, 6, 7].map(M => {
      const nA = 10 ** (ikiz.A.a - ikiz.A.b * M), nB = 10 ** (ikiz.B.a - ikiz.B.b * M);
      return `<tr><td>M ${M} ve üstü</td><td>${aralikTxt(nA)}</td><td>${aralikTxt(nB)}</td></tr>`; }).join('');
  }
  function ikizHtml() {
    const kay = (k, ad) => `<div class="kay"><label for="grlab${k}a"><span>${ad}: a</span><span id="grlab${k}av">${tr(ikiz[k].a, 1)}</span></label>
        <input id="grlab${k}a" type="range" min="3" max="7" step="0.1" value="${ikiz[k].a}">
      <label for="grlab${k}b"><span>${ad}: b</span><span id="grlab${k}bv">${tr(ikiz[k].b, 2)}</span></label>
        <input id="grlab${k}b" type="range" min="0.5" max="1.5" step="0.05" value="${ikiz[k].b}"></div>`;
    return `<div class="ana"><b>Benzer faylar, aynı deprem istatistiği demek değildir.</b> San Andreas Fayı ile Kuzey Anadolu Fayı, ikisi de büyük doğrultu atımlı faylardır ve tektonik olarak sık karşılaştırılır. Ama a ve b değerleri farklı olabilir; bu da büyük depremlerin ne sıklıkla olduğunu değiştirir.</div>
      <div class="uyari" id="grlabIkizUyari" style="margin-top:8px">Bu sekmedeki tüm değerler <b>simülasyondur</b>. Fay A ve Fay B, öğretim için seçilmiş temsili sayılardır; San Andreas ya da Kuzey Anadolu Fayı'nın ölçülmüş değerleri değildir. Gerçek bir karşılaştırma için katalog dönemi, büyüklük ölçeği, Mc, alan ve veri homojenliği ayrıca doğrulanmalıdır.</div>
      <div class="sekme" id="grlabDeneyler" style="flex-wrap:wrap">${DENEY.map((d, i) => `<button data-d="${i}" aria-pressed="${ikiz.d === i}" style="flex:1 1 22%;min-height:40px;border-radius:8px;border:1px solid #334155;background:${ikiz.d === i ? '#4c1d95' : '#111827'};color:#e2e8f0">${d.ad}</button>`).join('')}</div>
      <div class="kucuk" id="grlabDeneyNot">${ikiz.d >= 0 ? esc(DENEY[ikiz.d].not) : 'Kendi değerleriniz.'}</div>
      <div class="kutu"><div id="grlabIkizGrafik">${ikizGrafik()}</div></div>
      <div class="kutu"><b>Ortalama ne sıklıkla? (simülasyon)</b>
        <table id="grlabIkizTablo">${ikizTablo()}</table>
        <div class="kucuk">Ortalama aralık = 1 / (yıllık sayı), yalnız formülden. Gerçek depremler düzenli aralıklarla olmaz; bu bir tahmin değildir.</div></div>
      ${kay('A', 'Fay A')}${kay('B', 'Fay B')}
      <div class="kutu kucuk">Aynı b-değeri, aynı deprem etkinliği ya da aynı tekrarlanma süresi demek değildir: a farklıysa her büyüklükte sayı farklıdır (Deney 2). a aynı olsa da b farklıysa büyük depremlerin göreli sıklığı değişir (Deney 3).</div>`;
  }
  function baglaIkiz() {
    kok.querySelectorAll('#grlabDeneyler button').forEach(btn => btn.onclick = () => { const d = +btn.dataset.d; ikiz = { d, A: { ...DENEY[d].A }, B: { ...DENEY[d].B } }; ciz(); });
    const yen = () => { for (const k of ['A', 'B']) { ikiz[k] = { a: +kok.querySelector(`#grlab${k}a`).value, b: +kok.querySelector(`#grlab${k}b`).value };
        kok.querySelector(`#grlab${k}av`).textContent = tr(ikiz[k].a, 1); kok.querySelector(`#grlab${k}bv`).textContent = tr(ikiz[k].b, 2); }
      const d = DENEY.findIndex(x => ['A', 'B'].every(k => x[k].a === ikiz[k].a && x[k].b === ikiz[k].b)); ikiz.d = d;
      kok.querySelectorAll('#grlabDeneyler button').forEach(btn => { const on = +btn.dataset.d === d; btn.setAttribute('aria-pressed', String(on)); btn.style.background = on ? '#4c1d95' : '#111827'; });
      kok.querySelector('#grlabDeneyNot').textContent = d >= 0 ? DENEY[d].not : 'Kendi değerleriniz.';
      kok.querySelector('#grlabIkizGrafik').innerHTML = ikizGrafik(); kok.querySelector('#grlabIkizTablo').innerHTML = ikizTablo(); };
    for (const id of ['#grlabAa', '#grlabAb', '#grlabBa', '#grlabBb']) kok.querySelector(id).addEventListener('input', yen);
  }

  const log10NT = R => Math.log10(R.N / R.T);
  function mrefHtml(R) {
    const M = uz.mref;
    if (!(M >= R.mc - 1e-9 && M <= R.mMax + 1e-9)) return `<div class="uyari" id="grlabMrefDisi">M<sub>ref</sub> = ${tr(M, 1)} gözlenen tam aralığın (${tr(R.mc, 1)}–${tr(R.mMax, 1)}) dışında; değer verilmez.</div>`;
    const nObs = (R.noktalar.find(p => Math.abs(p.M - M) < 1e-6) || {}).n, mod = 10 ** (R.a - R.b * M);
    return `<table id="grlabMrefTablo"><tr><td>M ≥ ${tr(M, 1)} gözlenen yıllık sayı</td><td><b>${tr(nObs / R.T, nObs / R.T < 10 ? 2 : 1)}</b> (${trInt(nObs)} olay / ${tr(R.T, 1)} yıl)</td></tr>
      <tr><td>M ≥ ${tr(M, 1)} G–R modeli (a, b)</td><td>${tr(mod, mod < 10 ? 2 : 1)}</td></tr></table>`;
  }
  function uzmanHtml() {
    const R = uzR, panelVar = (() => { try { return typeof lastGrEvList !== 'undefined' && Array.isArray(lastGrEvList) && lastGrEvList.length > 0; } catch (e) { return false; } })();
    const form = `<div class="kutu uz"><div class="satir">
        <label>Veri <select id="grlabKaynak"><option value="ref"${uz.kaynak === 'ref' ? ' selected' : ''}>Türkiye kutusu (tarihsel katalog)</option>
          <option value="panel"${uz.kaynak === 'panel' ? ' selected' : ''}${panelVar ? '' : ' disabled'}>Haritadaki G–R paneli verisi${panelVar ? '' : ' (önce bölge seçin)'}</option></select></label>
        <label>Başlangıç <input id="grlabY0" type="number" min="1900" max="2026" value="${uz.y0}" style="width:84px"></label>
        <label>Bitiş <input id="grlabY1" type="number" min="1900" max="2026" value="${uz.y1}" style="width:84px"></label>
        <button class="dugme" id="grlabHesap">Hesapla</button></div>
        <div class="kucuk">1998 öncesi seçilirse ISC + EMSC birlikte kullanılır; 1998 ve sonrası yalnız EMSC.</div></div>`;
    if (!R) return form + `<p class="kucuk">Hesaplanıyor…</p>`;
    const etiket = `<p class="kucuk" id="grlabUzEt">Veri: ${esc(uzEt)}. Mc üstü N = ${trInt(R.N)}, T = ${tr(R.T, 1)} yıl.</p>`;
    if (R.durum === 'yok') return form + etiket + `<div class="yok" id="grlabYetersizU">Sonuç verilmedi: ${esc(R.neden)}.</div>`;
    const guv = R.durum === 'dusuk' ? `<div class="uyari" id="grlabDusuk">Düşük güven: Mc üstünde ${trInt(R.N)} olay var (${ESIK.yok}–${ESIK.dusuk - 1}). Sonuçları geniş güven aralığıyla birlikte okuyun.</div>` : '';
    const ara = R.aralik < ESIK.aralik ? `<div class="uyari" id="grlabAralik">Mc üstündeki büyüklük aralığı dar (${tr(R.aralik, 2)} < ${tr(ESIK.aralik, 1)} birim); b kararsız olabilir.</div>` : '';
    const turH = R.tur ? turUyariHtmlG(R.tur, false) : '';
    const ciTxt = bCiTxt({ b: R.b, ...R.ci }, s => s.replace('.', ','));
    return form + etiket + guv + ara + (turH ? `<div class="kutu" id="grlabTur">${turH}</div>` : '') + `
      <div class="kutu">${grafik({ R, xMin: Math.max(1, Math.floor(R.mc - 1)), sim: null, mle: true, lsq: uz.lsq, disk: uz.disk })}
        ${gosterge({ mle: true, lsq: uz.lsq, disk: uz.disk })}
        <label class="kucuk"><input type="checkbox" id="grlabDiskK"${uz.disk ? ' checked' : ''}> Gözlenen en büyük büyüklüğün (M ${tr(R.mMax, 1)}) üstüne istatistiksel dışkestirimi göster</label></div>
      <div class="kutu"><b>En çok olabilirlik (sonuç)</b>
        <table id="grlabSonuc">
          <tr><td>Mc (maks. eğrilik + 0,2)</td><td>${tr(R.mc, R.mcEslendi ? 2 : 1)}${R.mcEslendi ? ' (dönüşümle eşlendi)' : ''}</td></tr>
          <tr><td>b (Aki–Utsu) ve %95 aralık</td><td><b>${tr(R.b, 2)}</b>${ciTxt} <span class="kucuk">(${esc(R.ci.ciM === 'tm' ? 'Tinti–Mulargia' : R.ci.ciM === 'chi2' ? 'χ²' : 'normal yaklaşım')})</span></td></tr>
          <tr><td>b (Bender, alternatif)</td><td>${tr(R.bBender, 2)}</td></tr>
          <tr><td>a (yıllık, ham G–R kesişimi)</td><td>${tr(R.a, 2)} <span class="kucuk">(b aralığından: ${tr(log10NT(R) + R.ci.lo * R.mc, 2)}–${Number.isFinite(R.ci.hi) ? tr(log10NT(R) + R.ci.hi * R.mc, 2) : '∞'})</span></td></tr>
          <tr><td>Mc üstü olay sayısı N</td><td>${trInt(R.N)} (${R.durum === 'yeterli' ? 'yeterli' : 'düşük güven'})</td></tr>
          <tr><td>Büyüklük aralığı Mc…Mmax</td><td>${tr(R.mc, 1)}–${tr(R.mMax, 1)} (${tr(R.aralik, 2)} birim)</td></tr>
          <tr><td>ΔM</td><td>${tr(R.dm, 2)}</td></tr></table>
        <div class="kucuk">Mc, b, aralık ve Bender b sitenin G–R panelindeki fonksiyonlarla hesaplanır. a = log₁₀(N/T) + b·Mc: a, M = 0'a uzatılmış kesişimdir; b'deki belirsizlik a'ya Mc katıyla taşınır (δa ≈ Mc·δb).</div></div>
      <div class="kutu" id="grlabMrefKutu"><b>Ortak eşikte etkinlik</b> <label class="kucuk" style="float:right">M<sub>ref</sub> <input id="grlabMref" type="number" min="1" max="9" step="0.5" value="${uz.mref}" style="width:64px"></label>
        ${mrefHtml(R)}
        <div class="kucuk">Farklı bölge ya da kataloglar a ile değil, iki katalogda da tam olan ortak bir eşiğin üstündeki yıllık sayıyla karşılaştırılmalıdır. M<sub>ref</sub>, Mc ile gözlenen en büyük büyüklük arasında olmalıdır; dışında değer verilmez. Alan farklıysa sayı ayrıca alana bölünmelidir.</div></div>
      <div class="kutu" id="grlabLsqKutu" style="border-color:#9d174d"><b>En küçük kareler (yalnız karşılaştırma)</b>
        <label class="kucuk" style="float:right"><input type="checkbox" id="grlabLsqK"${uz.lsq ? ' checked' : ''}> grafikte göster</label>
        <table><tr><td>b (LSQ, kümülatif, ${R.nLsq} sınıf)</td><td>${tr(R.bLsq, 2)}</td></tr><tr><td>a (LSQ, yıllık)</td><td>${tr(R.aLsq, 2)}</td></tr></table>
        <div class="uyari" style="margin-top:6px">Kümülatif sayılara en küçük kareler yanlıdır: noktalar birbirinden bağımsız değildir ve az olaylı büyük büyüklükler eşit ağırlık alır. Bu değer hiçbir sonuçta kullanılmaz; b için en çok olabilirlik değerini esas alın.</div></div>
      <div class="kutu kucuk">Gözlenen en büyük büyüklüğün üstünde sayısal sıklık verilmez. Dışkestirim yalnızca açıkça seçildiğinde ve "gözlem değil" etiketiyle çizilir. Bu sonuçlar deprem tahmini ya da olasılık değildir.</div>`;
  }

  function ciz() {
    const govde = kok.querySelector('#grlabGovde');
    kok.querySelectorAll('.sekme button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mod === mod)));
    govde.innerHTML = mod === 'uzman' ? uzmanHtml() : mod === 'ikiz' ? ikizHtml() : vatandasHtml();
    if (mod === 'vatandas') baglaVatandas(); else if (mod === 'ikiz') baglaIkiz(); else baglaUzman();
  }
  function baglaVatandas() {
    const a = kok.querySelector('#grlabA'), b = kok.querySelector('#grlabB'), u = kok.querySelector('#grlabUydur');
    if (!a) return;
    // Kaydırırken yalnız grafik, değer etiketleri ve karşılaştırma tablosu yenilenir; kaydırıcı öğesi yerinde kalır (dokunma kesilmez)
    const hafif = () => { sim = { a: +a.value, b: +b.value };
      kok.querySelector('#grlabGrafik').innerHTML = vGrafik();
      kok.querySelector('#grlabAv').textContent = tr(sim.a, 1); kok.querySelector('#grlabBv').textContent = tr(sim.b, 2);
      kok.querySelector('#grlabKat').textContent = tr(10 ** sim.b, 1); kok.querySelector('#grlabKars').innerHTML = karsSatir(); };
    a.addEventListener('input', hafif); b.addEventListener('input', hafif);
    u.addEventListener('click', () => { a.value = Math.round(REFR.a * 10) / 10; b.value = Math.round(REFR.b * 20) / 20; hafif(); });
  }
  function baglaUzman() {
    const h = kok.querySelector('#grlabHesap');
    if (h) h.addEventListener('click', () => { uz.kaynak = kok.querySelector('#grlabKaynak').value; uz.y0 = +kok.querySelector('#grlabY0').value; uz.y1 = +kok.querySelector('#grlabY1').value; uzmanHesapla(); });
    const d = kok.querySelector('#grlabDiskK'); if (d) d.addEventListener('change', () => { uz.disk = d.checked; ciz(); });
    const l = kok.querySelector('#grlabLsqK'); if (l) l.addEventListener('change', () => { uz.lsq = l.checked; ciz(); });
    const r = kok.querySelector('#grlabMref'); if (r) r.addEventListener('change', () => { uz.mref = +r.value; ciz(); });
  }
  async function uzmanHesapla() {
    uzR = null; ciz();
    try {
      if (uz.kaynak === 'panel' && typeof lastGrEvList !== 'undefined' && Array.isArray(lastGrEvList) && lastGrEvList.length) {
        const ev = lastGrEvList, ts = ev.map(e => +new Date(e.time)).filter(Number.isFinite);
        const yrs = (window.lastGrNorm && window.lastGrNorm.years > 0) ? window.lastGrNorm.years : (Math.max(...ts) - Math.min(...ts)) / (365.25 * 864e5);
        uzR = analiz(ev, yrs); uzEt = 'haritadaki G–R paneli olay listesi (lastGrEvList, salt okuma)';
      } else {
        const y0 = Math.max(1900, Math.min(uz.y0, uz.y1)), y1 = Math.min(2026, Math.max(uz.y0, uz.y1));
        const q = await referansOlaylar(y0, y1, y0 >= 1998); uzR = analiz(q.ev, q.T); uzEt = q.etiket;
      }
      uzR._mags = null;
    } catch (e) { uzR = { durum: 'yok', neden: 'veri yüklenemedi (' + e.message + ')', N: 0, T: 0 }; }
    ciz();
  }

  async function basla() {
    const eksik = need.filter(n => typeof window[n] !== 'function');   // hepsi sayfada 'function' bildirimi → window üzerinde
    const st = document.createElement('style'); st.id = 'grlabCss'; st.textContent = css; document.head.appendChild(st);
    const btn = document.createElement('button'); btn.id = 'grlabBtn'; btn.textContent = '🔬 Sismoloji Laboratuvarı'; btn.style.display = 'none'; btn.onclick = ac; document.body.appendChild(btn);
    kok = document.createElement('div'); kok.id = 'grlab'; kok.setAttribute('role', 'dialog'); kok.setAttribute('aria-label', 'Sismoloji Laboratuvarı');
    kok.innerHTML = `<div class="ic"><div class="ust"><div><h2>Sismoloji Laboratuvarı</h2><div class="kucuk">Gutenberg–Richter: deprem büyüklüğü ve sıklığı · prototip</div></div><div class="bosluk"></div><button class="kapat" id="grlabKapat">Kapat ✕</button></div>
      <div class="sekme" role="tablist"><button role="tab" data-mod="vatandas">Vatandaş</button><button role="tab" data-mod="ikiz">İkiz Faylar</button><button role="tab" data-mod="uzman">Uzman</button></div><div id="grlabGovde"></div></div>`;
    document.body.appendChild(kok);
    kok.querySelector('#grlabKapat').onclick = kapat;
    kok.querySelectorAll('.sekme button').forEach(b => b.onclick = () => { mod = b.dataset.mod; urlYaz(); ciz(); if (mod === 'uzman' && !uzR) uzmanHesapla(); });
    const p = new URLSearchParams(location.search).get('grlab'); mod = p === 'uzman' || p === 'ikiz' ? p : 'vatandas';
    if (eksik.length) { kok.querySelector('#grlabGovde').innerHTML = `<div class="yok">Laboratuvar başlatılamadı: sitenin şu fonksiyonları bulunamadı: ${esc(eksik.join(', '))}.</div>`; return; }
    ac();
    try { const q = await referansOlaylar(REF.y0, REF.y1, true); const R = analiz(q.ev, q.T);
      R._mags = q.ev.map(e => e.mw ?? e.mag).filter(m => m > 0); R.etiket = q.etiket; R.y0 = REF.y0; R.y1 = REF.y1; REFR = R;
      if (R.durum !== 'yok') REFE = { a: R.a, b: R.b }; }
    catch (e) { REFR = { durum: 'yok', neden: 'veri yüklenemedi (' + e.message + ')' }; }
    if (mod === 'uzman') await uzmanHesapla(); else ciz();   // ikiz sekmesi veriye ihtiyaç duymaz
  }
  window.eqGrLab = { analiz, referansOlaylar, durum: () => ({ mod, REFR, uzR, sim }), ESIK };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla); else basla();
})();
