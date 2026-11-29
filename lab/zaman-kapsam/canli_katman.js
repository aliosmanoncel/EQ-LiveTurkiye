// EQ-Live zaman kapsamı + dinamik başlık — CANLI SAYFA KATMANI. OTOMATİK ÜRETİLİR (katman_uret.py); elle düzenlemeyin.
// Siteyi DEĞİŞTİRMEZ: yalnız sitenin global değerlerini okur ve sayfanın üstüne kapatılabilir bir katman çizer. Rapor: window.__kapsam.
(function () { if (window.__kapsamKur) { clearInterval(window.__kapsamKur); document.getElementById('kapsamKatman')?.remove(); document.getElementById('kapsamStil')?.remove(); }
const st = document.createElement('style'); st.id = 'kapsamStil'; st.textContent = '#kapsamKatman{background:#0b0f17;color:#cbd5e1;font:13px Arial,sans-serif}#kapsamKatman #ust{padding:6px 10px;font-size:12px}#kapsamKatman #sekil{padding:6px 8px;max-width:100%}\n#kapsamKatman #sekil svg{display:block;width:100%;height:auto}#kapsamKatman #bilgi{font-size:12px;line-height:1.5;color:#9ab0c5;padding:4px 8px;text-align:left}\n#kapsamKatman #baslik{padding:6px 10px 0}#kapsamKatman #bBaslik{font-size:20px;line-height:1.25;margin:0 0 4px;color:#e2e8f0;text-align:left;overflow-wrap:anywhere}#kapsamKatman #bAlt{font-size:13px;line-height:1.45;color:#b6c3d4}#kapsamKatman #bNot{font-size:11px;color:#7f8ea3;margin-top:2px}\n#kapsamKatman.poster #bBaslik{font-size:54px;color:#111}#kapsamKatman.poster #bAlt{font-size:26px;color:#1f2937}#kapsamKatman.poster #bNot{font-size:18px;color:#4b5563}\n#kapsamKatman.poster{background:#fff;color:#111}#kapsamKatman.poster #bilgi{color:#1f2937;font-size:22px}'; document.head.appendChild(st);
const KAT = document.createElement('div'); KAT.id = 'kapsamKatman'; KAT.style.cssText = 'position:fixed;inset:0;z-index:2147483000;overflow:auto';
KAT.innerHTML = '<div id="ust">Zaman kapsamı katmanı (canlı sayfa; siteye bağlı değil) · <span id="durum">bekleniyor…</span> · <a href="#" id="kapsamKapat" style="color:#60a5fa">kapat</a></div><div id="baslik"><h1 id="bBaslik"></h1><div id="bAlt"></div><div id="bNot"></div></div><div id="sekil"></div><div id="bilgi"></div>';
document.body.appendChild(KAT); document.getElementById('kapsamKapat').onclick = e => { e.preventDefault(); KAT.style.display = KAT.style.display === 'none' ? '' : 'none'; };
const { kapsam, etiketler } = (() => {
// EQ-Live zaman kapsamı — saf modül (PROTOTİP, 2026-11-29). SİTEYE BAĞLI DEĞİL; hiçbir hesap yeniden yapılmaz ya da değiştirilmez.
// Kullanıcı kararı (2026-11-29 14:08): ana analiz ekseni = YOĞUN kayıt dönemi; seyrek tarihsel dönem ayrı, açıkça tanımlı bilgi şeridinde.
// Kesik/sıkıştırılmış eksen YOK (gerçek zaman ilişkisi korunur). Tarihsel kayıtlar silinmez ya da yok sayılmaz.
// Dört ayrı tanım: secim (kullanıcının seçtiği dönem) · katalog (ilk–son olay) · yogun (yoğun kayıt başlangıcı) · panel analiz aralıkları.
// Hiçbir panel kendi geçerli aralığı dışında çizgi, güven bandı ya da sıfır değer üretmez; enterpolasyon yok.
const SURUM = 'zaman-kapsam/0.1.0 (2026-11-29)';
const YOGUN = { minYillik: 3, medyanPay: 0.10, kapsamaPay: 0.90, kenarPay: 0.25 };
const YIL = 31557600000, yilOf = t => new Date(t).getUTCFullYear();

// Yoğun kayıt başlangıcı: en erken y0 yılı ki [y0, son yıl] aralığındaki yılların ≥ %90'ında yıllık olay sayısı ≥ k
// (k = max(3, olaylı yılların medyan sayısının %10'u)). Veri yoğunluğuna dayalı, kaynak adından bağımsız; seyrek dönem yoksa = katalog başı.
function yogunBaslangic(zamanlar, o = {}) {
  // Maruziyet düzeltmesi (2026-11-29, canlı EMSC bulgusu): o.secim verilirse her yılın sayımı, o yılın seçim penceresiyle kesişen
  // payına bölünür; payı < kenarPay olan KENAR yılları ölçütte kullanılmaz ve bitişik yoğun döneme katılır. Böylece sorgu sınırının
  // birkaç saatlik taşması (ör. yerel saat → UTC kayması) tek kayıtlık sahte bir "seyrek tarihsel dönem" üretmez.
  const P = { ...YOGUN, ...o }, T = zamanlar.filter(Number.isFinite).sort((a, b) => a - b); if (!T.length) return null;
  const y0 = yilOf(T[0]), y1 = yilOf(T[T.length - 1]), say = new Map(); T.forEach(t => say.set(yilOf(t), (say.get(yilOf(t)) || 0) + 1));
  const S = o.secim && Number.isFinite(o.secim.t0) && Number.isFinite(o.secim.t1) ? o.secim : null;
  const kapsa = y => { if (!S) return 1; const a = Date.UTC(y, 0, 1), b = Date.UTC(y + 1, 0, 1); return Math.max(0, Math.min(b, S.t1) - Math.max(a, S.t0)) / (b - a); };
  const uygun = y => kapsa(y) >= P.kenarPay, oran = y => (say.get(y) || 0) / Math.max(kapsa(y), 1e-9);
  const dolu = [...say.keys()].filter(uygun).map(oran).sort((a, b) => a - b), med = dolu.length ? dolu[dolu.length >> 1] : 0, k = Math.max(P.minYillik, Math.ceil(P.medyanPay * med));
  for (let y = y0; y <= y1; y++) { if (!uygun(y)) continue; let iyi = 0, top = 0; for (let z = y; z <= y1; z++) if (uygun(z)) { top++; if (oran(z) >= k) iyi++; }
    if (top && iyi / top >= P.kapsamaPay && oran(y) >= k) { let Y = y; while (Y - 1 >= y0 && !uygun(Y - 1)) Y--; const t = T.find(t2 => yilOf(t2) >= Y); return { t, yil: Y, k, medyan: med }; } }
  return { t: T[0], yil: y0, k, medyan: med };
}

// girdi: { secim:{t0,t1}|null, olaylar:[{t,m,src}], bt:[{t,t0,t1,b,lo,hi}], ben:[{t,s}] }  (hepsi sitenin hesapladığı değerler)
function kapsam(g) {
  const ev = g.olaylar.filter(e => Number.isFinite(e.t)).sort((a, b) => a.t - b.t), r = { surum: SURUM, secim: g.secim || null };
  if (!ev.length) return { ...r, bos: true };
  r.katalog = { t0: ev[0].t, t1: ev[ev.length - 1].t, n: ev.length };
  const Y = yogunBaslangic(ev.map(e => e.t), { secim: g.secim }); r.yogun = Y;
  const seyrek = ev.filter(e => e.t < Y.t);
  r.seyrek = seyrek.length ? { t0: seyrek[0].t, t1: seyrek[seyrek.length - 1].t, n: seyrek.length, kaynak: [...new Set(seyrek.map(e => e.src || '?'))] } : null;
  r.eksen = { t0: Y.t, t1: r.katalog.t1 };   // ortak takvim ekseni (ana analiz dönemi)
  // Panel kapsamları (her biri kendi verisinden)
  r.mt = { t0: Y.t, t1: r.katalog.t1, n: ev.length - seyrek.length };
  const bt = (g.bt || []).filter(q => Number.isFinite(q.b)), bi = bt.filter(q => q.t >= Y.t);
  r.bt = bi.length ? { t0: bi[0].t, t1: bi[bi.length - 1].t, ilkPencereBasi: bi[0].t0 ?? null, sonPencereSonu: bi[bi.length - 1].t1 ?? null, n: bi.length,
    seyrekteKalan: bt.length - bi.length, seyrekOlayIceren: bi.filter(q => q.t0 != null && q.t0 < Y.t).length } : { yok: true, n: 0, seyrekteKalan: bt.length };
  const bn = (g.ben || []).filter(p => Number.isFinite(p.s)), once = bn.filter(p => p.t < Y.t), bnA = bn.filter(p => p.t >= Y.t);
  r.ben = bnA.length ? { t0: bnA[0].t, t1: bnA[bnA.length - 1].t, n: bnA.length, baslangicDegeri: once.length ? once[once.length - 1].s : 0, oncekiOlay: once.length, kendiBaslangici: bn.length ? bn[0].t : null } : { yok: true, n: 0 };
  return r;
}

// Takvim etiketleri: en az `minPx` aralıklı (çakışmasız), yıl ya da ay adımlı
function etiketler(t0, t1, genislikPx, minPx = 42) {
  const span = (t1 - t0) / YIL, adimlar = [1 / 12, 2 / 12, 3 / 12, 6 / 12, 1, 2, 5, 10, 20, 25, 50];
  const ad = adimlar.find(a => genislikPx / (span / a) >= minPx) || 100, out = [];
  if (ad >= 1) { for (let y = Math.ceil(yilOf(t0) / ad) * ad; y <= yilOf(t1); y += ad) { const t = Date.UTC(y, 0, 1); if (t >= t0 && t <= t1) out.push({ t, etiket: String(y) }); } }
  else { const ay = Math.round(ad * 12), d = new Date(t0); let y = d.getUTCFullYear(), m = Math.ceil(d.getUTCMonth() / ay) * ay; for (;;) { if (m >= 12) { y++; m -= 12; } const t = Date.UTC(y, m, 1); if (t > t1) break; if (t >= t0) out.push({ t, etiket: `${y}-${String(m + 1).padStart(2, '0')}` }); m += ay; } }
  return { adimYil: ad, liste: out };
}

return { kapsam, etiketler }; })();
const { baslikUret } = (() => {
// EQ-Live dinamik poster başlığı — saf modül (2026-11-29). SİTEYE BAĞLI DEĞİL; yalnız verilen değerlerden metin üretir.
// İlke: bölge adı UYDURULMAZ. Ad, açık bir kaynak zincirinden alınır ve kaynağı başlık altında yazılır:
//   1) kullanıcı girdisi (sitenin "Bölge adı" alanı)  2) seçili literatür bölgesi (sitenin Araştırma Bölgesi etiketi)
//   3) katalogdaki Flinn–Engdahl bölge adı (EMSC/ISC "place" alanı; olayların ≥ %50'si aynı bölgedeyse)  4) koordinat kutusu.
// Başlık türü veriden belirlenir: seyrek tarihsel dönem varsa "Tarihsel ve güncel", yoksa "Aletsel dönem".
// İstatistikler (N, Mmaks, Mc, b, %95 GA) sitenin kendi değerlerinden gelir; burada yeniden hesaplanmaz.

const FE_TR = { 'CENTRAL TURKEY': 'Orta Türkiye', 'WESTERN TURKEY': 'Batı Türkiye', 'EASTERN TURKEY': 'Doğu Türkiye', 'TURKEY': 'Türkiye',
  'SEA OF MARMARA': 'Marmara Denizi', 'AEGEAN SEA': 'Ege Denizi', 'BLACK SEA': 'Karadeniz', 'TURKEY-SYRIA BORDER REGION': 'Türkiye–Suriye sınır bölgesi',
  'TURKEY-IRAN BORDER REGION': 'Türkiye–İran sınır bölgesi', 'DODECANESE ISLANDS, GREECE': 'Onikiadalar (Yunanistan)', 'CYPRUS REGION': 'Kıbrıs bölgesi' };
const baslikHarf = s => s.toLowerCase().replace(/(^|[\s\-(,])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
const sayiTR = (v, d) => (+v).toFixed(d).replace('.', ',');
const sayiD = (v, d, en) => en ? (+v).toFixed(d) : sayiTR(v, d);
const yil = t => new Date(t).getUTCFullYear();

// Flinn–Engdahl çoğunluk adı: places = ['CENTRAL TURKEY', ...]; pay ≥ esik değilse null
function feAdi(places, esik = 0.5) {
  const c = new Map(); let n = 0;
  for (const p of places) { if (!p) continue; const k = String(p).trim().toUpperCase(); if (!k) continue; n++; c.set(k, (c.get(k) || 0) + 1); }
  if (!n) return null; const [k, v] = [...c.entries()].sort((a, b) => b[1] - a[1])[0];
  return v / n >= esik ? { fe: k, pay: v / n, tr: FE_TR[k] || baslikHarf(k), en: baslikHarf(k) } : null;
}

function koordinatMetni(bb, en) {   // bb: [latMin, latMax, lonMin, lonMax]
  const f = v => sayiD(Math.abs(v), 2, en), ns = v => v >= 0 ? (en ? 'N' : 'K') : (en ? 'S' : 'G'), ew = v => v >= 0 ? (en ? 'E' : 'D') : (en ? 'W' : 'B');
  return `${f(bb[0])}–${f(bb[1])}° ${ns(bb[1])}, ${f(bb[2])}–${f(bb[3])}° ${ew(bb[3])}`;
}

// girdi: { kullanici, literatur, places[], bb, kapsam (kapsam.mjs çıktısı), gr ({mc,b,lo,hi,n}), mmaks ({m, t, tur}), kaynaklar[], dil }
function baslikUret(g) {
  const en = g.dil === 'en', L = (tr, e) => en ? e : tr, K = g.kapsam;
  let ad = null, adKaynagi = null;
  if (g.kullanici && g.kullanici.trim()) { ad = g.kullanici.trim(); adKaynagi = L('kullanıcı girdisi', 'user input'); }
  else if (g.literatur && g.literatur.trim()) { ad = g.literatur.trim(); adKaynagi = L('seçili literatür bölgesi', 'selected literature region'); }
  else { const fe = feAdi(g.places || []); if (fe) { ad = en ? fe.en : fe.tr; adKaynagi = L(`katalogdaki Flinn–Engdahl bölgesi (olayların %${Math.round(fe.pay * 100)}'i)`, `catalogue Flinn–Engdahl region (${Math.round(fe.pay * 100)}% of events)`); } }
  if (!ad) { ad = koordinatMetni(g.bb, en); adKaynagi = L('koordinat kutusu (ad kaynağı yok)', 'coordinate box (no name source)'); }
  const y0 = yil(K.katalog.t0), y1 = yil(K.katalog.t1), donem = y0 === y1 ? `${y0}` : `${y0}–${y1}`;
  const tur = K.seyrek ? L('Tarihsel ve güncel deprem analizi', 'Historical and recent earthquake analysis') : L('Aletsel dönem deprem analizi', 'Instrumental-period earthquake analysis');
  const baslik = `${ad} – ${tur} (${donem})`;
  // Alt başlık: yalnız mevcut değerler; eksik değer yazılmaz (tahmin yok)
  const p = [];
  p.push(`${L('Bölge', 'Region')}: ${koordinatMetni(g.bb, en)}`);
  p.push(`${L('Katalog', 'Catalogue')}: ${(g.kaynaklar || []).join(' + ') || '—'}, ${K.katalog.n.toLocaleString(en ? 'en-GB' : 'tr-TR')} ${L('olay', 'events')}`);
  if (K.seyrek) p.push(`${L('Seyrek tarihsel dönem', 'Sparse historical period')} ${yil(K.seyrek.t0)}–${yil(K.seyrek.t1)} (${K.seyrek.n} ${L('kayıt', 'records')})`);
  p.push(`${L('Yoğun kayıt dönemi', 'Dense-record period')} ${yil(K.yogun.t)}–${y1}`);
  if (g.mmaks) p.push(`M${L('maks', 'max')} ${sayiD(g.mmaks.m, 1, en)}${g.mmaks.tur ? ` (${g.mmaks.tur})` : ''}, ${new Date(g.mmaks.t).toISOString().slice(0, 10)}`);
  if (g.gr && Number.isFinite(g.gr.mc)) p.push(`Mc = ${sayiD(g.gr.mc, 1, en)}`);
  if (g.gr && Number.isFinite(g.gr.b)) p.push(`b = ${sayiD(g.gr.b, 2, en)}${Number.isFinite(g.gr.lo) && Number.isFinite(g.gr.hi) ? ` (${L('%95 GA', '95% CI')}: ${sayiD(g.gr.lo, 2, en)}–${sayiD(g.gr.hi, 2, en)})` : ''}${Number.isFinite(g.gr.n) ? `, N(M ≥ Mc) = ${g.gr.n}` : ''}`);
  return { baslik, altBaslik: p.join(' · '), ad, adKaynagi, adNotu: `${L('Bölge adı kaynağı', 'Region-name source')}: ${adKaynagi}`, donem };
}

return { baslikUret }; })();



const OPT = window.__KAPSAM_OPT || {}, POSTER = !!OPT.poster, DIL = OPT.dil === 'en' ? 'en' : 'tr'; if (POSTER) KAT.classList.add('poster');
const fr = { contentWindow: window }, durum = document.getElementById('durum');
const R = c => POSTER ? { ink: '#111', grid: '#ddd', mute: '#555', bg: '#fff' }[c] : { ink: '#cbd5e1', grid: '#263040', mute: '#8a9bb0', bg: '#0b0f17' }[c];
const renk = m => m >= 5 ? '#ef4444' : m >= 4 ? '#f97316' : m >= 2.5 ? '#eab308' : '#06b6d4';
const tarih = t => new Date(t).toISOString().slice(0, 10), yil = t => new Date(t).getUTCFullYear();
function ciz(w) {
  const liste = w.eval('lastTmEvList') || [], bts = w.eval('lastBts'), gr = w.eval('lastGrSimple'), ba = w._benArgs, bT = w.lastBenioff;
  if (!liste.length || !bts || !ba || !bT) return null;
  // Benioff: sitedeki ifade (renderBenioff: M ≥ Mc, 10^(5,9 + 0,75 M) birikimi); toplam sitenin toplamıyla birebir aynı olmalı
  const Mc = ba[1], mOf = e => e.mw ?? e.mag, cs = ba[2];
  const fix = (cs ? [] : ba[0].filter(e => Number.isFinite(mOf(e)) && e.time && mOf(e) >= Mc - 1e-9).map(e => ({ t: e.time.getTime(), m: mOf(e) })).sort((a, b) => a.t - b.t));
  let acc = 0; const ben = fix.map(e => ({ t: e.t, s: (acc += Math.pow(10, 5.9 + 0.75 * e.m)) })), benAyni = !cs && ben.length && ben[ben.length - 1].s === bT.total;
  const ser = (bts.ser || bts.series || []).map(q => ({ t: q.t, t0: q.t0, t1: q.t1, b: q.b, lo: q.lo, hi: q.hi }));
  const secim = (() => { try { const h = w.eval('histSelWindow'); if (w.eval('historicalMode') && h && h.start) return { t0: +h.start, t1: +h.end };
    // canlı mod: seçilen dönem sitenin bölge tarih kutularındadır (boşsa seçim yok)
    const a = w.document.getElementById('regionDateFrom'), b = w.document.getElementById('regionDateTo');
    if (!w.eval('historicalMode') && a && a.value) return { t0: Date.parse(a.value + 'T00:00:00Z'), t1: b && b.value ? Date.parse(b.value + 'T23:59:59Z') : Date.now() };
    return h && h.start ? { t0: +h.start, t1: +h.end } : null; } catch (e) { return null; } })();
  const K = kapsam({ secim, olaylar: liste.map(e => ({ t: e.time.getTime(), m: mOf(e), src: e.src })), bt: ser, ben: benAyni ? ben : [] });
  // Çizim
  const S = POSTER ? 2.6 : 1, W = POSTER ? 1800 : Math.max(320, Math.min(900, document.getElementById('sekil').clientWidth || 660)), PL = 52 * S, PR = 16 * S, PW = W - PL - PR, fs = (POSTER ? 22 : 10.5);
  const X = t => PL + (t - K.eksen.t0) / Math.max(1, K.eksen.t1 - K.eksen.t0) * PW, T = [];
  let y = 6 * S, out = '';
  const txt = (x, yy, s, o = {}) => { T.push(1); return `<text x="${x.toFixed(1)}" y="${yy.toFixed(1)}" font-size="${o.fs || fs}" fill="${o.c || R('ink')}" ${o.a ? `text-anchor="${o.a}"` : ''} ${o.rot ? `transform="rotate(-90 ${x.toFixed(1)} ${yy.toFixed(1)})"` : ''} ${o.w ? 'font-weight="bold"' : ''}>${s}</text>`; };
  // 1) Seyrek tarihsel dönem şeridi (ayrı, kendi ölçeği)
  // Metin kısaltılmaz/küçültülmez: genişliğe sığmazsa ayraçlardan (· ;) satıra bölünür, şerit yüksekliği büyür
  const olcC = document.createElement('canvas').getContext('2d'); olcC.font = `${fs}px ${getComputedStyle(document.body).fontFamily}`;
  const sar = (metin, gen) => { const par = metin.split(/(?<= · |; )/), sat = []; let c = ''; par.forEach(q => { if (c && olcC.measureText(c + q).width * 1.05 > gen) { sat.push(c.trimEnd()); c = q; } else c += q; }); if (c) sat.push(c.trimEnd()); return sat; };
  if (K.seyrek) { const a = K.seyrek.t0, b = Math.max(K.seyrek.t1, a + 1), x = t => PL + (t - a) / (b - a) * PW;
    const bs = sar(`${yil(a)}–${yil(K.seyrek.t1)} · Seyrek tarihsel katalog dönemi · ${K.seyrek.n} kayıt (${K.seyrek.kaynak.join(', ')}) · ayrı zaman ölçeği; ana analiz ekseninin dışında`, PW), ek = (bs.length - 1) * fs * 1.25, h = 34 * S;
    bs.forEach((q, i) => { out += txt(PL, y + fs + i * fs * 1.25, q, { c: R('mute') }); }); y += ek;
    const yy = y + fs + 6 * S; out += `<rect x="${PL}" y="${yy}" width="${PW}" height="${h - fs - 8 * S}" fill="none" stroke="${R('grid')}"/>`;
    liste.filter(e => e.time.getTime() < K.yogun.t).forEach(e => { const xx = x(e.time.getTime()); out += `<line x1="${xx.toFixed(1)}" x2="${xx.toFixed(1)}" y1="${yy + 2}" y2="${yy + h - fs - 10 * S}" stroke="${renk(mOf(e))}" stroke-width="${1.2 * S}"><title>${tarih(e.time)} M${mOf(e).toFixed(1)} ${e.src || ''}</title></line>`; });
    out += txt(PL, yy + h - fs + 4 * S, String(yil(a)), { c: R('mute'), fs: fs * 0.9 }) + txt(PL + PW, yy + h - fs + 4 * S, String(yil(K.seyrek.t1)), { c: R('mute'), fs: fs * 0.9, a: 'end' }); y += h + 14 * S; }
  const E = etiketler(K.eksen.t0, K.eksen.t1, PW, 46 * S);
  const tY = (v, y0, h) => Math.min(Math.max(v + fs / 3, y0 + fs), y0 + h - 2 * S); // eksen etiketi panel içinde kalır (komşu panelle çakışmaz)
  const panel = (baslik, h, ciz2, eksenEt) => { let s = `<rect x="${PL}" y="${y}" width="${PW}" height="${h}" fill="none" stroke="${R('grid')}"/>`;
    E.liste.forEach(e => { s += `<line x1="${X(e.t).toFixed(1)}" x2="${X(e.t).toFixed(1)}" y1="${y}" y2="${y + h}" stroke="${R('grid')}" stroke-width="0.5"/>`; });
    s += txt(12 * S, y + h / 2, baslik, { rot: true, a: 'middle', c: R('mute') }) + ciz2(y, h); y += h + (eksenEt ? 0 : 8 * S); return s; };
  // 2) M–t (yoğun dönem olayları; sitenin aynı görsel örneklemesi)
  // M–t görsel örneklemi: sitenin zaman dengeli örneklemi + M ≥ MT_BUYUK olayların TÜMÜ (canlı EMSC bulgusu 2026-11-29: örneklem
  // 3000 olay sınırında en büyük olayları — Adıyaman'da M7,8 ve M7,5 — dışarıda bırakabiliyor). Yalnız çizim; hesaplar tam listeden.
  const MT_BUYUK = 5.0, ornS = w.timeBalancedSample(liste, w.eval('VISUAL_SAMPLE_CAP')), ornSet = new Set(ornS), buyukEk = liste.filter(e => mOf(e) >= MT_BUYUK && !ornSet.has(e));
  const orn = ornS.concat(buyukEk).filter(e => e.time.getTime() >= K.yogun.t).sort((a, b) => mOf(a) - mOf(b)), mmax = Math.ceil(Math.max(...liste.map(mOf))), mmin = Math.floor(Math.min(...liste.map(mOf)));
  out += panel('M', 120 * S, (y0, h) => { const Y = m => y0 + h - (m - mmin) / Math.max(1, mmax - mmin) * h; let s = '';
    [mmin, Math.round((mmin + mmax) / 2), mmax].forEach(m => { s += txt(PL - 4 * S, tY(Y(m), y0, h), m, { a: 'end', c: R('mute') }); });
    orn.forEach(e => { s += `<circle cx="${X(e.time.getTime()).toFixed(1)}" cy="${Y(mOf(e)).toFixed(1)}" r="${(1 + mOf(e) * 0.45) * S}" fill="${renk(mOf(e))}" fill-opacity="0.7"/>`; }); return s; });
  // 3) b(t): yalnız geçerli pencereler; güven bandı yalnız tahmin olan yerde; enterpolasyon/uzatma yok
  const bi = ser.filter(q => Number.isFinite(q.b) && q.t >= K.yogun.t);
  out += panel('b', 120 * S, (y0, h) => { if (!bi.length) return txt(PL + PW / 2, y0 + h / 2, 'Bu dönemde geçerli b(t) tahmini yok', { a: 'middle', c: R('mute') });
    const lo = Math.min(...bi.map(q => Number.isFinite(q.lo) ? q.lo : q.b)), hi = Math.max(...bi.map(q => Number.isFinite(q.hi) ? q.hi : q.b)), Y = v => y0 + h - (v - lo) / Math.max(0.01, hi - lo) * h;
    let s = `<path d="M${bi.map(q => `${X(q.t).toFixed(1)},${Y(Number.isFinite(q.hi) ? q.hi : q.b).toFixed(1)}`).join('L')}L${bi.slice().reverse().map(q => `${X(q.t).toFixed(1)},${Y(Number.isFinite(q.lo) ? q.lo : q.b).toFixed(1)}`).join('L')}Z" fill="#60a5fa" fill-opacity="0.2"/>`
      + `<path d="M${bi.map(q => `${X(q.t).toFixed(1)},${Y(q.b).toFixed(1)}`).join('L')}" fill="none" stroke="#2563eb" stroke-width="${1.3 * S}"/>`;
    [lo, (lo + hi) / 2, hi].forEach(v => { s += txt(PL - 4 * S, tY(Y(v), y0, h), v.toFixed(2).replace('.', ','), { a: 'end', c: R('mute') }); }); return s; });
  // 4) Benioff: kendi başlangıcından; yoğun dönem başındaki birikim değeri korunur (sıfırlanmaz)
  const bn = benAyni ? ben.filter(p => p.t >= K.yogun.t) : [];
  out += panel('Benioff', 100 * S, (y0, h) => { if (!bn.length) return txt(PL + PW / 2, y0 + h / 2, benAyni ? 'Bu dönemde Benioff verisi yok' : 'Benioff serisi sitenin toplamıyla eşleşmedi — çizilmedi', { a: 'middle', c: R('mute') });
    const s0 = K.ben.baslangicDegeri, s1 = bn[bn.length - 1].s, Y = v => y0 + h - (v - s0) / Math.max(1, s1 - s0) * h; let d = `M${X(Math.max(bn[0].t, K.eksen.t0)).toFixed(1)},${Y(s0).toFixed(1)}`, prev = s0;
    bn.forEach(p => { d += `L${X(p.t).toFixed(1)},${Y(prev).toFixed(1)}L${X(p.t).toFixed(1)},${Y(p.s).toFixed(1)}`; prev = p.s; });
    return `<path d="${d}" fill="none" stroke="#a855f7" stroke-width="${1.3 * S}"/>` + txt(PL - 4 * S, y0 + fs, '', {}); }, true);
  // Ortak takvim ekseni etiketleri (yalnız en alt panelin altında, grafik alanı dışında)
  E.liste.forEach(e => { out += txt(X(e.t), y + fs + 4 * S, e.etiket, { a: 'middle', c: R('mute') }); }); y += fs + 12 * S;
  const svg = `<svg viewBox="0 0 ${W} ${y.toFixed(0)}" xmlns="http://www.w3.org/2000/svg" style="background:${R('bg')}">${out}</svg>`;
  document.getElementById('sekil').innerHTML = svg;
  // Çakışma denetimi: bütün metin kutuları
  const svgEl = document.querySelector('#sekil svg'), sr = svgEl.getBoundingClientRect(), kz = W / sr.width; // ekran → viewBox ölçeği (döndürülmüş metinler doğru ölçülür)
  const tb = [...document.querySelectorAll('#sekil text')].filter(t => t.textContent).map(t => { const r = t.getBoundingClientRect(); return { x: (r.left - sr.left) * kz, y: (r.top - sr.top) * kz, width: r.width * kz, height: r.height * kz, s: t.textContent }; }), cak = [];
  const tasanL = tb.filter(r => r.x < -0.5 || r.x + r.width > W + 0.5 || r.y < -0.5).map(r => r.s), tasan = tasanL.length; // tuval kenarından taşan metin
  for (let i = 0; i < tb.length; i++) for (let j = i + 1; j < tb.length; j++) { const a = tb[i], b = tb[j]; if (a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5) cak.push([i, j]); }
  // Bilgi satırı (yalnız mevcut değerler; tahmin yok)
  const bilgi = [secim ? `Seçilen dönem: ${tarih(secim.t0)} – ${tarih(secim.t1)}` : null, `Katalog: ${tarih(K.katalog.t0)} – ${tarih(K.katalog.t1)} (${K.katalog.n} olay)`,
    `Yoğun kayıt başlangıcı: ${tarih(K.yogun.t)} (yıllık ≥ ${K.yogun.k} olay ölçütü)`, K.seyrek ? `Seyrek tarihsel dönem: ${yil(K.seyrek.t0)}–${yil(K.seyrek.t1)}, ${K.seyrek.n} kayıt (şeritte)` : null,
    `M–t: ${tarih(K.mt.t0)} – ${tarih(K.mt.t1)} (${K.mt.n} olay${liste.length > ornS.length ? `; çizimde ${ornS.length} olaylık zaman dengeli örneklem + M ≥ ${String(MT_BUYUK).replace('.', ',')} olayların tümü (${buyukEk.length} ek)` : ''})`,
    K.bt.yok ? 'b(t): geçerli tahmin yok' : `b(t): ilk geçerli pencere ${tarih(K.bt.t0)}, son ${tarih(K.bt.t1)} (${K.bt.n} pencere; N = ${w.eval('BT_WIN_N')}, adım ${bts.step ?? w.btDefaultStep()})${K.bt.seyrekteKalan ? `; ${K.bt.seyrekteKalan} pencere seyrek dönemde (ana eksende yok)` : ''}${K.bt.seyrekOlayIceren ? `; ${K.bt.seyrekOlayIceren} pencere seyrek dönem olaylarını içerir` : ''}`,
    K.ben.yok ? 'Benioff: yok' : `Benioff: kendi başlangıcı ${tarih(K.ben.kendiBaslangici)}; ana eksende ${tarih(K.ben.t0)} – ${tarih(K.ben.t1)} (yoğun dönem başındaki birikim korunur)`,
    gr ? `Mc = ${String(gr.mc).replace('.', ',')} (maksimum eğrilik + 0,2)` : null].filter(Boolean);
  document.getElementById('bilgi').innerHTML = bilgi.join(' · ');
  // Dinamik başlık: ad kaynağı zinciri + sitenin kendi istatistikleri (yeniden hesap yok)
  const doc = w.document, kul = (doc.getElementById('posterRegion') || {}).value || '';
  const lit = (() => { try { if (!w.eval('litRegionLayer')) return ''; const z = doc.getElementById('litRegionZoneSel'), gS = doc.getElementById('litRegionGroupSel');
    const zt = z && z.selectedIndex >= 0 && z.value ? z.options[z.selectedIndex].text : '', gt = gS && gS.selectedIndex >= 0 && gS.value ? gS.options[gS.selectedIndex].text : ''; return zt || gt; } catch (e) { return ''; } })();
  const rb = (() => { try { const r = w.eval('regionRect'); if (r && r.getBounds) { const b = r.getBounds(); return [b.getSouth(), b.getNorth(), b.getWest(), b.getEast()]; } } catch (e) {} 
    const la = liste.map(e => e.lat), lo = liste.map(e => e.lon); return [Math.min(...la), Math.max(...la), Math.min(...lo), Math.max(...lo)]; })();
  const mx = liste.reduce((a, e) => (Number.isFinite(mOf(e)) && (!a || mOf(e) > mOf(a)) ? e : a), null);
  let kaynaklar = [...new Set(liste.map(e => e.src).filter(Boolean))].sort();
  if (!kaynaklar.length) { try { const rs = w.eval('historicalMode') ? '' : String(w.eval('regionSource') || ''); kaynaklar = rs ? [{ emsc: 'EMSC (canlı FDSN)', usgs: 'USGS (canlı FDSN)', afad: 'AFAD' }[rs] || rs.toUpperCase()] : []; } catch (e) {} }
  const BS = baslikUret({ kullanici: kul, literatur: lit, places: liste.map(e => e.place), bb: rb, kapsam: K, dil: DIL, kaynaklar,
    gr: gr ? { mc: gr.mc, b: gr.b, lo: gr.lo, hi: gr.hi, n: gr.n } : null, mmaks: mx ? { m: mOf(mx), t: mx.time.getTime(), tur: mx.mw != null ? 'Mw' : (mx.mtype || '') } : null });
  document.getElementById('bBaslik').textContent = BS.baslik; document.getElementById('bAlt').textContent = BS.altBaslik; document.getElementById('bNot').textContent = BS.adNotu;
  const bEl = document.getElementById('baslik'), bTasma = [...bEl.querySelectorAll('h1,div')].filter(e => e.scrollWidth > e.clientWidth + 1).length;
  return { kapsam: K, benAyni, benToplamSite: bT.total, benToplam: ben.length ? ben[ben.length - 1].s : null, mtBuyukEk: buyukEk.length, mtMaksCizimde: orn.length ? Math.max(...orn.map(mOf)) : null, metinSayisi: tb.length, cakisma: cak.length, tasan, tasanL, baslik: BS, bTasma, genislik: W, poster: POSTER, bilgi };
}
let imza = '', surum = 0;   // site durumu değişince (yeni bölge, dönem, ad) yeniden çizilir; yeniden hesap yok, yalnız okuma
const bekle = window.__kapsamKur = setInterval(() => { try { const w = fr.contentWindow; if (!w || !w.document.querySelector('#tmSvg circle') || !w.lastBenioff) return;
  const L0 = w.eval('lastTmEvList') || [], bt = w.eval('lastBts'), rr = w.eval('regionRect');
  const yeni = [L0.length, L0.length && +L0[0].time, L0.length && +L0[L0.length - 1].time, bt && (bt.ser || bt.series || []).length, w.lastBenioff.total, (w.document.getElementById('posterRegion') || {}).value,
    rr && rr.getBounds ? rr.getBounds().toBBoxString() : '', !!w.eval('litRegionLayer')].join('|');
  if (yeni === imza) return; const r = ciz(w); if (!r) return; imza = yeni; r.surum = ++surum; window.__kapsam = r;
  durum.textContent = `çizim ${surum} · çakışma ${r.cakisma} · taşma ${r.tasan + r.bTasma} · Benioff eşleşmesi ${r.benAyni ? 'evet' : 'HAYIR'}`; } catch (e) { durum.textContent = 'hata: ' + e.message; } }, 700);

})();
