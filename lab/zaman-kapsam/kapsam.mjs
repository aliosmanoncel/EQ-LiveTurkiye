// EQ-Live zaman kapsamı — saf modül (PROTOTİP, 2026-11-29). SİTEYE BAĞLI DEĞİL; hiçbir hesap yeniden yapılmaz ya da değiştirilmez.
// Kullanıcı kararı (2026-11-29 14:08): ana analiz ekseni = YOĞUN kayıt dönemi; seyrek tarihsel dönem ayrı, açıkça tanımlı bilgi şeridinde.
// Kesik/sıkıştırılmış eksen YOK (gerçek zaman ilişkisi korunur). Tarihsel kayıtlar silinmez ya da yok sayılmaz.
// Dört ayrı tanım: secim (kullanıcının seçtiği dönem) · katalog (ilk–son olay) · yogun (yoğun kayıt başlangıcı) · panel analiz aralıkları.
// Hiçbir panel kendi geçerli aralığı dışında çizgi, güven bandı ya da sıfır değer üretmez; enterpolasyon yok.
export const SURUM = 'zaman-kapsam/0.1.0 (2026-11-29)';
export const YOGUN = { minYillik: 3, medyanPay: 0.10, kapsamaPay: 0.90, kenarPay: 0.25 };
const YIL = 31557600000, yilOf = t => new Date(t).getUTCFullYear();

// Yoğun kayıt başlangıcı: en erken y0 yılı ki [y0, son yıl] aralığındaki yılların ≥ %90'ında yıllık olay sayısı ≥ k
// (k = max(3, olaylı yılların medyan sayısının %10'u)). Veri yoğunluğuna dayalı, kaynak adından bağımsız; seyrek dönem yoksa = katalog başı.
export function yogunBaslangic(zamanlar, o = {}) {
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
export function kapsam(g) {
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
export function etiketler(t0, t1, genislikPx, minPx = 42) {
  const span = (t1 - t0) / YIL, adimlar = [1 / 12, 2 / 12, 3 / 12, 6 / 12, 1, 2, 5, 10, 20, 25, 50];
  const ad = adimlar.find(a => genislikPx / (span / a) >= minPx) || 100, out = [];
  if (ad >= 1) { for (let y = Math.ceil(yilOf(t0) / ad) * ad; y <= yilOf(t1); y += ad) { const t = Date.UTC(y, 0, 1); if (t >= t0 && t <= t1) out.push({ t, etiket: String(y) }); } }
  else { const ay = Math.round(ad * 12), d = new Date(t0); let y = d.getUTCFullYear(), m = Math.ceil(d.getUTCMonth() / ay) * ay; for (;;) { if (m >= 12) { y++; m -= 12; } const t = Date.UTC(y, m, 1); if (t > t1) break; if (t >= t0) out.push({ t, etiket: `${y}-${String(m + 1).padStart(2, '0')}` }); m += ay; } }
  return { adimYil: ad, liste: out };
}
