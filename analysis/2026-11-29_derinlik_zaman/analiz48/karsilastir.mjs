// 1.0.0 ↔ 2.0.0-prototip karşılaştırması (#48 sınamaları S1–S5 ile aynı veri ve benzetim). Salt okunur; fiziksel yorum yok.
import fs from 'fs';
const WT = '/home/claude/wt-derinlik/lab/derinlik-zaman/', ROOT = '/home/claude/eq-liveturkiye';
const V1 = await import(WT + 'derinlik_kalite.mjs'), V2 = await import(WT + 'derinlik_kalite_v2.mjs');
const J = f => JSON.parse(fs.readFileSync(`${ROOT}/${f}`, 'utf8')), OUT = {};
const isc = (() => { const g = J('data/iscgem_global.json'), A = g.alanlar, ix = k => A.indexOf(k); return g.olaylar.map(r => ({ time: r[ix('t')], dep: r[ix('dep')], dep_q: r[ix('dep_q')], src: 'ISCGEM' })); })();
const kumeler = { 'EMSC+ISC Türkiye': J('data/eq_historical.json').events, 'EMSC Marmara': J('data/eq_marmara_catalog.json').events,
  'AFAD Marmara (örneklem)': J('data/eq_marmara_afad.json').events.map(e => ({ ...e, src: 'AFAD' })), 'USGS yıllık': J('data/eq_annual_usgs.json').events.map(e => ({ ...e, src: 'USGS' })),
  'ISC-GEM küresel': isc, 'Adıyaman fikstürü': J('scripts/fixtures/gk74_ctx_adiyaman_catalog.json').events };
// (1) Gerçek veri: sınıf sayıları ve v2 grup kararları
OUT.gercek = {};
for (const [ad, ev] of Object.entries(kumeler)) { const a = V1.siniflandir(ev), b = V2.siniflandir(ev);
  OUT.gercek[ad] = { n: ev.length, v1: a.sayac, v2: b.sayac, v2gruplar: b.ozet.filter(o => o.kararlar.length).map(o => ({ grup: `${o.kaynak} ${o.rejim} ${o.donem}`, n: o.n, p: o.ondalikPay, kararlar: o.kararlar.map(k => `${k.deger} km %${(k.pay * 100).toFixed(1)} → ${k.sinif}${k.F != null ? ` (F=${k.F}, z=${k.z})` : ''} [${k.gerekce.join(',')}]`) })) };
  if (ad === 'ISC-GEM küresel') { let v1A = 0, v2A = 0; ev.forEach((e, i) => { if (e.dep_q === 'A') { if (a.siniflar[i].sinif === 'olasi_sabit') v1A++; if (b.siniflar[i].sinif === 'olasi_sabit') v2A++; } }); OUT.gercek[ad].olasiSabit_depqA = { v1: v1A, v2: v2A }; }
}
// (1b) Adıyaman: rejim segmentleri tam kaynak kataloğundan (EMSC+ISC Türkiye) — bölgesel alt kümede rejim belirleme gücü düşük
{ const seg = V2.rejimSegmentleri(kumeler['EMSC+ISC Türkiye']), ev = kumeler['Adıyaman fikstürü'], b = V2.siniflandir(ev, { segmentler: seg });
  OUT.segmentler_TR = seg; OUT.gercek['Adıyaman (Türkiye rejimleriyle)'] = { n: ev.length, v2: b.sayac, v2gruplar: b.ozet.filter(o => o.kararlar.length).map(o => ({ grup: `${o.kaynak} ${o.rejim} ${o.donem}`, n: o.n, p: o.ondalikPay, kararlar: o.kararlar.map(k => `${k.deger} km %${(k.pay * 100).toFixed(1)} → ${k.sinif}${k.F != null ? ` (F=${k.F}, z=${k.z})` : ''} [${k.gerekce.join(',')}]`) })) }; }
// (2) Benzetim
let tohum = 20261129; const rnd = () => (tohum = (tohum * 1664525 + 1013904223) >>> 0) / 4294967296, gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
const ornek = (N, u, p) => Array.from({ length: N }, () => { let d; do d = u(); while (d <= 0.05); return { time: '2021-01-01', src: 'SIM', dep: rnd() < p ? Math.round(d * 10) / 10 : Math.round(d) }; });
const D = { 'σ=0,7': () => 8 + 0.7 * gauss(), 'σ=1,0': () => 8 + gauss(), 'σ=1,5': () => 8 + 1.5 * gauss(), 'σ=4': () => 8 + 4 * gauss(), 'lognormal': () => 8 * Math.exp(0.5 * gauss()), 'iki tepeli': () => rnd() < 0.6 ? 6 + 1.5 * gauss() : 14 + 3 * gauss() };
const KOS = 100, var1 = R => R.ozet.some(o => o.olasiSabit.length), var2 = (R, s) => R.siniflar.some(x => x.sinif === s);
OUT.yp = {};
for (const [ad, u] of Object.entries(D)) for (const N of [100, 1000, 10000]) for (const p of [0, 0.25]) { let a = 0, b = 0, c = 0;
  for (let k = 0; k < KOS; k++) { const E = ornek(N, u, p); if (var1(V1.siniflandir(E))) a++; const R = V2.siniflandir(E); if (var2(R, 'olasi_sabit')) b++; if (var2(R, 'belirlenemez')) c++; }
  OUT.yp[`${ad} N=${N} p=${p}`] = { v1_sabit: a / KOS, v2_sabit: b / KOS, v2_belirlenemez: c / KOS }; }
OUT.duyarlilik = {};
for (const p of [0, 0.25]) for (const q of [0.02, 0.05, 0.1, 0.2]) for (const N of [1000, 10000]) { let a = 0, b = 0, c = 0;
  for (let k = 0; k < KOS; k++) { const E = ornek(N, D['σ=4'], p).map(e => rnd() < q ? { ...e, dep: 5 } : e);
    if (V1.siniflandir(E).ozet.some(o => o.olasiSabit.some(s => s.deger === 5))) a++; const R = V2.siniflandir(E), i = E.findIndex(e => e.dep === 5);
    if (i >= 0 && R.siniflar[i].sinif === 'olasi_sabit') b++; if (i >= 0 && R.siniflar[i].sinif === 'belirlenemez') c++; }
  OUT.duyarlilik[`p=${p} q=${q} N=${N}`] = { v1_sabit: a / KOS, v2_sabit: b / KOS, v2_belirlenemez: c / KOS }; }
// (3) Ö6: EMSC–AFAD eşleştirmesi v2 sınıflarıyla
{ const em = kumeler['EMSC Marmara'], af = kumeler['AFAD Marmara (örneklem)'], R = V2.siniflandir(em), t = e => Date.parse(/Z$|[+-]\d\d:?\d\d$/.test(e.time) ? e.time : e.time + 'Z');
  const km = (a, b) => { const r = Math.PI / 180; return 6371 * Math.hypot((b.lon - a.lon) * r * Math.cos((a.lat + b.lat) / 2 * r), (b.lat - a.lat) * r); };
  const A = af.map(e => ({ ...e, T: t(e) })), c = [];
  em.forEach((e, i) => { const T = t(e); let en = null; for (const a of A) if (Math.abs(a.T - T) <= 10000 && km(e, a) <= 30 && Math.abs(a.mag - e.mag) <= 0.6 && (!en || Math.abs(a.T - T) < Math.abs(en.T - T))) en = a;
    if (en) c.push({ dep: +e.dep, depBagimsiz: +en.dep, sinif: R.siniflar[i].sinif }); });
  OUT.bagimsiz = V2.bagimsizUyum(c); }
fs.writeFileSync('/home/claude/analiz48/karsilastirma.json', JSON.stringify(OUT, null, 1)); console.log('tamam');
