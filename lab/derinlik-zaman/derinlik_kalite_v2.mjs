// EQ-Live derinlik kalite sınıflandırması — SÜRÜM 2.0.0 ADAY (2026-11-29). SİTEYE BAĞLI DEĞİL; ayrı prototip olarak kalır.
// Kullanıcı kararıyla sabitlenen parametreler (2026-11-29 15:38): fEnAz = 1,5 · enAzGrup = 500 · rejim %10 / %15 / %5 ·
// rejim aynı kaynak/katalog ürününün TAM kapsamından (o.segmentler) · tamsayı rejiminde tepe → 'belirlenemez' (çözünürlük yetersiz).
// Not: benzetimde gözlenen %0 yanlış pozitif yalnız TEST EDİLEN benzetim koşulları için geçerlidir; genel garanti değildir.
// 1.0.0 (derinlik_kalite.mjs) REFERANS olarak değiştirilmeden korunur; bu modül ondan bağımsızdır ve aynı arayüzü sunar:
//   siniflandir(olaylar, o) → { siniflar[{sinif, gerekce[], grup}], ozet[], sayac, surum }
// Üçlü karar (tamsayı derinlik değerleri için): 'olasi_sabit' | 'belirlenemez' | 'olcum'. Ayrıca değişmeyen sınıflar:
// 'eksik' (derinlik yok; asla 0 yapılmaz), 'sifir_belirsiz' (tam 0 km), 'dusuk_kalite' (ISC-GEM dep_q = C).
// #48 incelemesindeki öneriler (Ö1–Ö6):
//  Ö1 Grup = kaynak × RAPORLAMA REJİMİ. Rejim yıllık ondalık raporlama payından, HİSTEREZİSLE belirlenir: ilk yıl ≥ rejimEsik →
//     'ondalikli'; sonra tamsayı rejiminden ondalıklıya pay ≥ rejimGir (%15), ondalıklıdan tamsayıya pay < rejimCik (%5) ile geçilir
//     (eşik çevresinde yıldan yıla gidip gelme tek yıllık parçalar üretmesin). Olay sayısı az olan yıllar önceki rejimi alır;
//     aynı rejimdeki ardışık yıllar tek segmenttir. Bölgesel alt kümede rejim, o.segmentler ile tam kaynak kataloğundan verilebilir.
//     Sabit on yıllık dönemler kullanılmaz (EMSC 2024 çözünürlük kırılması gibi değişimler grupları karıştırmasın).
//  Ö2 Ondalıklı rejimde birincil kanıt ONDALIK FAZLALIK sınamasıdır: tamsayı v'deki sayım n0, v ± 0,1…0,4 ondalık sayımı nd.
//     Karışık çözünürlüklü yuvarlama modelinde (sabitleme yok) π0 = R0/(1+R0), R0 = ((1−p)+0,1p)/(0,8p). Tek yönlü binom (normal
//     yaklaşımı) z sınaması, Bonferroni düzeltmeli α; ayrıca etki büyüklüğü F = (n0/nd)/R0 ≥ fEnAz ve pay ≥ payEnAz.
//     Anlamlı → 'olasi_sabit'. Şekil ölçütü sağlanıp fazlalık anlamlı değilse → 'belirlenemez' (dar gerçek küme ile ayrılamaz).
//     Tamsayı rejiminde ondalık kanıt yoktur: şekil ölçütü sağlanırsa → 'belirlenemez' (çözünürlük yetersiz). Bilinen varsayılan
//     değerler yalnız gerekçe metadata'sıdır; sınıf belirlemez (1.0.0 kararıyla aynı).
//  Ö3 Şekil ölçütünde komşu ortancası, öteki aday değerler (pay ≥ sikPay ve yerel tepe) ÇIKARILARAK hesaplanır.
//  Ö4 Grup alt sınırı enAzGrup = 500; daha küçük gruplarda adaylar 'belirlenemez' (küçük grup).
//  Ö5 Katalogun kendi derinlik kalite alanı önceliklidir: dep_q = 'A' → 'olcum' (gerekçe: katalog_kalite_A), değer adayda olsa bile.
//  Ö6 Bağımsız katalog uyumu sınıf belirlemez; bagimsizUyum() yalnız destekleyici rapor üretir (Wilson %95 GA).
// Hiçbir derinlik değeri değiştirilmez.

import { BILINEN_VARSAYILANLAR } from './derinlik_kalite.mjs';
export { BILINEN_VARSAYILANLAR };
export const SURUM = 'derinlik-kalite/2.0.0-aday (2026-11-29)';
export const ESIK = { sikPay: 0.05, tepeKat: 3, komsuKm: 3, enAzGrup: 500, rejimEsik: 0.10, rejimGir: 0.15, rejimCik: 0.05, rejimYilEnAz: 30, alfa: 0.001, fEnAz: 1.5, payEnAz: 0.01, vMaks: 60 };
const sayi = v => v !== null && v !== undefined && v !== '' && Number.isFinite(+v);
const ondalik = d => Math.abs(d - Math.round(d)) > 1e-6;
const yilOf = t => new Date(t).getUTCFullYear();
// Standart normal üst kuyruk (Abramowitz–Stegun 26.2.17)
function ustKuyruk(z) { if (z < 0) return 1 - ustKuyruk(-z); const t = 1 / (1 + 0.2316419 * z), d = 0.3989422804014327 * Math.exp(-z * z / 2);
  return d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); }

// Ö1: kaynak başına yıllık ondalık payı → rejim segmentleri [{kaynak, rejim, y0, y1}]
export function rejimSegmentleri(olaylar, o = {}) {
  const E = { ...ESIK, ...o }, Y = new Map();
  olaylar.forEach(e => { if (!sayi(e.dep) || +e.dep === 0) return; const k = String(e.src || o.kaynak || 'katalog').toUpperCase(), y = yilOf(e.time);
    if (!Y.has(k)) Y.set(k, new Map()); const m = Y.get(k); const c = m.get(y) || { n: 0, o: 0 }; c.n++; if (ondalik(+e.dep)) c.o++; m.set(y, c); });
  const seg = [];
  for (const [k, m] of Y) { const yillar = [...m.keys()].sort((a, b) => a - b); let onceki = null, s = null;
    for (const y of yillar) { const c = m.get(y), q = c.o / c.n; let r;
      if (onceki === null) r = q >= E.rejimEsik ? 'ondalikli' : 'tamsayi';
      else if (c.n < E.rejimYilEnAz) r = onceki;
      else r = onceki === 'tamsayi' ? (q >= E.rejimGir ? 'ondalikli' : 'tamsayi') : (q < E.rejimCik ? 'tamsayi' : 'ondalikli');
      if (!s || s.rejim !== r) { s = { kaynak: k, rejim: r, y0: y, y1: y }; seg.push(s); } else s.y1 = y; onceki = r; } }
  return seg;
}
const segAd = s => `${s.kaynak}|${s.rejim}|${s.y0}–${s.y1}`;

export function siniflandir(olaylar, o = {}) {
  const E = { ...ESIK, ...o }, kaynakAdi = e => String(e.src || o.kaynak || 'katalog').toUpperCase();
  const SEG = o.segmentler || rejimSegmentleri(olaylar, o), segBul = e => { const k = kaynakAdi(e), y = yilOf(e.time); return SEG.find(s => s.kaynak === k && y >= s.y0 && y <= s.y1) || null; };
  const gruplar = new Map(), segOf = olaylar.map(e => (sayi(e.dep) && +e.dep !== 0) ? segBul(e) : null);
  olaylar.forEach((e, i) => { const s = segOf[i]; if (!s) return; const g = segAd(s);
    if (!gruplar.has(g)) gruplar.set(g, { ...s, n: 0, ond: 0, say: new Map(), dec: new Map() });
    const G = gruplar.get(g), d = +e.dep; G.n++; if (ondalik(d)) { G.ond++; const v = Math.round(d); if (Math.abs(d - v) <= 0.4 + 1e-6) G.dec.set(v, (G.dec.get(v) || 0) + 1); }
    else G.say.set(Math.round(d), (G.say.get(Math.round(d)) || 0) + 1); });
  const ozet = [];
  for (const [g, G] of gruplar) {
    G.karar = new Map(); const p = G.ond / G.n, pay = v => (G.say.get(v) || 0) / G.n;
    // Şekil adayları (pay ≥ sikPay, yerel tepe); Ö3: komşu ortancası öteki adaylar çıkarılarak
    const yerelTepe = v => { const c = G.say.get(v) || 0; return c >= (G.say.get(v - 1) || 0) && c >= (G.say.get(v + 1) || 0); };
    const adaylar = [...G.say.keys()].filter(v => pay(v) >= E.sikPay && yerelTepe(v)), adaySet = new Set(adaylar);
    const sekil = v => { const kom = []; for (let d = 1; d <= E.komsuKm; d++) for (const u of [v - d, v + d]) if (!adaySet.has(u)) kom.push(G.say.get(u) || 0);
      if (!kom.length) return true; const med = kom.slice().sort((a, b) => a - b)[kom.length >> 1]; return (G.say.get(v) || 0) >= E.tepeKat * Math.max(med, 1); };
    const R0 = p > 0 ? ((1 - p) + 0.1 * p) / (0.8 * p) : null, pi0 = R0 ? R0 / (1 + R0) : null, alfa = E.alfa / E.vMaks;
    const fazlalik = v => { const n0 = G.say.get(v) || 0, nd = G.dec.get(v) || 0, n = n0 + nd; if (!pi0 || n < 20) return null;
      const z = (n0 / n - pi0) / Math.sqrt(pi0 * (1 - pi0) / n), F = nd > 0 ? (n0 / nd) / R0 : Infinity; return { n0, nd, z: +z.toFixed(2), pTek: ustKuyruk(z), F: Number.isFinite(F) ? +F.toFixed(2) : null, anlamli: ustKuyruk(z) < alfa && F >= E.fEnAz }; };
    const bil = v => { const b = BILINEN_VARSAYILANLAR.filter(x => x.kaynak === G.kaynak && x.deger === v); return b.some(x => x.dayanak === 'yaygın') ? ['bilinen_varsayilan'] : b.length ? ['onceden_gozlenen_kume'] : []; };
    for (const v of G.say.keys()) { if (v < 1 || v > E.vMaks) continue;
      const sk = adaySet.has(v) && sekil(v);
      if (G.n < E.enAzGrup) { if (adaySet.has(v)) G.karar.set(v, { sinif: 'belirlenemez', gerekce: ['kucuk_grup', 'sik_tekrar', ...bil(v)] }); continue; }
      if (G.rejim === 'ondalikli') { const f = fazlalik(v);
        if (f && f.anlamli && pay(v) >= E.payEnAz) G.karar.set(v, { sinif: 'olasi_sabit', gerekce: ['ondalik_fazlalik', ...(sk ? ['yerel_tepe'] : []), ...bil(v)], fazlalik: f });
        else if (sk) G.karar.set(v, { sinif: 'belirlenemez', gerekce: ['yerel_tepe', 'ondalik_fazlalik_yok', ...bil(v)], fazlalik: f }); }
      else if (sk) G.karar.set(v, { sinif: 'belirlenemez', gerekce: ['yerel_tepe', 'cozunurluk_yetersiz', ...bil(v)] }); }
    ozet.push({ kaynak: G.kaynak, rejim: G.rejim, donem: `${G.y0}–${G.y1}`, n: G.n, ondalikPay: +p.toFixed(3),
      kararlar: [...G.karar.entries()].sort((a, b) => a[0] - b[0]).map(([v, k]) => ({ deger: v, pay: +pay(v).toFixed(3), sinif: k.sinif, gerekce: k.gerekce, ...(k.fazlalik ? { F: k.fazlalik.F, z: k.fazlalik.z } : {}) })) });
  }
  const siniflar = olaylar.map((e, i) => {
    const s = segOf[i], g = s ? segAd(s) : `${kaynakAdi(e)}|—`, dq = e.dep_q === 'C' ? ['dusuk_kalite_dep_q_C'] : [];
    if (!sayi(e.dep)) return { sinif: 'eksik', gerekce: ['derinlik_yok'], grup: g };
    if (+e.dep === 0) return { sinif: 'sifir_belirsiz', gerekce: ['tam_0_km', ...dq], grup: g };
    if (e.dep_q === 'A') return { sinif: 'olcum', gerekce: ['katalog_kalite_A'], grup: g };   // Ö5
    const G = gruplar.get(g), d = +e.dep, k = !ondalik(d) && G ? G.karar.get(Math.round(d)) : null;
    if (k) return { sinif: k.sinif, gerekce: [...k.gerekce, ...dq], grup: g };
    if (dq.length) return { sinif: 'dusuk_kalite', gerekce: dq, grup: g };
    return { sinif: 'olcum', gerekce: [], grup: g };
  });
  const sayac = siniflar.reduce((a, s) => (a[s.sinif] = (a[s.sinif] || 0) + 1, a), {});
  return { siniflar, ozet: ozet.sort((a, b) => a.kaynak.localeCompare(b.kaynak) || a.donem.localeCompare(b.donem)), sayac, surum: SURUM, segmentler: SEG };
}

// Ö6: bağımsız katalog uyumu (yalnız rapor). ciftler: [{ dep, depBagimsiz, sinif }] → sınıf başına ±tol km uyum oranı ve Wilson %95 GA
export function bagimsizUyum(ciftler, tol = 1) {
  const W = (k, n, z = 1.96) => { if (!n) return null; const p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [+(c - h).toFixed(3), +(c + h).toFixed(3)]; };
  const r = {}; for (const c of ciftler) { const s = r[c.sinif] = r[c.sinif] || { n: 0, k: 0 }; s.n++; if (Math.abs(c.dep - c.depBagimsiz) <= tol) s.k++; }
  return Object.fromEntries(Object.entries(r).map(([s, v]) => [s, { n: v.n, uyum: +(v.k / v.n).toFixed(3), ga95: W(v.k, v.n) }]));
}
