// #48 ek analiz — "olası sabit derinlik" ölçütünün yanlış pozitif (YP) ve yanlış negatif (YN) davranışı (2026-11-29).
// SALT OKUNUR: data/ ve sınıflandırıcı değiştirilmez. Fiziksel yorum yapılmaz; yalnız ölçütün istatistiksel ayırt etme gücü sınanır.
import fs from 'fs';
import { siniflandir, ESIK, donemOf } from './derinlik_kalite.mjs';
const ROOT = process.argv[2], J = f => JSON.parse(fs.readFileSync(`${ROOT}/${f}`, 'utf8'));
const OUT = {};

// ---------- 0) Veri kümeleri (kaynak|dönem grupları) ----------
const kumeler = {
  'EMSC+ISC Türkiye (eq_historical)': J('data/eq_historical.json').events,
  'EMSC Marmara ML≥2 (eq_marmara_catalog)': J('data/eq_marmara_catalog.json').events,
  'AFAD Marmara (eq_marmara_afad; 2000 kayıt)': J('data/eq_marmara_afad.json').events.map(e => ({ ...e, src: 'AFAD' })),
  'USGS yıllık (eq_annual_usgs)': J('data/eq_annual_usgs.json').events.map(e => ({ ...e, src: 'USGS' })),
  'ISC-GEM küresel': (() => { const g = J('data/iscgem_global.json'), A = g.alanlar, ix = k => A.indexOf(k);
    return g.olaylar.map(r => ({ time: r[ix('t')], dep: r[ix('dep')], dep_q: r[ix('dep_q')], dep_unc: r[ix('dep_unc')], mag: r[ix('M')], src: 'ISCGEM' })); })(),
};

// ---------- 1) Ondalık çözünürlük fazlalık oranı ----------
// Model (sabitleme yok): her olay p olasılıkla 0,1 km, (1−p) olasılıkla tamsayı çözünürlükte raporlanır; gerçek yoğunluk f, 1 km ölçeğinde düzgün.
//   E[n(v,0)] ≈ N f(v)[(1−p) + 0,1p],  E[n(v ± ondalık, 8 kutu: v−0,4…v+0,4 tamsayı hariç)] ≈ N f(v)·0,8p
//   → beklenen oran R0 = ((1−p)+0,1p)/(0,8p); fazlalık F = gözlenen oran / R0. F ≫ 1: tamsayı değerde yuvarlamayla açıklanamayan nokta kütlesi.
// Sınırlılık: p'nin değerden bağımsız olduğu varsayılır (EMSC birden çok ajansı birleştirir; ajans karışımı değere göre değişebilir).
function fazlalik(olaylar) {
  const G = new Map();
  olaylar.forEach(e => { const d = +e.dep; if (!Number.isFinite(d) || d <= 0) return; const g = `${String(e.src).toUpperCase()}|${donemOf(e.time)}`;
    if (!G.has(g)) G.set(g, []); G.get(g).push(d); });
  const r = {};
  for (const [g, D] of G) { if (D.length < ESIK.enAzGrup) continue;
    const ond = D.filter(d => Math.abs(d - Math.round(d)) > 1e-6).length, p = ond / D.length, R0 = p > 0 ? ((1 - p) + 0.1 * p) / (0.8 * p) : null;
    const tam = {}; for (let v = 1; v <= 40; v++) { const n0 = D.filter(d => Math.abs(d - v) < 1e-6).length, nd = D.filter(d => Math.abs(d - v) <= 0.4 + 1e-6 && Math.abs(d - v) > 1e-6).length;
      tam[v] = { n0, nd, pay: +(n0 / D.length).toFixed(4), F: R0 && nd >= 5 ? +((n0 / nd) / R0).toFixed(2) : null }; }
    r[g] = { n: D.length, p: +p.toFixed(3), R0: R0 && +R0.toFixed(2), tam }; }
  return r;
}

// ---------- 2) Sınıflandırıcı çıktısı + fazlalık ile çapraz tablo ----------
OUT.gruplar = {};
for (const [ad, ev] of Object.entries(kumeler)) {
  const S = siniflandir(ev), F = fazlalik(ev);
  OUT.gruplar[ad] = S.ozet.filter(o => o.n >= ESIK.enAzGrup).map(o => { const f = F[`${o.kaynak}|${o.donem}`] || {};
    const isaret = new Set(o.olasiSabit.map(s => s.deger));
    // ≥ %5 pay taşıyan bütün tamsayılar (işaretli/işaretsiz) + fazlalıkları
    const aday = f.tam ? Object.entries(f.tam).filter(([, t]) => t.pay >= ESIK.sikPay).map(([v, t]) => ({ deger: +v, pay: t.pay, F: t.F, nd: t.nd, isaretli: isaret.has(+v) })) : [];
    const yuksekF_isaretsiz = f.tam ? Object.entries(f.tam).filter(([v, t]) => t.F !== null && t.F >= 5 && t.pay >= 0.01 && !isaret.has(+v)).map(([v, t]) => ({ deger: +v, pay: t.pay, F: t.F })) : [];
    return { kaynak: o.kaynak, donem: o.donem, n: o.n, p_ondalik: f.p, isaretli: o.olasiSabit.map(s => ({ ...s, F: f.tam && f.tam[s.deger] ? f.tam[s.deger].F : null })), pay5_adaylari: aday, yuksekFazlalik_isaretsiz: yuksekF_isaretsiz }; });
}

// ---------- 3) Sentetik benzetim: sabitleme YOKKEN işaretleme oranı (YP) ve VARKEN yakalama oranı (duyarlılık) ----------
let tohum = 20261129; const rnd = () => (tohum = (tohum * 1664525 + 1013904223) >>> 0) / 4294967296;
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
const ornek = (N, uret, p) => Array.from({ length: N }, () => { let d; do d = uret(); while (d <= 0.05); return { time: '2021-01-01', src: 'SIM', dep: rnd() < p ? Math.round(d * 10) / 10 : Math.round(d) }; });
const dagilimlar = {
  'normal μ=8, σ=0,7': () => 8 + 0.7 * gauss(), 'normal μ=8, σ=1,0': () => 8 + 1.0 * gauss(), 'normal μ=8, σ=1,5': () => 8 + 1.5 * gauss(),
  'normal μ=8, σ=2,5': () => 8 + 2.5 * gauss(), 'normal μ=8, σ=4': () => 8 + 4 * gauss(),
  'lognormal medyan 8, σln=0,5': () => 8 * Math.exp(0.5 * gauss()), 'iki tepeli 6±1,5 / 14±3': () => rnd() < 0.6 ? 6 + 1.5 * gauss() : 14 + 3 * gauss(),
};
const KOS = 200; OUT.benzetim = { tekrar: KOS, yp: {}, duyarlilik: {} };
for (const [ad, u] of Object.entries(dagilimlar)) for (const N of [100, 1000, 10000]) for (const p of [0.03, 0.25]) {
  let isaret = 0; for (let k = 0; k < KOS; k++) if (siniflandir(ornek(N, u, p)).ozet.some(o => o.olasiSabit.length)) isaret++;
  OUT.benzetim.yp[`${ad} | N=${N} | p=${p}`] = +(isaret / KOS).toFixed(3); }
// Duyarlılık: geniş dağılım (normal 8±4) + 5 km'de ek nokta kütlesi q
for (const q of [0.02, 0.05, 0.10, 0.20]) for (const N of [100, 1000, 10000]) {
  let yak = 0; for (let k = 0; k < KOS; k++) { const E = ornek(N, dagilimlar['normal μ=8, σ=4'], 0.25).map(e => rnd() < q ? { ...e, dep: 5 } : e);
    if (siniflandir(E).ozet.some(o => o.olasiSabit.some(s => s.deger === 5))) yak++; }
  OUT.benzetim.duyarlilik[`5 km nokta kütlesi q=${q} | N=${N}`] = +(yak / KOS).toFixed(3); }
// Dar gerçek küme + nokta kütlesi YOK, sabitleme benzeri: σ=0,5 kümenin tepe değeri işaretleniyor mu (YP vakası olarak)
// ---------- 4) EMSC–AFAD olay eşleştirmesi (Marmara): EMSC'de işaretli değerdeki olayların AFAD derinlik dağılımı ----------
{ const em = kumeler['EMSC Marmara ML≥2 (eq_marmara_catalog)'], af = kumeler['AFAD Marmara (eq_marmara_afad; 2000 kayıt)'];
  const Sem = siniflandir(em), t = e => Date.parse(/Z$|[+-]\d\d:?\d\d$/.test(e.time) ? e.time : e.time + 'Z'), km = (a, b) => { const R = 6371, r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r; return R * Math.hypot(x, y); };
  const afS = af.map(e => ({ ...e, T: t(e) })).sort((a, b) => a.T - b.T), Ts = afS.map(e => e.T);
  const bul = T => { let lo = 0, hi = Ts.length; while (lo < hi) { const m = (lo + hi) >> 1; if (Ts[m] < T) lo = m + 1; else hi = m; } return lo; };
  const es = []; em.forEach((e, i) => { const T = t(e); let en = null; for (let j = bul(T - 10000); j < afS.length && afS[j].T <= T + 10000; j++) { const a = afS[j], d = km(e, a);
      if (d <= 30 && Math.abs((+a.mag) - (+e.mag)) <= 0.6 && (!en || Math.abs(a.T - T) < Math.abs(en.a.T - T))) en = { a, d }; }
    if (en) es.push({ emDep: +e.dep, afDep: +en.a.dep, sinif: Sem.siniflar[i].sinif, grup: Sem.siniflar[i].grup }); });
  const ozet = (L) => { const af7 = L.filter(x => Math.abs(x.afDep - 7) < 1e-6).length, dif = L.map(x => Math.abs(x.afDep - x.emDep)).sort((a, b) => a - b);
    const ort = dif[dif.length >> 1], q = (a, f) => a[Math.floor(f * (a.length - 1))], afd = L.map(x => x.afDep).sort((a, b) => a - b);
    return { n: L.length, medyan_abs_fark_km: ort, AFAD_derinlik_ceyrekler: L.length ? [q(afd, 0.25), q(afd, 0.5), q(afd, 0.75)] : null, AFAD_tam7_payi: L.length ? +(af7 / L.length).toFixed(3) : null,
      AFAD_EMSCdegeri_pm1km_payi: L.length ? +(L.filter(x => Math.abs(x.afDep - x.emDep) <= 1).length / L.length).toFixed(3) : null }; };
  const deger = v => es.filter(x => Math.abs(x.emDep - v) < 1e-6);
  OUT.eslestirme = { olcut: '|Δt| ≤ 10 s, uzaklık ≤ 30 km, |ΔM| ≤ 0,6; AFAD kümesi 2000 kayıt (2001–2025, örneklenmiş)', toplam: es.length,
    EMSC_isaretli: ozet(es.filter(x => x.sinif === 'olasi_sabit')), EMSC_olcum: ozet(es.filter(x => x.sinif === 'olcum')),
    deger: Object.fromEntries([2, 5, 7, 8, 10, 3, 4, 6, 9, 11, 12].map(v => [v, { ...ozet(deger(v)), EMSC_isaretli_mi: deger(v).some(x => x.sinif === 'olasi_sabit') }])) }; }

// ---------- 5) ISC-GEM dep_q / dep_unc ile karşılaştırma (bağımsız kalite bayrağı) ----------
{ const ev = kumeler['ISC-GEM küresel'], S = siniflandir(ev), say = {};
  ev.forEach((e, i) => { const k = `${S.siniflar[i].sinif}|dep_q=${e.dep_q ?? '—'}|unc=${e.dep_unc == null ? 'yok' : 'var'}`; say[k] = (say[k] || 0) + 1; });
  OUT.iscgem = Object.fromEntries(Object.entries(say).sort((a, b) => b[1] - a[1])); }

// ---------- 6) EMSC 2020+ 5 km: yıl ve büyüklük kararlılığı (betimsel) ----------
{ const tumu = kumeler['EMSC+ISC Türkiye (eq_historical)'].filter(e => e.src === 'EMSC' && +String(e.time).slice(0, 4) >= 2020), yil = {}, mb = {};
  tumu.forEach(e => { const y = String(e.time).slice(0, 4), b = (+e.mag < 2.5 ? '<2,5' : +e.mag < 3.5 ? '2,5–3,4' : +e.mag < 4.5 ? '3,5–4,4' : '≥4,5');
    for (const [K, k] of [[yil, y], [mb, b]]) { K[k] = K[k] || { n: 0, d5: 0, d7: 0, d10: 0, ond: 0 }; K[k].n++; if (+e.dep === 5) K[k].d5++; if (+e.dep === 7) K[k].d7++; if (+e.dep === 10) K[k].d10++; if (Math.abs(e.dep - Math.round(e.dep)) > 1e-6) K[k].ond++; } });
  const pay = K => Object.fromEntries(Object.entries(K).map(([k, v]) => [k, { n: v.n, '5km': +(v.d5 / v.n).toFixed(3), '7km': +(v.d7 / v.n).toFixed(3), '10km': +(v.d10 / v.n).toFixed(3), ondalik: +(v.ond / v.n).toFixed(3) }]));
  OUT.emsc2020 = { yil: pay(yil), buyukluk: pay(mb) }; }

fs.writeFileSync(process.argv[3], JSON.stringify(OUT, null, 1)); console.log('yazıldı', process.argv[3]);
