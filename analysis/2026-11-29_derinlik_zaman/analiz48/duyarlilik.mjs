// #48 eşik duyarlılık analizi (2026-11-29). 1.0.0 ↔ 2.0.0 aynı veri/benzetim üzerinde. Salt okunur; fiziksel yorum yok.
// Izgara: fEnAz ∈ {1,5; 2; 3} × enAzGrup ∈ {250; 500; 1000} (rejim eşikleri temel: %10/%15/%5).
// Rejim eşikleri ayrı: {temel 10/15/5, dar 10/12/8, geniş 10/20/3, düşük 5/10/2} — gerçek veride segmentler ve sınıf sayıları.
// Rejim kaynağı: aynı katalog ürününün TAM kapsamı (Adıyaman EMSC/ISC → eq_historical; EMSC Marmara ayrı ürün → kendisi).
import fs from 'fs';
const WT = '/home/claude/wt-derinlik/lab/derinlik-zaman/', ROOT = '/home/claude/eq-liveturkiye';
const V1 = await import(WT + 'derinlik_kalite.mjs'), V2 = await import(WT + 'derinlik_kalite_v2.mjs');
const J = f => JSON.parse(fs.readFileSync(`${ROOT}/${f}`, 'utf8')), OUT = { tarih: '2026-11-29', v1: V1.SURUM, v2: V2.SURUM };
const FL = [1.5, 2, 3], GR = [250, 500, 1000], PAR = FL.flatMap(f => GR.map(g => ({ fEnAz: f, enAzGrup: g, ad: `F≥${f} · N≥${g}` })));
const REJ = { 'temel 10/15/5': { rejimEsik: 0.10, rejimGir: 0.15, rejimCik: 0.05 }, 'dar 10/12/8': { rejimEsik: 0.10, rejimGir: 0.12, rejimCik: 0.08 },
  'geniş 10/20/3': { rejimEsik: 0.10, rejimGir: 0.20, rejimCik: 0.03 }, 'düşük 5/10/2': { rejimEsik: 0.05, rejimGir: 0.10, rejimCik: 0.02 } };

// ---------- A) Benzetim ----------
let tohum = 20261129; const rnd = () => (tohum = (tohum * 1664525 + 1013904223) >>> 0) / 4294967296, gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
const ornek = (N, u, p) => Array.from({ length: N }, () => { let d; do d = u(); while (d <= 0.05); return { time: '2021-01-01', src: 'SIM', dep: rnd() < p ? Math.round(d * 10) / 10 : Math.round(d) }; });
const SIF = { 'dar küme σ=0,7': () => 8 + 0.7 * gauss(), 'dar küme σ=1,0': () => 8 + gauss(), 'σ=1,5': () => 8 + 1.5 * gauss(), 'geniş σ=4': () => 8 + 4 * gauss(), 'iki tepeli': () => rnd() < 0.6 ? 6 + 1.5 * gauss() : 14 + 3 * gauss() };
const KUT = [0.02, 0.05, 0.10, 0.20], NS = [300, 700, 2000, 10000], PS = [0, 0.25, 0.6], KOS = +process.env.KOS || 100;
const bos = () => ({ sabit: 0, belirsiz: 0, olcum: 0 });
const yp = {}, duy = {};
for (const N of NS) for (const p of PS) {
  for (const [ad, u] of Object.entries(SIF)) { const k = `${ad} | N=${N} | p=${p}`, r = yp[k] = { v1: 0, v2: Object.fromEntries(PAR.map(q => [q.ad, { sabit: 0, belirsiz: 0 }])) };
    for (let i = 0; i < KOS; i++) { const E = ornek(N, u, p); if (V1.siniflandir(E).ozet.some(o => o.olasiSabit.length)) r.v1++;
      for (const q of PAR) { const R = V2.siniflandir(E, q); if (R.siniflar.some(s => s.sinif === 'olasi_sabit')) r.v2[q.ad].sabit++; if (R.siniflar.some(s => s.sinif === 'belirlenemez')) r.v2[q.ad].belirsiz++; } } }
  for (const q0 of KUT) { const k = `q=${q0} | N=${N} | p=${p}`, r = duy[k] = { v1: 0, v2: Object.fromEntries(PAR.map(q => [q.ad, bos()])) };
    for (let i = 0; i < KOS; i++) { const E = ornek(N, SIF['geniş σ=4'], p).map(e => rnd() < q0 ? { ...e, dep: 5 } : e), j = E.findIndex(e => e.dep === 5);
      if (V1.siniflandir(E).ozet.some(o => o.olasiSabit.some(s => s.deger === 5))) r.v1++;
      for (const q of PAR) { const s = V2.siniflandir(E, q).siniflar[j].sinif; r.v2[q.ad][s === 'olasi_sabit' ? 'sabit' : s === 'belirlenemez' ? 'belirsiz' : 'olcum']++; } } }
  process.stderr.write(`N=${N} p=${p} tamam\n`); }
OUT.benzetim = { tekrar: KOS, yanlisPozitif: yp, duyarlilik: duy };

// ---------- B) Gerçek veri (rejim: tam ürün kapsamı) ----------
const isc = (() => { const g = J('data/iscgem_global.json'), A = g.alanlar, ix = k => A.indexOf(k); return g.olaylar.map(r => ({ time: r[ix('t')], dep: r[ix('dep')], dep_q: r[ix('dep_q')], src: 'ISCGEM' })); })();
const TR = J('data/eq_historical.json').events, MAR = J('data/eq_marmara_catalog.json').events.map(e => ({ ...e, src: 'EMSC-MARMARA' }));
const kume = { 'EMSC+ISC Türkiye': { ev: TR, urun: TR }, 'Adıyaman fikstürü': { ev: J('scripts/fixtures/gk74_ctx_adiyaman_catalog.json').events, urun: TR },
  'İzmit-doğu fikstürü': { ev: J('scripts/fixtures/gk74_ctx_izmit_dogu_catalog.json').events, urun: TR }, 'EMSC Marmara (ayrı ürün)': { ev: MAR, urun: MAR },
  'AFAD Marmara (örneklem)': { ev: J('data/eq_marmara_afad.json').events.map(e => ({ ...e, src: 'AFAD' })) }, 'USGS yıllık': { ev: J('data/eq_annual_usgs.json').events.map(e => ({ ...e, src: 'USGS' })) }, 'ISC-GEM küresel': { ev: isc } };
OUT.gercek = {};
for (const [ad, K] of Object.entries(kume)) { const r = OUT.gercek[ad] = { n: K.ev.length, v1: V1.siniflandir(K.ev).sayac, rejim: {}, izgara: {} };
  for (const [rad, ro] of Object.entries(REJ)) { const seg = V2.rejimSegmentleri(K.urun || K.ev, ro); r.rejim[rad] = { segmentler: seg.map(s => `${s.kaynak} ${s.rejim} ${s.y0}–${s.y1}`) };
    const ps = rad === 'temel 10/15/5' ? PAR : PAR.filter(q => q.fEnAz === 1.5 && q.enAzGrup === 500);
    for (const q of ps) { const R = V2.siniflandir(K.ev, { ...q, ...ro, segmentler: seg }), key = `${rad} · ${q.ad}`;
      r.izgara[key] = { sayac: R.sayac, kararlar: R.ozet.filter(o => o.kararlar.length).map(o => `${o.kaynak} ${o.rejim} ${o.donem} (n=${o.n}): ` + o.kararlar.map(k => `${k.deger}→${k.sinif === 'olasi_sabit' ? 'S' : k.sinif === 'belirlenemez' ? 'B' : k.sinif}${k.F != null ? `(F${k.F})` : ''}`).join(' ')) }; } }
  if (ad === 'ISC-GEM küresel') { const a = V1.siniflandir(K.ev); r.v1_depqA_sabit = K.ev.filter((e, i) => e.dep_q === 'A' && a.siniflar[i].sinif === 'olasi_sabit').length; }
  process.stderr.write(`${ad} tamam\n`); }
fs.writeFileSync('/home/claude/analiz48/duyarlilik.json', JSON.stringify(OUT, null, 1)); console.log('yazıldı');
